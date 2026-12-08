import { describe, it } from "node:test"
import assert from "node:assert/strict"
import {
  explainViolationWithAI,
  validateAIExplanationOutput,
  validateExplainPayload,
} from "../src/explain.mjs"
import { createScannerServer } from "../src/server.mjs"

const SAMPLE_BODY = {
  ruleId: "image-alt",
  payload: {
    ruleId: "image-alt",
    impact: "critical",
    help: "Images must have alternate text",
    wcagTags: ["wcag2a", "wcag111"],
    nodeCount: 1,
    sampleNodes: [
      {
        selector: ".card > img",
        htmlSnippet: '<img src="logo.png">',
        failureSummary: "Element does not have an alt attribute",
      },
    ],
  },
}

const VALID_EXPLANATION = {
  ruleId: "image-alt",
  summary: "Görsele açıklayıcı bir alt metin ekleyin.",
  detail: "Ekran okuyucu kullanıcıları görselin içeriğini alt özniteliğinden öğrenir.",
  wcagRef: "WCAG 2.2 — 1.1.1 Non-text Content (Seviye A)",
  fixExample: '<img src="logo.png" alt="AccessLab logosu">',
  source: "ai",
}

describe("AI explain service", () => {
  it("validates payload structure and truncates oversized fields", () => {
    const clean = validateExplainPayload(SAMPLE_BODY)
    assert.equal(clean.ruleId, "image-alt")
    assert.equal(clean.sampleNodes.length, 1)

    assert.throws(() => validateExplainPayload({}), /Eksik bulgu payload/)
    assert.throws(
      () => validateExplainPayload({ payload: { ruleId: "" } }),
      /Geçersiz ruleId/
    )
  })

  it("rejects AI JSON output that violates schema or mismatches ruleId", () => {
    assert.throws(
      () => validateAIExplanationOutput("not json", "image-alt"),
      /geçerli JSON değil/
    )
    assert.throws(
      () =>
        validateAIExplanationOutput(
          JSON.stringify({ ...VALID_EXPLANATION, ruleId: "label" }),
          "image-alt"
        ),
      /şema kurallarına uymuyor/
    )
    assert.throws(
      () =>
        validateAIExplanationOutput(
          JSON.stringify({ ...VALID_EXPLANATION, summary: "a".repeat(151) }),
          "image-alt"
        ),
      /şema kurallarına uymuyor/
    )
  })

  it("calls Gemini API with x-goog-api-key header when GEMINI_API_KEY is set", async () => {
    let capturedUrl = ""
    let capturedHeaders = {}
    const fetchMock = async (url, init) => {
      capturedUrl = url
      capturedHeaders = init.headers
      return new Response(
        JSON.stringify({
          candidates: [
            {
              content: {
                parts: [{ text: JSON.stringify(VALID_EXPLANATION) }],
              },
            },
          ],
        }),
        { status: 200 }
      )
    }

    const result = await explainViolationWithAI(SAMPLE_BODY, {
      env: { GEMINI_API_KEY: "test-gemini-secret" },
      fetchImpl: fetchMock,
    })

    assert.equal(result.source, "ai")
    assert.equal(result.ruleId, "image-alt")
    assert.match(capturedUrl, /generativelanguage\.googleapis\.com/)
    assert.doesNotMatch(capturedUrl, /test-gemini-secret/)
    assert.equal(capturedHeaders["x-goog-api-key"], "test-gemini-secret")
  })

  it("returns 503 when neither GEMINI_API_KEY nor OPENAI_API_KEY is configured", async () => {
    await assert.rejects(
      () => explainViolationWithAI(SAMPLE_BODY, { env: {} }),
      (err) => err.statusCode === 503
    )
  })

  it("exposes POST /api/explain over HTTP with CORS and validation", async () => {
    const origin = "http://localhost:5173"
    const server = createScannerServer(
      async () => {
        throw new Error("should not scan")
      },
      async () => VALID_EXPLANATION
    )
    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve))
    try {
      const { port } = server.address()
      const base = `http://127.0.0.1:${port}`

      const okRes = await fetch(`${base}/api/explain`, {
        method: "POST",
        headers: { Origin: origin, "Content-Type": "application/json" },
        body: JSON.stringify(SAMPLE_BODY),
      })
      assert.equal(okRes.status, 200)
      const okJson = await okRes.json()
      assert.equal(okJson.explanation.source, "ai")
      assert.equal(okJson.explanation.ruleId, "image-alt")

      const badOriginRes = await fetch(`${base}/api/explain`, {
        method: "POST",
        headers: { Origin: "https://evil.example", "Content-Type": "application/json" },
        body: JSON.stringify(SAMPLE_BODY),
      })
      assert.equal(badOriginRes.status, 403)
    } finally {
      await new Promise((resolve, reject) =>
        server.close((err) => (err ? reject(err) : resolve()))
      )
    }
  })
})
