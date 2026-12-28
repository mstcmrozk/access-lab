import { validateScanTarget } from "@/services/demo-targets"
import { scanDemoPage } from "@/services/scanner"
import type { ScanResult } from "@/types/scan"

/**
 * Keep local demo scanning available without a backend, but route external
 * public site scans to the separately hosted browser-scanner API.
 *
 * The API endpoint is a PUBLIC URL, never a secret. Security validation and
 * private-network blocking must happen again in the backend.
 */
export function normalizeExternalTarget(raw: string): string {
  const input = raw.trim()
  if (!input || input.startsWith("//")) {
    throw new Error("Geçerli bir web sitesi adresi girin.")
  }

  // Allow normal domain entry such as turkiye.gov.tr.
  const candidate = /^[a-z][a-z\d+.-]*:/i.test(input) ? input : `https://${input}`
  let url: URL
  try {
    url = new URL(candidate)
  } catch {
    throw new Error("Geçersiz web adresi. Örnek: https://www.anadolu.edu.tr")
  }

  if (!["https:", "http:"].includes(url.protocol)) {
    throw new Error("Yalnızca HTTP veya HTTPS adresleri taranabilir.")
  }
  if (!url.hostname || url.username || url.password || !url.hostname.includes(".")) {
    throw new Error("Herkese açık, geçerli bir web sitesi adresi girin.")
  }
  if (url.port && !["80", "443"].includes(url.port)) {
    throw new Error("Özel port numaraları desteklenmiyor.")
  }
  if (url.hostname === "localhost" || url.hostname.endsWith(".localhost")) {
    throw new Error("Yerel ağ veya localhost adresleri taranamaz.")
  }
  if (/^\d+(?:\.\d+){3}$/.test(url.hostname) || url.hostname.includes(":")) {
    throw new Error("Doğrudan IP adresleri taranamaz.")
  }
  if (url.href.length > 2048) {
    throw new Error("Web adresi çok uzun.")
  }
  url.hash = ""
  return url.toString()
}

export function isDemoTarget(url: string): boolean {
  return validateScanTarget(url, typeof window === "undefined" ? undefined : window.location.origin).valid
}

export function hasRemoteScanApi(
  configuredEndpoint: string = import.meta.env.VITE_SCAN_API_URL ?? ""
): boolean {
  return configuredEndpoint.trim().length > 0
}

function assertScanResult(value: unknown): asserts value is ScanResult {
  if (!value || typeof value !== "object") {
    throw new Error("Tarama servisi geçersiz sonuç döndürdü.")
  }

  const result = value as Partial<ScanResult>
  if (
    typeof result.targetUrl !== "string" ||
    typeof result.targetTitle !== "string" ||
    typeof result.scannedAt !== "string" ||
    !Array.isArray(result.violations) ||
    !Array.isArray(result.manualChecksRequired) ||
    !result.summary ||
    typeof result.summary.violationRuleCount !== "number" ||
    typeof result.summary.affectedNodeCount !== "number" ||
    typeof result.summary.incompleteCount !== "number" ||
    typeof result.summary.passedRuleCount !== "number"
  ) {
    throw new Error("Tarama servisi beklenen ScanResult formatını döndürmedi.")
  }
}

export async function scanTarget(
  rawTarget: string,
  fetchImpl: typeof fetch = fetch,
  configuredEndpoint: string = import.meta.env.VITE_SCAN_API_URL ?? "",
  timeoutMs = 65_000
): Promise<ScanResult> {
  if (isDemoTarget(rawTarget)) {
    return scanDemoPage(rawTarget)
  }

  const targetUrl = normalizeExternalTarget(rawTarget)
  const endpoint = configuredEndpoint.trim()

  if (!endpoint) {
    throw new Error(
      "Dış web sitesi taraması için sunucu henüz bağlanmadı. API kurulduğunda bu adresten analiz yapılabilecek."
    )
  }

  let api: URL
  try {
    api = new URL(endpoint)
  } catch {
    throw new Error("Tarama servisi adresi yanlış yapılandırılmış.")
  }
  if (
    api.username ||
    api.password ||
    !(api.protocol === "https:" ||
      (api.protocol === "http:" && ["localhost", "127.0.0.1"].includes(api.hostname)))
  ) {
    throw new Error("Tarama API adresi HTTPS olmalıdır (yerel geliştirme hariç).")
  }

  // A failed or stalled remote scan must not leave the UI loading forever.
  const deadline = AbortSignal.timeout(timeoutMs)
  let response: Response
  try {
    response = await fetchImpl(api.toString(), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url: targetUrl }),
      signal: deadline,
    })
  } catch {
    if (deadline.aborted) {
      throw new Error("Tarama zaman aşımına uğradı. Lütfen yeniden deneyin.")
    }
    throw new Error("Tarama sunucusuna ulaşılamadı. Bağlantıyı veya servis durumunu kontrol edin.")
  }

  if (!response.ok) {
    // Don't echo untrusted HTML error pages into the dashboard.
    if (response.status === 429) throw new Error("Tarama sınırına ulaşıldı. Daha sonra tekrar deneyin.")
    if (response.status === 400 || response.status === 403) throw new Error("Bu hedef güvenlik kontrollerinden geçmedi veya taramaya izin vermiyor.")
    if (response.status === 504) {
      throw new Error(
        "Hedef site çok büyük veya yavaş yanıt verdiği için tarama zaman aşımına uğradı. Daha hafif bir sayfa veya alt URL deneyin."
      )
    }
    if (response.status === 502 || response.status === 503) {
      throw new Error(
        `Tarama sunucusu geçici olarak yanıt veremedi (HTTP ${response.status}). Sunucu uyanıyor veya hedef site çok ağır olabilir; birkaç saniye sonra tekrar deneyin.`
      )
    }
    throw new Error(`Tarama sunucusu hata verdi (HTTP ${response.status}).`)
  }

  let json: unknown
  try {
    json = await response.json()
  } catch {
    throw new Error("Tarama sunucusundan okunabilir sonuç alınamadı.")
  }
  assertScanResult(json)
  return json
}
