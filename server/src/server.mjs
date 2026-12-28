import { pathToFileURL } from "node:url"
import http from "node:http"
import {
  extractBearerToken,
  hashPassword,
  normalizeEmail,
  resolveAuthSecret,
  signSessionToken,
  validateDisplayName,
  validatePassword,
  validateSavedScanResult,
  verifyPassword,
  verifySessionToken,
} from "./auth.mjs"
import { explainViolationWithAI, hasAIConfig } from "./explain.mjs"
import { scanPublicPage } from "./scanner.mjs"
import { createMemoryStore, createStoreFromEnv } from "./store.mjs"

const HOST = process.env.HOST || "127.0.0.1"
const PORT = Number(process.env.PORT || 4000)
const ORIGIN = process.env.CORS_ORIGIN || "http://localhost:5173"
const EXPOSED = !["127.0.0.1", "localhost", "::1"].includes(HOST)
// This flag is an acknowledgement, NOT an egress firewall.
if (EXPOSED && process.env.EGRESS_FIREWALL_VERIFIED !== "true") {
  throw new Error(
    "Public binding disabled. An independently enforced private-network egress firewall is mandatory."
  )
}
if (!Number.isInteger(PORT) || PORT < 1 || PORT > 65535) throw new Error("Invalid PORT")

const SCAN_RATE_LIMIT = 6 // per 60 seconds per source IP
const EXPLAIN_RATE_LIMIT = 24 // per 60 seconds per source IP
const AUTH_RATE_LIMIT = 12 // per 60 seconds per source IP
const REPORT_RATE_LIMIT = 30 // per 60 seconds per source IP
const MAX_BODY = 8192
const MAX_REPORT_BODY = 262_144 // 256 KB
const REPORT_ID_ROUTE = /^\/api\/reports\/([a-zA-Z0-9_-]{8,80})$/

function respond(res, status, body, origin) {
  if (res.destroyed || res.writableEnded) return
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
    "Access-Control-Allow-Origin": origin === ORIGIN ? ORIGIN : "null",
    "Vary": "Origin",
  })
  res.end(JSON.stringify(body))
}

function isRateLimited(historyMap, remoteIp, limit) {
  const now = Date.now()
  const windowStart = now - 60_000
  const attempts = (historyMap.get(remoteIp) || []).filter((t) => t > windowStart)
  if (attempts.length >= limit) {
    return true
  }
  attempts.push(now)
  historyMap.set(remoteIp, attempts)
  if (historyMap.size > 5000) {
    for (const [ip, timestamps] of historyMap) {
      if (timestamps.at(-1) <= windowStart) historyMap.delete(ip)
    }
  }
  return false
}

function readJsonBody(req, res, origin, maxBytes = MAX_BODY) {
  return new Promise(resolve => {
    const chunks = []
    let bytes = 0
    let settled = false
    const finish = (result) => {
      if (settled) return
      settled = true
      chunks.length = 0
      resolve(result)
    }
    req.on("data", chunk => {
      if (settled) return // Drain rejected bodies without retaining them.
      bytes += chunk.length
      if (bytes > maxBytes) {
        respond(res, 413, { error: "Payload too large" }, origin)
        finish({ ok: false })
        return
      }
      chunks.push(chunk)
    })
    req.on("end", () => {
      if (settled) return
      let value
      try {
        // Decode once so multibyte UTF-8 characters split across chunks survive.
        value = JSON.parse(Buffer.concat(chunks).toString("utf8"))
      } catch {
        respond(res, 400, { error: "Invalid JSON body" }, origin)
        finish({ ok: false })
        return
      }
      if (!value || typeof value !== "object" || Array.isArray(value)) {
        respond(res, 400, { error: "JSON body must be an object" }, origin)
        finish({ ok: false })
        return
      }
      finish({ ok: true, value })
    })
    req.on("aborted", () => finish({ ok: false }))
    req.on("error", () => {
      respond(res, 400, { error: "Request body could not be read" }, origin)
      finish({ ok: false })
    })
  })
}

export function createScannerServer(
  scan = scanPublicPage,
  explain = explainViolationWithAI,
  options = {}
) {
  const store = options.store ?? createMemoryStore()
  const authSecret = options.authSecret ?? resolveAuthSecret()
  let activeScans = 0
  const scanHistory = new Map()
  const explainHistory = new Map()
  const authHistory = new Map()
  const reportHistory = new Map()

  async function requireAuth(req, res, origin) {
    const token = extractBearerToken(req)
    const claims = verifySessionToken(token, authSecret)
    if (!claims) {
      respond(res, 401, { error: "Oturum geçersiz veya süresi dolmuş." }, origin)
      return null
    }
    const user = await store.findUserById(claims.id)
    if (!user) {
      respond(res, 401, { error: "Oturum geçersiz veya süresi dolmuş." }, origin)
      return null
    }
    return user
  }

  return http.createServer(async (req, res) => {
    const origin = req.headers.origin
    let pathname = "/"
    try {
      pathname = new URL(req.url || "/", "http://localhost").pathname
    } catch {
      respond(res, 400, { error: "Invalid request path" }, origin)
      return
    }

    if (pathname === "/health" && req.method === "GET") {
      respond(
        res,
        200,
        {
          ok: true,
          service: "accesslab-scanner",
          aiConfigured: hasAIConfig(),
          authEnabled: true,
          storage: store.kind,
        },
        origin
      )
      return
    }

    const isScanRoute = pathname === "/api/scan"
    const isExplainRoute = pathname === "/api/explain"
    const isRegisterRoute = pathname === "/api/auth/register"
    const isLoginRoute = pathname === "/api/auth/login"
    const isMeRoute = pathname === "/api/auth/me"
    const isReportsRoute = pathname === "/api/reports"
    const reportIdMatch = pathname.match(REPORT_ID_ROUTE)
    const isReportDetailRoute = Boolean(reportIdMatch)

    if (
      !isScanRoute &&
      !isExplainRoute &&
      !isRegisterRoute &&
      !isLoginRoute &&
      !isMeRoute &&
      !isReportsRoute &&
      !isReportDetailRoute
    ) {
      respond(res, 404, { error: "Not found" }, origin)
      return
    }

    if (origin !== ORIGIN) {
      respond(res, 403, { error: "Origin is not permitted" }, origin)
      return
    }

    if (req.method === "OPTIONS") {
      res.writeHead(204, {
        "Access-Control-Allow-Origin": ORIGIN,
        "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type, Authorization",
        "Access-Control-Max-Age": "600",
        "Vary": "Origin",
      })
      res.end()
      return
    }

    const remote = req.socket.remoteAddress || "unknown"

    if (isRegisterRoute) {
      if (req.method !== "POST") {
        respond(res, 405, { error: "Method not allowed" }, origin)
        return
      }
      if (isRateLimited(authHistory, remote, AUTH_RATE_LIMIT)) {
        respond(res, 429, { error: "Çok fazla hesap isteği gönderildi. Lütfen biraz bekleyin." }, origin)
        return
      }
      const body = await readJsonBody(req, res, origin, MAX_BODY)
      if (!body.ok || req.aborted || res.destroyed) return

      let email
      let password
      let name
      try {
        email = normalizeEmail(body.value.email)
        password = validatePassword(body.value.password)
        name = validateDisplayName(body.value.name)
      } catch (error) {
        respond(res, 400, { error: error instanceof Error ? error.message : "Geçersiz kayıt bilgileri." }, origin)
        return
      }

      try {
        const passwordHash = await hashPassword(password)
        const user = await store.createUser({ email, name, passwordHash })
        const token = signSessionToken(user, authSecret)
        respond(res, 201, { token, user }, origin)
      } catch (error) {
        if (error?.code === "EMAIL_EXISTS") {
          respond(res, 409, { error: error.message }, origin)
          return
        }
        console.error("[auth:register]", error instanceof Error ? error.message : error)
        respond(res, 500, { error: "Hesap oluşturulurken sunucu hatası oluştu." }, origin)
      }
      return
    }

    if (isLoginRoute) {
      if (req.method !== "POST") {
        respond(res, 405, { error: "Method not allowed" }, origin)
        return
      }
      if (isRateLimited(authHistory, remote, AUTH_RATE_LIMIT)) {
        respond(res, 429, { error: "Çok fazla giriş denemesi yapıldı. Lütfen biraz bekleyin." }, origin)
        return
      }
      const body = await readJsonBody(req, res, origin, MAX_BODY)
      if (!body.ok || req.aborted || res.destroyed) return

      let email
      try {
        email = normalizeEmail(body.value.email)
      } catch {
        respond(res, 401, { error: "E-posta veya şifre hatalı." }, origin)
        return
      }
      const rawPassword = typeof body.value.password === "string" ? body.value.password : ""
      if (!rawPassword || rawPassword.length > 128) {
        respond(res, 401, { error: "E-posta veya şifre hatalı." }, origin)
        return
      }

      try {
        const record = await store.findUserByEmail(email)
        const valid = record ? await verifyPassword(rawPassword, record.passwordHash) : false
        if (!record || !valid) {
          respond(res, 401, { error: "E-posta veya şifre hatalı." }, origin)
          return
        }
        const user = {
          id: record.id,
          email: record.email,
          name: record.name ?? "",
          createdAt: record.createdAt,
        }
        const token = signSessionToken(user, authSecret)
        respond(res, 200, { token, user }, origin)
      } catch (error) {
        console.error("[auth:login]", error instanceof Error ? error.message : error)
        respond(res, 500, { error: "Giriş yapılırken sunucu hatası oluştu." }, origin)
      }
      return
    }

    if (isMeRoute) {
      if (req.method !== "GET") {
        respond(res, 405, { error: "Method not allowed" }, origin)
        return
      }
      try {
        const user = await requireAuth(req, res, origin)
        if (!user) return
        respond(res, 200, { user }, origin)
      } catch (error) {
        console.error("[auth:me]", error instanceof Error ? error.message : error)
        respond(res, 500, { error: "Oturum doğrulanamadı." }, origin)
      }
      return
    }

    if (isReportsRoute) {
      if (req.method === "GET") {
        try {
          const user = await requireAuth(req, res, origin)
          if (!user) return
          const reports = await store.listReports(user.id)
          respond(res, 200, { reports }, origin)
        } catch (error) {
          console.error("[reports:list]", error instanceof Error ? error.message : error)
          respond(res, 500, { error: "Geçmiş raporlar alınamadı." }, origin)
        }
        return
      }
      if (req.method === "POST") {
        if (isRateLimited(reportHistory, remote, REPORT_RATE_LIMIT)) {
          respond(res, 429, { error: "Çok fazla rapor kayıt isteği gönderildi." }, origin)
          return
        }
        let user
        try {
          user = await requireAuth(req, res, origin)
        } catch (error) {
          console.error("[reports:auth]", error instanceof Error ? error.message : error)
          respond(res, 500, { error: "Oturum doğrulanamadı." }, origin)
          return
        }
        if (!user) return

        const body = await readJsonBody(req, res, origin, MAX_REPORT_BODY)
        if (!body.ok || req.aborted || res.destroyed) return

        let sanitizedResult
        try {
          sanitizedResult = validateSavedScanResult(body.value.result ?? body.value)
        } catch (error) {
          respond(res, 400, { error: error instanceof Error ? error.message : "Geçersiz tarama raporu verisi." }, origin)
          return
        }

        try {
          const report = await store.saveReport(user.id, sanitizedResult)
          respond(res, 201, { report }, origin)
        } catch (error) {
          console.error("[reports:save]", error instanceof Error ? error.message : error)
          respond(res, 500, { error: "Rapor kaydedilemedi." }, origin)
        }
        return
      }
      respond(res, 405, { error: "Method not allowed" }, origin)
      return
    }

    if (isReportDetailRoute) {
      const reportId = reportIdMatch[1]
      if (req.method === "GET") {
        try {
          const user = await requireAuth(req, res, origin)
          if (!user) return
          const report = await store.getReportById(user.id, reportId)
          if (!report) {
            respond(res, 404, { error: "Rapor bulunamadı." }, origin)
            return
          }
          respond(res, 200, { report }, origin)
        } catch (error) {
          console.error("[reports:get]", error instanceof Error ? error.message : error)
          respond(res, 500, { error: "Rapor yüklenemedi." }, origin)
        }
        return
      }
      if (req.method === "DELETE") {
        try {
          const user = await requireAuth(req, res, origin)
          if (!user) return
          const deleted = await store.deleteReport(user.id, reportId)
          if (!deleted) {
            respond(res, 404, { error: "Rapor bulunamadı." }, origin)
            return
          }
          respond(res, 200, { deleted: true, id: reportId }, origin)
        } catch (error) {
          console.error("[reports:delete]", error instanceof Error ? error.message : error)
          respond(res, 500, { error: "Rapor silinemedi." }, origin)
        }
        return
      }
      respond(res, 405, { error: "Method not allowed" }, origin)
      return
    }

    if (req.method !== "POST") {
      respond(res, 405, { error: "Method not allowed" }, origin)
      return
    }

    if (isExplainRoute) {
      if (isRateLimited(explainHistory, remote, EXPLAIN_RATE_LIMIT)) {
        respond(res, 429, { error: "Too many AI explanation requests" }, origin)
        return
      }
      const body = await readJsonBody(req, res, origin)
      if (!body.ok || req.aborted || res.destroyed) return
      const payload = body.value

      try {
        const explanation = await explain(payload)
        respond(res, 200, { explanation }, origin)
      } catch (error) {
        const statusCode =
          typeof error?.statusCode === "number"
            ? error.statusCode
            : /Geçersiz|Eksik|ruleId/.test(error instanceof Error ? error.message : "")
              ? 400
              : 502
        if (statusCode === 502) {
          console.error("[explain]", error instanceof Error ? error.message : error)
        }
        respond(
          res,
          statusCode,
          {
            error:
              statusCode === 400 || statusCode === 503
                ? error.message
                : "AI açıklaması üretilemedi; statik açıklamaya düşülüyor.",
          },
          origin
        )
      }
      return
    }

    if (isRateLimited(scanHistory, remote, SCAN_RATE_LIMIT)) {
      respond(res, 429, { error: "Too many scans" }, origin)
      return
    }
    if (activeScans >= 1) {
      respond(res, 429, { error: "Scanner is busy" }, origin)
      return
    }

    const body = await readJsonBody(req, res, origin)
    if (!body.ok || req.aborted || res.destroyed) return
    const payload = body.value
    if (typeof payload?.url !== "string") {
      respond(res, 400, { error: "Missing URL" }, origin)
      return
    }

    // Recheck after the await: requests may have arrived together while their
    // bodies were still streaming. No await may separate this check and claim.
    if (activeScans >= 1) {
      respond(res, 429, { error: "Scanner is busy" }, origin)
      return
    }
    activeScans++
    try {
      const result = await scan(payload.url)
      respond(res, 200, result, origin)
    } catch (error) {
      const message = error instanceof Error ? error.message : ""
      const isTimeout = /zaman aşımına|Timeout/i.test(message)
      const known = !isTimeout && /URL|adres|genel|Yerel|IP|DNS|HTTP|HTTPS|port|Hedef|Protokol/.test(
        message
      )
      if (!known) {
        console.error("[scan]", error instanceof Error ? error.message : error)
      }
      respond(res, isTimeout ? 504 : known ? 400 : 502, {
        error: isTimeout
          ? "Hedef site çok büyük veya yavaş yanıt verdiği için tarama zaman aşımına uğradı."
          : known && error instanceof Error
            ? error.message
            : "Web sitesi taranamadı. Site erişimini veya tarama koşullarını kontrol edin.",
      }, origin)
    } finally {
      activeScans--
    }
  })
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const store = createStoreFromEnv()
  await store.init()
  console.log(`[store] Using ${store.kind} storage`)
  if (store.kind === "file" && process.env.NODE_ENV === "production") {
    console.warn("[store] DATABASE_URL is not set; file storage may reset across container restarts.")
  }
  const server = createScannerServer(scanPublicPage, explainViolationWithAI, { store })
  server.listen(PORT, HOST, () => {
    console.log(`AccessLab API available on http://${HOST}:${PORT}`)
  })
}
