import type { ImpactLevel } from "@/types/scan"

export const impactLabels: Record<ImpactLevel, string> = {
  critical: "Kritik",
  serious: "Ciddi",
  moderate: "Orta",
  minor: "Düşük",
  unknown: "Bilinmeyen",
}

export function formatScanTime(isoString: string): string {
  const date = new Date(isoString)
  return Number.isNaN(date.getTime()) ? isoString : date.toLocaleString("tr-TR")
}
