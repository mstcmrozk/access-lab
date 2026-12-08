import { lookup } from "node:dns/promises"
import { isIP } from "node:net"

function isPrivateIpv4(value) {
  const x = value.split(".").map(Number)
  if (x.length !== 4 || x.some(n => !Number.isInteger(n) || n < 0 || n > 255)) return true
  const [a, b, c] = x
  return a === 0 || a === 10 || a === 127 || a >= 224 ||
    a === 169 && b === 254 || a === 172 && b >= 16 && b <= 31 ||
    a === 192 && b === 168 || a === 100 && b >= 64 && b <= 127 ||
    a === 192 && b === 0 && c === 0 || a === 192 && b === 0 && c === 2 ||
    a === 198 && (b === 18 || b === 19 || b === 51 && c === 100) ||
    a === 203 && b === 0 && c === 113
}

export function isBlockedIp(value) {
  if (isIP(value) === 4) return isPrivateIpv4(value)
  if (isIP(value) !== 6) return true
  const ip = value.toLowerCase().split("%")[0]
  if (ip.startsWith("::ffff:")) {
    const mapped = ip.substring(7)
    if (isIP(mapped) === 4) return isPrivateIpv4(mapped)
    return true // refuse encoded/mapped forms conservatively
  }
  // Conservative: only global unicast 2000::/3 is eligible.
  return !/^[23][0-9a-f]{0,3}:/.test(ip)
}

export function normalizePublicUrl(value) {
  if (typeof value !== "string" || value.trim().length > 2048 || value.trim().length === 0) {
    throw new Error("Geçerli bir URL gerekli.")
  }
  const input = value.trim()
  if (input.startsWith("//")) throw new Error("Protokolsüz URL kabul edilmez.")
  let url
  try { url = new URL(input) } catch { throw new Error("Geçersiz URL.") }
  if (!["https:", "http:"].includes(url.protocol) || url.username || url.password) {
    throw new Error("Yalnızca HTTP(S) genel web adresleri kullanılabilir.")
  }
  if (url.port && !["80", "443"].includes(url.port)) throw new Error("Özel port desteklenmez.")
  const host = url.hostname.toLowerCase().replace(/\.$/, "")
  if (!host.includes(".") || host === "localhost" ||
    host.endsWith(".localhost") || host.endsWith(".local") ||
    host.endsWith(".internal") || host.endsWith(".test") ||
    host.endsWith(".invalid") || host.endsWith(".example") ||
    host.endsWith(".onion") || isIP(host)) throw new Error("Yerel veya IP hedefleri desteklenmez.")
  url.hash = ""
  return url
}

export async function assertPublicDns(url, resolver = lookup) {
  const answers = await resolver(url.hostname, { all: true, verbatim: true })
  if (!Array.isArray(answers) || answers.length === 0 ||
      answers.some(({ address }) => isBlockedIp(address))) {
    throw new Error("Hedef DNS adresi güvenli bir genel IP değil.")
  }
}

export function isPermittedHost(hostname, initialHostname) {
  const host = hostname.toLowerCase()
  const initial = initialHostname.toLowerCase()
  return host === initial || host.endsWith("." + initial) ||
    (initial.startsWith("www.") && host === initial.slice(4))
}
