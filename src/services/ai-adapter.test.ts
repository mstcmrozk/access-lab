import { describe, expect, it, vi } from "vitest"

import {
  createServerExplanationAdapter,
  createStaticExplanationAdapter,
  resolveAllExplanations,
  validateExplanationEndpoint,
} from "@/services/ai-adapter"
import type { Violation } from "@/types/scan"

const SAMPLE_VIOLATION: Violation = {
  ruleId: "image-alt",
  impact: "critical",
  description: "Görsellerin alternatif metni olmalıdır.",
  help: "Images must have alternate text",
  helpUrl: "https://dequeuniversity.com/rules/axe/4.10/image-alt",
  wcagTags: ["wcag2a", "wcag111"],
  nodes: [
    {
      target: [".card > img"],
      html: '<img src="logo.png" onclick="alert(1)"><script>steal()</script>',
      failureSummary: "Fix any of the following: Element does not have an alt attribute",
    },
  ],
  nodeCount: 1,
}

const VALID_AI_RESPONSE = {
  ruleId: "image-alt",
  summary: "Görsele açıklayıcı bir alt metin ekleyin.",
  detail: "Ekran okuyucular görsel içeriğini alt özniteliğinden okur.",
  wcagRef: "WCAG 2.2 — 1.1.1 Non-text Content (Seviye A)",
  fixExample: '<img src="logo.png" alt="AccessLab logosu">',
  source: "ai",
}

const SOURCE_MODULES = import.meta.glob<string>(
  ["/src/**/*.ts", "/src/**/*.tsx", "!/src/**/*.test.ts", "!/src/**/*.test.tsx"],
  { query: "?raw", import: "default", eager: true }
)

describe("validateExplanationEndpoint", () => {
  it("yalnizca guvenli /api/ proxy yollarini (same-origin, localhost veya HTTPS backend) kabul eder", () => {
    expect(validateExplanationEndpoint("/api/explain")).toEqual({
      valid: true,
      url: "/api/explain",
    })

    expect(
      validateExplanationEndpoint(
        "http://localhost:4000/api/explain",
        "http://localhost:5173"
      )
    ).toEqual({
      valid: true,
      url: "http://localhost:4000/api/explain",
    })

    expect(
      validateExplanationEndpoint(
        "https://accesslab-api.onrender.com/api/explain",
        "https://mstcmrozk.github.io"
      )
    ).toEqual({
      valid: true,
      url: "https://accesslab-api.onrender.com/api/explain",
    })
  })

  it("dogrudan LLM saglayici URL'lerini, guvensiz HTTP'yi ve /api/ disi yollari reddeder", () => {
    expect(
      validateExplanationEndpoint("https://api.openai.com/v1/chat/completions", "http://localhost:5173").valid
    ).toBe(false)
    expect(
      validateExplanationEndpoint("https://generativelanguage.googleapis.com/api/explain").valid
    ).toBe(false)
    expect(validateExplanationEndpoint("http://example.com/api/explain").valid).toBe(false)
    expect(validateExplanationEndpoint("//evil.com/api/explain").valid).toBe(false)
    expect(validateExplanationEndpoint("/demos/demo-inaccessible.html").valid).toBe(false)
    expect(validateExplanationEndpoint("javascript:alert(1)").valid).toBe(false)
    expect(validateExplanationEndpoint("").valid).toBe(false)
  })
})

describe("createStaticExplanationAdapter", () => {
  it("varsayilan statik MVP modunda ag istegi atmadan dogrulanmis statik aciklama doner", async () => {
    const adapter = createStaticExplanationAdapter()
    expect(adapter.mode).toBe("static")

    const resolution = await adapter.explain(SAMPLE_VIOLATION)
    expect(resolution.explanation.source).toBe("static")
    expect(resolution.explanation.ruleId).toBe("image-alt")
    expect(resolution.fallbackUsed).toBe(false)
    expect(resolution.fallbackReason).toBe("disabled")
  })
})

describe("createServerExplanationAdapter", () => {
  it("gecerli AI JSON yanitini dogrular ve yalnizca temizlenmis yuk gonderir", async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(JSON.stringify(VALID_AI_RESPONSE), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      })
    )

    const adapter = createServerExplanationAdapter({
      endpoint: "/api/explain",
      fetchImpl: fetchMock,
    })

    const resolution = await adapter.explain(SAMPLE_VIOLATION)
    expect(resolution.fallbackUsed).toBe(false)
    expect(resolution.explanation).toEqual(VALID_AI_RESPONSE)

    expect(fetchMock).toHaveBeenCalledTimes(1)
    const [, init] = fetchMock.mock.calls[0]
    const sentBody = String(init?.body ?? "")
    expect(sentBody).not.toContain("<script>")
    expect(sentBody).not.toContain("onclick=")
    expect(JSON.stringify(init?.headers ?? {})).not.toMatch(/authorization|api[-_]?key/i)
  })

  it("sunucu sarmalanmis { explanation } veya { rawText } yanitini da dogrular", async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(JSON.stringify({ explanation: VALID_AI_RESPONSE }), { status: 200 })
    )

    const adapter = createServerExplanationAdapter({ fetchImpl: fetchMock })
    const resolution = await adapter.explain(SAMPLE_VIOLATION)
    expect(resolution.fallbackUsed).toBe(false)
    expect(resolution.explanation.source).toBe("ai")
  })

  it("zaman asiminda (timeout) istegi iptal edip statik fallback'e duser", async () => {
    const fetchMock = vi.fn<typeof fetch>(
      (_input, init) =>
        new Promise((_resolve, reject) => {
          init?.signal?.addEventListener("abort", () => {
            reject(new DOMException("The operation was aborted.", "AbortError"))
          })
        })
    )

    const adapter = createServerExplanationAdapter({
      timeoutMs: 15,
      fetchImpl: fetchMock,
    })

    const resolution = await adapter.explain(SAMPLE_VIOLATION)
    expect(resolution.fallbackUsed).toBe(true)
    expect(resolution.fallbackReason).toBe("timeout")
    expect(resolution.explanation.source).toBe("static")
    expect(resolution.explanation.ruleId).toBe("image-alt")
  })

  it("HTTP 429 / 500 ve ag hatalarinda statik fallback'e duser", async () => {
    const rateLimitedFetch = vi.fn<typeof fetch>().mockResolvedValue(
      new Response("Too Many Requests", { status: 429 })
    )
    const rateLimitAdapter = createServerExplanationAdapter({
      fetchImpl: rateLimitedFetch,
    })
    const rateLimitRes = await rateLimitAdapter.explain(SAMPLE_VIOLATION)
    expect(rateLimitRes.fallbackUsed).toBe(true)
    expect(rateLimitRes.fallbackReason).toBe("http-error")
    expect(rateLimitRes.explanation.source).toBe("static")

    const failingFetch = vi.fn<typeof fetch>().mockRejectedValue(new Error("ECONNREFUSED"))
    const networkAdapter = createServerExplanationAdapter({
      fetchImpl: failingFetch,
    })
    const networkRes = await networkAdapter.explain(SAMPLE_VIOLATION)
    expect(networkRes.fallbackUsed).toBe(true)
    expect(networkRes.fallbackReason).toBe("network-error")
    expect(networkRes.explanation.source).toBe("static")
  })

  it("sema ihlali veya ruleId uyusmazliginda statik fallback'e duser", async () => {
    const badSchemaFetch = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(
        JSON.stringify({
          ...VALID_AI_RESPONSE,
          ruleId: "color-contrast",
        }),
        { status: 200 }
      )
    )

    const adapter = createServerExplanationAdapter({ fetchImpl: badSchemaFetch })
    const res = await adapter.explain(SAMPLE_VIOLATION)
    expect(res.fallbackUsed).toBe(true)
    expect(res.fallbackReason).toBe("invalid-schema")
    expect(res.explanation.source).toBe("static")
    expect(res.explanation.ruleId).toBe("image-alt")
  })

  it("gecersiz endpoint durumunda fetch cagirmadan fallback'e duser", async () => {
    const fetchMock = vi.fn<typeof fetch>()
    const adapter = createServerExplanationAdapter({
      endpoint: "https://api.openai.com/v1/chat/completions",
      currentOrigin: "http://localhost:5173",
      fetchImpl: fetchMock,
    })

    const res = await adapter.explain(SAMPLE_VIOLATION)
    expect(fetchMock).not.toHaveBeenCalled()
    expect(res.fallbackUsed).toBe(true)
    expect(res.fallbackReason).toBe("invalid-endpoint")
    expect(res.explanation.source).toBe("static")
  })

  it("resolveAllExplanations birden fazla ihlal icin harita uretir", async () => {
    const adapter = createStaticExplanationAdapter()
    const map = await resolveAllExplanations([SAMPLE_VIOLATION], adapter)
    expect(map["image-alt"]?.source).toBe("static")
  })
})

describe("Tarayici bundle guvenlik siniri", () => {
  it("src/ icindeki hicbir kaynak dosya VITE_ API anahtari veya gizli degisken okumaz", () => {
    const entries = Object.entries(SOURCE_MODULES)
    expect(entries.length).toBeGreaterThan(0)

    const forbiddenEnvPattern =
      /import\.meta\.env\.VITE_[A-Z0-9_]*(?:KEY|SECRET|TOKEN|PASSWORD)/i

    for (const [, content] of entries) {
      expect(content).not.toMatch(forbiddenEnvPattern)
    }
  })
})
