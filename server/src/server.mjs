import { pathToFileURL } from "node:url"
import http from "node:http"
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

let active = 0
const recent = new Map()
const RATE_LIMIT = 6 // per 60 seconds per source IP; add upstream limits for public deployment
const MAX_BODY = 4096

function respond(res, status, body, origin) {
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
    "Access-Control-Allow-Origin": origin === ORIGIN ? ORIGIN : "null",
    "Vary": "Origin",
  })
  res.end(JSON.stringify(body))
}

export function createScannerServer(scan = scanPublicPage) {
  return http.createServer(async (req, res) => {
    const origin = req.headers.origin
    if (req.url === "/health" && req.method === "GET") {
      respond(res, 200, { ok: true, service: "accesslab-scanner" }, origin)
      return
    }
    if (req.url !== "/api/scan") {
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

    const now = Date.now()
    const remote = req.socket.remoteAddress || "unknown"
    const windowStart = now - 60_000
    const attempts = (recent.get(remote) || []).filter(t => t > windowStart)
    if (attempts.length >= RATE_LIMIT) {
      respond(res, 429, { error: "Too many scans" }, origin)
      return
    }
    attempts.push(now)
    recent.set(remote, attempts)
    if (recent.size > 5000) {
      for (const [ip, timestamps] of recent) {
        if (timestamps.at(-1) <= windowStart) recent.delete(ip)
      }
    }
    if (active >= 1) {
      respond(res, 429, { error: "Scanner is busy" }, origin)
      return
    }
    let chunks = ""
    for await (const chunk of req) {
      chunks += chunk.toString("utf8")
      if (chunks.length > MAX_BODY) {
        respond(res, 413, { error: "Payload too large" }, origin)
        return
      }
    }
    let payload
    try { payload = JSON.parse(chunks) }
    catch { respond(res, 400, { error: "Invalid JSON body" }, origin); return }
    if (typeof payload?.url !== "string") {
      respond(res, 400, { error: "Missing URL" }, origin)
      return
    }
    active++
    try {
      const result = await scan(payload.url)
      respond(res, 200, result, origin)
    } catch (error) {
      const known = /URL|adres|genel|Yerel|IP|DNS|HTTP|HTTPS|port|Hedef|Protokol/.test(
        error instanceof Error ? error.message : ""
      )
      respond(res, known ? 400 : 502, {
        error: known && error instanceof Error
          ? error.message
          : "Web sitesi taranamadı. Site erişimini veya tarama koşullarını kontrol edin.",
      }, origin)
    } finally { active-- }
  })
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const server = createScannerServer()
  server.listen(PORT, HOST, () => {
    console.log(`AccessLab scan API available on http://${HOST}:${PORT}`)
  })
}
