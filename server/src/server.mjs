import { pathToFileURL } from "node:url"
import http from "node:http"
import { explainViolationWithAI, hasAIConfig } from "./explain.mjs"
import { scanPublicPage } from "./scanner.mjs"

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
const MAX_BODY = 8192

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

function readJsonBody(req, res, origin) {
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
      if (bytes > MAX_BODY) {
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
  explain = explainViolationWithAI
) {
  let activeScans = 0
  const scanHistory = new Map()
  const explainHistory = new Map()
  return http.createServer(async (req, res) => {
    const origin = req.headers.origin
    if (req.url === "/health" && req.method === "GET") {
      respond(
        res,
        200,
        { ok: true, service: "accesslab-scanner", aiConfigured: hasAIConfig() },
        origin
      )
      return
    }

    const isScanRoute = req.url === "/api/scan"
    const isExplainRoute = req.url === "/api/explain"
    if (!isScanRoute && !isExplainRoute) {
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
        "Access-Control-Allow-Methods": "POST, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type",
        "Access-Control-Max-Age": "600",
        "Vary": "Origin",
      })
      res.end()
      return
    }

    if (req.method !== "POST") {
      respond(res, 405, { error: "Method not allowed" }, origin)
      return
    }

    const remote = req.socket.remoteAddress || "unknown"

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
  const server = createScannerServer()
  server.listen(PORT, HOST, () => {
    console.log(`AccessLab API available on http://${HOST}:${PORT}`)
  })
}
