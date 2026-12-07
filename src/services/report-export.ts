import type { ScanResult, ScanSummary, Violation } from "@/types/scan"

export const REPORT_EXPORT_SCHEMA_VERSION = "1.0" as const

export const REPORT_AUTOMATED_DISCLAIMER =
  "Otomatik tarama tüm WCAG 2.2 ölçütlerini veya ekran okuyucu deneyimini tek başına garanti etmez."

export interface ScanReportExport {
  schemaVersion: typeof REPORT_EXPORT_SCHEMA_VERSION
  exportedAt: string
  scannedAt: string
  target: {
    url: string
    title: string
  }
  summary: ScanSummary
  violations: Violation[]
  manualChecksRequired: string[]
  disclaimer: string
}

export interface ScanComparison {
  beforeScannedAt: string
  afterScannedAt: string
  resolvedRuleIds: string[]
  remainingRuleIds: string[]
  newRuleIds: string[]
  violationRuleDelta: number
  affectedNodeDelta: number
  improved: boolean
}

/**
 * ScanResult verisini standart, guvenli JSON disari aktarma yapisina donusturur.
 * Tarama tarihi, hedef, kural bilgisi, ayri kural/oge sayilari ve manuel kontrolleri korur;
 * otomatik WCAG uyumluluk yuzdesi kesinlikle uretmez.
 */
export function buildScanReportExport(
  result: ScanResult,
  exportedAt: string = new Date().toISOString()
): ScanReportExport {
  return {
    schemaVersion: REPORT_EXPORT_SCHEMA_VERSION,
    exportedAt,
    scannedAt: result.scannedAt,
    target: {
      url: result.targetUrl,
      title: result.targetTitle,
    },
    summary: {
      violationRuleCount: result.summary.violationRuleCount,
      affectedNodeCount: result.summary.affectedNodeCount,
      incompleteCount: result.summary.incompleteCount,
      passedRuleCount: result.summary.passedRuleCount,
    },
    violations: result.violations.map((violation) => ({
      ...violation,
      wcagTags: [...violation.wcagTags],
      nodes: violation.nodes.map((node) => ({
        ...node,
        target: [...node.target],
      })),
    })),
    manualChecksRequired: [...result.manualChecksRequired],
    disclaimer: REPORT_AUTOMATED_DISCLAIMER,
  }
}

/**
 * Tarama raporunu okunabilir JSON metnine serilestirir.
 */
export function serializeScanReportJson(
  result: ScanResult,
  exportedAt?: string
): string {
  return JSON.stringify(buildScanReportExport(result, exportedAt), null, 2)
}

function sanitizeSlug(rawText: string): string {
  const withoutExtension = rawText.replace(/\.html?$/i, "")
  const slug = withoutExtension
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
  return slug || "scan"
}

function extractDateSegment(isoString: string): string {
  const parsed = new Date(isoString)
  if (Number.isNaN(parsed.getTime())) {
    return "undated"
  }
  return parsed.toISOString().slice(0, 10)
}

/**
 * Hedef URL ve tarama tarihinden guvenli, platformdan bagimsiz JSON dosya adi uretir.
 */
export function buildReportFileName(result: ScanResult): string {
  const pathSegments = result.targetUrl.split("/").filter(Boolean)
  const lastSegment = pathSegments[pathSegments.length - 1] ?? result.targetTitle
  const slug = sanitizeSlug(lastSegment)
  const datePart = extractDateSegment(result.scannedAt)
  return `accesslab-report-${slug}-${datePart}.json`
}

/**
 * Tarayicida JSON rapor dosyasinin indirilmesini tetikler ve nesne URL'sini temizler.
 */
export function downloadScanReportJson(result: ScanResult): string {
  if (typeof document === "undefined" || typeof URL === "undefined") {
    throw new Error("JSON indirme yalnızca tarayıcı ortamında çalıştırılabilir.")
  }

  const fileName = buildReportFileName(result)
  const jsonContent = serializeScanReportJson(result)
  const blob = new Blob([jsonContent], {
    type: "application/json;charset=utf-8",
  })
  const objectUrl = URL.createObjectURL(blob)

  const anchor = document.createElement("a")
  anchor.href = objectUrl
  anchor.download = fileName
  anchor.rel = "noopener"
  anchor.style.display = "none"

  document.body.appendChild(anchor)
  try {
    anchor.click()
  } finally {
    anchor.remove()
    URL.revokeObjectURL(objectUrl)
  }

  return fileName
}

/**
 * Onceki ve sonraki tarama sonuclarini karsilastirarak cozulen, kalan ve yeni cikmis
 * kural kimliklerini ve bulgu/oge farklarini hesaplar.
 */
export function compareScanResults(
  before: ScanResult,
  after: ScanResult
): ScanComparison {
  const beforeRuleIds = new Set(before.violations.map((v) => v.ruleId))
  const afterRuleIds = new Set(after.violations.map((v) => v.ruleId))

  const resolvedRuleIds = Array.from(beforeRuleIds)
    .filter((id) => !afterRuleIds.has(id))
    .sort((a, b) => a.localeCompare(b))

  const remainingRuleIds = Array.from(afterRuleIds)
    .filter((id) => beforeRuleIds.has(id))
    .sort((a, b) => a.localeCompare(b))

  const newRuleIds = Array.from(afterRuleIds)
    .filter((id) => !beforeRuleIds.has(id))
    .sort((a, b) => a.localeCompare(b))

  const violationRuleDelta =
    after.summary.violationRuleCount - before.summary.violationRuleCount
  const affectedNodeDelta =
    after.summary.affectedNodeCount - before.summary.affectedNodeCount

  const improved =
    newRuleIds.length === 0 &&
    (violationRuleDelta < 0 || affectedNodeDelta < 0)

  return {
    beforeScannedAt: before.scannedAt,
    afterScannedAt: after.scannedAt,
    resolvedRuleIds,
    remainingRuleIds,
    newRuleIds,
    violationRuleDelta,
    affectedNodeDelta,
    improved,
  }
}
