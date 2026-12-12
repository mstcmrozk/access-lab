import {
  buildExplanationPrompt,
  parseAndValidateAIExplanation,
} from "@/services/ai-payload"
import { getFallbackExplanation } from "@/services/explanation"
import type { Explanation } from "@/types/explanation"
import type { Violation } from "@/types/scan"

export const DEFAULT_AI_TIMEOUT_MS = 15_000
export const DEFAULT_AI_ENDPOINT = "/api/explain"

export type FallbackReason =
  | "disabled"
  | "invalid-endpoint"
  | "timeout"
  | "network-error"
  | "http-error"
  | "invalid-schema"

export interface ExplanationResolution {
  explanation: Explanation
  fallbackUsed: boolean
  fallbackReason?: FallbackReason
}

export interface ExplanationAdapter {
  readonly mode: "static" | "remote"
  explain(violation: Violation): Promise<ExplanationResolution>
}

export interface ServerAdapterOptions {
  endpoint?: string
  timeoutMs?: number
  fetchImpl?: typeof fetch
  currentOrigin?: string
}

export type EndpointValidationResult =
  | { valid: true; url: string }
  | { valid: false; reason: string }

const BLOCKED_DIRECT_LLM_HOSTS = [
  "openai.com",
  "googleapis.com",
  "anthropic.com",
  "mistral.ai",
  "cohere.ai",
  "groq.com",
]

function isDirectLlmHost(hostname: string): boolean {
  const host = hostname.toLowerCase()
  return BLOCKED_DIRECT_LLM_HOSTS.some(
    (blocked) => host === blocked || host.endsWith(`.${blocked}`)
  )
}

/**
 * Yalnizca ayni kokendeki /api/ yollarini veya acikca yapilandirilmis guvenli
 * sunucu proxy (HTTPS veya yerel gelistirmede localhost HTTP) /api/ uc noktalarini kabul eder.
 * Dogrudan LLM saglayici URL'leri ve kimlik bilgisi iceren adresler reddedilir.
 */
export function validateExplanationEndpoint(
  rawEndpoint: string,
  _currentOrigin?: string
): EndpointValidationResult {
  const trimmed = rawEndpoint.trim()
  if (!trimmed) {
    return { valid: false, reason: "Boş endpoint adresi." }
  }

  if (trimmed.startsWith("//")) {
    return { valid: false, reason: "Protokolsüz harici URL kullanılamaz." }
  }

  if (trimmed.startsWith("/")) {
    if (!trimmed.startsWith("/api/")) {
      return {
        valid: false,
        reason: "İstemci yalnızca /api/ altındaki sunucu proxy yolunu çağırabilir.",
      }
    }
    return { valid: true, url: trimmed }
  }

  try {
    const parsed = new URL(trimmed)
    if (parsed.username || parsed.password) {
      return { valid: false, reason: "Endpoint adresinde kimlik bilgisi bulunamaz." }
    }

    const isLocalHttp =
      parsed.protocol === "http:" &&
      (parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1")

    if (parsed.protocol !== "https:" && !isLocalHttp) {
      return {
        valid: false,
        reason: "AI proxy adresi HTTPS olmalıdır (yerel geliştirme hariç).",
      }
    }

    if (isDirectLlmHost(parsed.hostname)) {
      return {
        valid: false,
        reason: "Üçüncü parti LLM sağlayıcılarına doğrudan istemci çağrısı kapalıdır.",
      }
    }

    if (!parsed.pathname.startsWith("/api/")) {
      return {
        valid: false,
        reason: "Yalnızca /api/ proxy uç noktalarına izin verilir.",
      }
    }
    return { valid: true, url: parsed.toString() }
  } catch {
    return { valid: false, reason: "Geçersiz endpoint biçimi." }
  }
}

/**
 * Varsayilan Statik MVP adaptoru: harici ag istegi atmaz, sifir maliyet ve sifir gizli anahtar kullanir.
 */
export function createStaticExplanationAdapter(): ExplanationAdapter {
  return {
    mode: "static",
    async explain(violation: Violation): Promise<ExplanationResolution> {
      return {
        explanation: getFallbackExplanation(violation),
        fallbackUsed: false,
        fallbackReason: "disabled",
      }
    },
  }
}

function extractRawJsonPayload(bodyText: string): string {
  try {
    const parsed: unknown = JSON.parse(bodyText)
    if (typeof parsed === "object" && parsed !== null && !Array.isArray(parsed)) {
      const container = parsed as Record<string, unknown>
      if (typeof container.rawText === "string") {
        return container.rawText
      }
      if (typeof container.explanation === "object" && container.explanation !== null) {
        return JSON.stringify(container.explanation)
      }
    }
  } catch {
    // Ham metin dogrudan K3 dogrulayicisina aktarilir
  }
  return bodyText
}

function isAbortError(error: unknown): boolean {
  return (
    (error instanceof DOMException && error.name === "AbortError") ||
    (error instanceof Error && error.name === "AbortError")
  )
}

/**
 * Opsiyonel sunucu proxy adaptoru (/api/explain).
 * Tarayicida asla API anahtari tutmaz; timeout, HTTP hatasi veya sema ihlalinde otomatik static fallback'e duser.
 */
export function createServerExplanationAdapter(
  options: ServerAdapterOptions = {}
): ExplanationAdapter {
  const endpoint = options.endpoint ?? DEFAULT_AI_ENDPOINT
  const timeoutMs = options.timeoutMs ?? DEFAULT_AI_TIMEOUT_MS
  const fetchImpl = options.fetchImpl ?? globalThis.fetch?.bind(globalThis)
  const origin =
    options.currentOrigin ??
    (typeof window !== "undefined" ? window.location.origin : undefined)

  return {
    mode: "remote",
    async explain(violation: Violation): Promise<ExplanationResolution> {
      const validation = validateExplanationEndpoint(endpoint, origin)
      if (!validation.valid || !fetchImpl) {
        return {
          explanation: getFallbackExplanation(violation),
          fallbackUsed: true,
          fallbackReason: "invalid-endpoint",
        }
      }

      const prompt = buildExplanationPrompt(violation)
      const controller = new AbortController()
      const timer = setTimeout(() => {
        controller.abort()
      }, timeoutMs)

      try {
        const response = await fetchImpl(validation.url, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            ruleId: prompt.payload.ruleId,
            payload: prompt.payload,
          }),
          signal: controller.signal,
        })

        if (!response.ok) {
          return {
            explanation: getFallbackExplanation(violation),
            fallbackUsed: true,
            fallbackReason: "http-error",
          }
        }

        const rawBody = await response.text()
        const candidateJson = extractRawJsonPayload(rawBody)
        const validated = parseAndValidateAIExplanation(candidateJson, violation)

        if (validated.source !== "ai") {
          return {
            explanation: validated,
            fallbackUsed: true,
            fallbackReason: "invalid-schema",
          }
        }

        return {
          explanation: validated,
          fallbackUsed: false,
        }
      } catch (error) {
        return {
          explanation: getFallbackExplanation(violation),
          fallbackUsed: true,
          fallbackReason: isAbortError(error) ? "timeout" : "network-error",
        }
      } finally {
        clearTimeout(timer)
      }
    },
  }
}

/**
 * Bir tarama sonucundaki tum ihlaller icin adaptoru kullanarak guvenli aciklama haritasi uretir.
 */
export async function resolveAllExplanations(
  violations: readonly Violation[],
  adapter: ExplanationAdapter
): Promise<Partial<Record<string, Explanation>>> {
  if (violations.length === 0) {
    return {}
  }

  const entries = await Promise.all(
    violations.map(async (violation) => {
      const resolution = await adapter.explain(violation)
      return [violation.ruleId, resolution.explanation] as const
    })
  )

  return Object.fromEntries(entries)
}

/**
 * Yayin kapsami geregi varsayilan olarak Statik MVP adaptorunu dondurur.
 * Yalnizca acikca gecerli bir same-origin /api/ proxy yolu tanimlandiginda sunucu modunu acar.
 */
export function getDefaultExplanationAdapter(): ExplanationAdapter {
  const configuredEndpoint = import.meta.env.VITE_AI_EXPLAIN_ENDPOINT
  if (typeof configuredEndpoint === "string" && configuredEndpoint.trim().length > 0) {
    const validation = validateExplanationEndpoint(
      configuredEndpoint,
      typeof window !== "undefined" ? window.location.origin : undefined
    )
    if (validation.valid) {
      return createServerExplanationAdapter({ endpoint: validation.url })
    }
  }
  return createStaticExplanationAdapter()
}
