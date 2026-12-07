import type { ScanResult } from "@/types/scan"

export interface ExportedScanPayload {
  app: "AccessLab"
  schemaVersion: "1.0"
  exportedAt: string
  result: ScanResult
}

/**
 * Tarama sonucunu guvenli ve okunabilir JSON metnine donusturur.
 */
export function serializeScanResult(result: ScanResult): string {
  const payload: ExportedScanPayload = {
    app: "AccessLab",
    schemaVersion: "1.0",
    exportedAt: new Date().toISOString(),
    result,
  }
  return JSON.stringify(payload, null, 2)
}

/**
 * Hedef dosya adi icin guvenli bir JSON dosya adi uretir.
 */
export function buildExportFilename(result: ScanResult): string {
  const rawSlug = result.targetUrl
    .replace(/^\/demos\//, "")
    .replace(/\.html$/i, "")
    .replace(/[^a-zA-Z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .toLowerCase()

  const slug = rawSlug || "tarama"
  const datePart = result.scannedAt.slice(0, 10)
  const safeDate = /^\d{4}-\d{2}-\d{2}$/.test(datePart)
    ? datePart
    : new Date().toISOString().slice(0, 10)

  return `accesslab-${slug}-${safeDate}.json`
}

/**
 * Tarama sonucunu tarayicida JSON dosyasi olarak indirir.
 */
export function downloadScanResultJson(result: ScanResult): string {
  const jsonText = serializeScanResult(result)
  const filename = buildExportFilename(result)
  const blob = new Blob([jsonText], { type: "application/json;charset=utf-8" })
  const objectUrl = URL.createObjectURL(blob)

  const link = document.createElement("a")
  link.href = objectUrl
  link.download = filename
  link.rel = "noopener"
  document.body.appendChild(link)

  try {
    link.click()
  } finally {
    link.remove()
    URL.revokeObjectURL(objectUrl)
  }

  return filename
}
