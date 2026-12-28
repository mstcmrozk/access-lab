import crypto from "node:crypto"
import { promisify } from "node:util"

const scryptAsync = promisify(crypto.scrypt)

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const VALID_IMPACTS = new Set(["critical", "serious", "moderate", "minor", "unknown"])
const DEFAULT_TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000
const EPHEMERAL_FALLBACK_SECRET = crypto.randomBytes(32).toString("hex")

export function normalizeEmail(raw) {
  if (typeof raw !== "string") {
    throw new Error("Geçerli bir e-posta adresi girin.")
  }
  const email = raw.trim().toLowerCase()
  if (email.length === 0 || email.length > 254 || !EMAIL_PATTERN.test(email)) {
    throw new Error("Geçerli bir e-posta adresi girin.")
  }
  return email
}

export function validatePassword(raw) {
  if (typeof raw !== "string" || raw.length < 8) {
    throw new Error("Şifre en az 8 karakter olmalıdır.")
  }
  if (raw.length > 128) {
    throw new Error("Şifre en fazla 128 karakter olabilir.")
  }
  return raw
}

export function validateDisplayName(raw) {
  if (raw === undefined || raw === null) return ""
  if (typeof raw !== "string") {
    throw new Error("Ad soyad metin biçiminde olmalıdır.")
  }
  const trimmed = raw.trim()
  if (trimmed.length > 80) {
    throw new Error("Ad soyad en fazla 80 karakter olabilir.")
  }
  return trimmed
}

export async function hashPassword(password) {
  const salt = crypto.randomBytes(16)
  const derived = await scryptAsync(password, salt, 64, { N: 16384, r: 8, p: 1 })
  return `scrypt:${salt.toString("hex")}:${Buffer.from(derived).toString("hex")}`
}

export async function verifyPassword(password, storedHash) {
  if (typeof password !== "string" || typeof storedHash !== "string") return false
  const parts = storedHash.split(":")
  if (parts.length !== 3 || parts[0] !== "scrypt") return false
  const [, saltHex, keyHex] = parts
  if (!/^[0-9a-f]+$/i.test(saltHex) || !/^[0-9a-f]+$/i.test(keyHex)) return false
  const salt = Buffer.from(saltHex, "hex")
  const expectedKey = Buffer.from(keyHex, "hex")
  if (salt.length < 8 || expectedKey.length === 0) return false
  const derived = Buffer.from(await scryptAsync(password, salt, expectedKey.length, { N: 16384, r: 8, p: 1 }))
  if (derived.length !== expectedKey.length) return false
  return crypto.timingSafeEqual(derived, expectedKey)
}

export function resolveAuthSecret(env = process.env) {
  const explicit = env.AUTH_SECRET?.trim()
  if (explicit && explicit.length >= 16) {
    return explicit
  }
  const databaseUrl = env.DATABASE_URL?.trim()
  if (databaseUrl) {
    return crypto
      .createHmac("sha256", "accesslab-session-fallback")
      .update(databaseUrl)
      .digest("hex")
  }
  return EPHEMERAL_FALLBACK_SECRET
}

function signHmac(data, secret) {
  return crypto.createHmac("sha256", secret).update(data).digest("base64url")
}

export function signSessionToken(user, secret, ttlMs = DEFAULT_TOKEN_TTL_MS) {
  const payload = {
    sub: String(user.id),
    email: String(user.email),
    name: String(user.name ?? ""),
    exp: Date.now() + ttlMs,
  }
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url")
  const signature = signHmac(encoded, secret)
  return `${encoded}.${signature}`
}

export function verifySessionToken(token, secret) {
  if (typeof token !== "string") return null
  const parts = token.split(".")
  if (parts.length !== 2) return null
  const [encoded, signature] = parts
  if (!encoded || !signature) return null

  const expectedSig = signHmac(encoded, secret)
  const sigBuf = Buffer.from(signature, "utf8")
  const expectedBuf = Buffer.from(expectedSig, "utf8")
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null
  }

  let payload
  try {
    payload = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8"))
  } catch {
    return null
  }

  if (
    !payload ||
    typeof payload !== "object" ||
    typeof payload.sub !== "string" ||
    typeof payload.email !== "string" ||
    typeof payload.exp !== "number" ||
    !Number.isFinite(payload.exp) ||
    payload.exp <= Date.now()
  ) {
    return null
  }

  return {
    id: payload.sub,
    email: payload.email,
    name: typeof payload.name === "string" ? payload.name : "",
  }
}

export function extractBearerToken(req) {
  const header = req.headers?.authorization
  if (typeof header !== "string") return null
  const match = header.match(/^Bearer\s+(.+)$/i)
  return match?.[1]?.trim() || null
}

function isNonNegativeInt(value) {
  return typeof value === "number" && Number.isInteger(value) && value >= 0
}

export function validateSavedScanResult(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw new Error("Geçersiz tarama raporu verisi.")
  }

  const targetUrl = typeof input.targetUrl === "string" ? input.targetUrl.trim() : ""
  const targetTitle = typeof input.targetTitle === "string" ? input.targetTitle.trim() : ""
  const scannedAt = typeof input.scannedAt === "string" ? input.scannedAt.trim() : ""

  if (
    targetUrl.length === 0 ||
    targetUrl.length > 2048 ||
    targetTitle.length === 0 ||
    targetTitle.length > 300 ||
    scannedAt.length === 0 ||
    scannedAt.length > 64 ||
    Number.isNaN(Date.parse(scannedAt))
  ) {
    throw new Error("Geçersiz tarama raporu verisi.")
  }

  const rawSummary = input.summary
  if (
    !rawSummary ||
    typeof rawSummary !== "object" ||
    !isNonNegativeInt(rawSummary.violationRuleCount) ||
    !isNonNegativeInt(rawSummary.affectedNodeCount) ||
    !isNonNegativeInt(rawSummary.incompleteCount) ||
    !isNonNegativeInt(rawSummary.passedRuleCount)
  ) {
    throw new Error("Geçersiz tarama raporu verisi.")
  }

  if (!Array.isArray(input.violations) || !Array.isArray(input.manualChecksRequired)) {
    throw new Error("Geçersiz tarama raporu verisi.")
  }

  const violations = input.violations.slice(0, 100).map((violation) => {
    if (!violation || typeof violation !== "object" || typeof violation.ruleId !== "string") {
      throw new Error("Geçersiz tarama raporu verisi.")
    }
    const ruleId = violation.ruleId.trim().slice(0, 120)
    if (!ruleId) {
      throw new Error("Geçersiz tarama raporu verisi.")
    }
    const impact = VALID_IMPACTS.has(violation.impact) ? violation.impact : "unknown"
    const nodes = Array.isArray(violation.nodes)
      ? violation.nodes.slice(0, 60).map((node) => ({
          target: Array.isArray(node?.target)
            ? node.target.slice(0, 12).map((item) => String(item).slice(0, 240))
            : [],
          html: String(node?.html ?? "").slice(0, 1500),
          failureSummary: String(node?.failureSummary ?? "").slice(0, 1800),
        }))
      : []

    return {
      ruleId,
      impact,
      description: String(violation.description ?? "").slice(0, 600),
      help: String(violation.help ?? "").slice(0, 300),
      helpUrl: /^https?:\/\//i.test(String(violation.helpUrl ?? ""))
        ? String(violation.helpUrl).slice(0, 512)
        : "",
      wcagTags: Array.isArray(violation.wcagTags)
        ? violation.wcagTags.slice(0, 16).map((tag) => String(tag).slice(0, 60))
        : [],
      nodes,
      nodeCount: isNonNegativeInt(violation.nodeCount) ? violation.nodeCount : nodes.length,
    }
  })

  const manualChecksRequired = input.manualChecksRequired
    .slice(0, 60)
    .map((item) => String(item ?? "").trim().slice(0, 300))
    .filter((item) => item.length > 0)

  return {
    targetUrl,
    targetTitle,
    scannedAt: new Date(scannedAt).toISOString(),
    violations,
    summary: {
      violationRuleCount: rawSummary.violationRuleCount,
      affectedNodeCount: rawSummary.affectedNodeCount,
      incompleteCount: rawSummary.incompleteCount,
      passedRuleCount: rawSummary.passedRuleCount,
    },
    manualChecksRequired,
  }
}
