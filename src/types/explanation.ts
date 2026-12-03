import type { ImpactLevel } from "@/types/scan"

export type ExplanationSource = "static" | "ai"

/**
 * K3 tarafindan uretilen kural aciklamasi ve ornek cozum sozlesmesi.
 * K1 detay paneli ve K2 normalized Violation.ruleId ile uyumludur.
 */
export interface Explanation {
  ruleId: string
  summary: string
  detail: string
  wcagRef: string
  fixExample: string
  source: ExplanationSource
}

/**
 * AI servisine gonderilen sinirlandirilmis DOM ogesi ozeti.
 * Tam sayfa HTML'i yerine yalnizca kisa ve temizlenmis alanlar secilir.
 */
export interface SanitizedNodeSummary {
  selector: string
  htmlSnippet: string
  failureSummary: string
}

/**
 * AI servisine gonderilecek yapisal ihlal verisi.
 */
export interface SanitizedViolationPayload {
  ruleId: string
  impact: ImpactLevel
  help: string
  wcagTags: string[]
  nodeCount: number
  sampleNodes: SanitizedNodeSummary[]
}

export interface ExplanationPrompt {
  systemPrompt: string
  userPrompt: string
  payload: SanitizedViolationPayload
}
