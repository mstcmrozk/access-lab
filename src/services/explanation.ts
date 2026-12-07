import { staticExplanations } from "@/data/static-explanations"
import type { Explanation } from "@/types/explanation"
import type { Violation } from "@/types/scan"

/**
 * Verilen kural kimligi icin statik (offline) aciklamayi dondurur.
 */
export function getStaticExplanation(ruleId: string): Explanation | undefined {
  return staticExplanations[ruleId]
}

function formatWcagTags(wcagTags: readonly string[]): string {
  if (wcagTags.length === 0) {
    return "WCAG / axe-core referansı belirtilmedi"
  }
  return wcagTags.join(", ")
}

/**
 * AI servisi kapaliyken veya basarisiz oldugunda kullanilan guvenli aciklama katmani.
 * Bilinen kurallar icin dogrulanmis statik veriyi, bilinmeyen kurallar icin ise
 * yalnizca tarama ciktisindaki alanlardan uretilen uydurmasiz fallback aciklamasini doner.
 */
export function getFallbackExplanation(violation: Violation): Explanation {
  const staticMatch = getStaticExplanation(violation.ruleId)
  if (staticMatch) {
    return staticMatch
  }

  const referenceSuffix = violation.helpUrl
    ? `Resmi kaynak: ${violation.helpUrl}`
    : "Resmi axe-core kural dokümantasyonunu inceleyin."

  return {
    ruleId: violation.ruleId,
    summary: violation.help || `${violation.ruleId} erişilebilirlik kuralı ihlali tespit edildi.`,
    detail: violation.description
      ? `${violation.description} Bu kural için yerel sabit rehber henüz eklenmemiştir; ${referenceSuffix}`
      : `Bu kural için yerel sabit rehber henüz eklenmemiştir; ${referenceSuffix}`,
    wcagRef: formatWcagTags(violation.wcagTags),
    fixExample: `<!-- '${violation.ruleId}' için otomatik kod önerisi üretilmedi.\n     Etkilenen öğeyi inceleyip ${violation.helpUrl || "WCAG 2.2 kural dokümanını"} doğrulayın. -->`,
    source: "static",
  }
}

/**
 * Bir ScanResult icindeki tum ihlaller icin K1 arayuz sozlesmesine uygun
 * Explanation haritasi olusturur.
 */
export function buildExplanationMap(
  violations: readonly Violation[]
): Partial<Record<string, Explanation>> {
  const map: Partial<Record<string, Explanation>> = {}
  for (const violation of violations) {
    map[violation.ruleId] = getFallbackExplanation(violation)
  }
  return map
}
