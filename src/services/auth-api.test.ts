import { describe, expect, it, vi } from "vitest"

import { AuthApiError, createAuthApiClient, resolveApiBaseUrl } from "@/services/auth-api"
import type { ScanResult } from "@/types/scan"

const SAMPLE_RESULT: ScanResult = {
  targetUrl: "https://example.com/",
  targetTitle: "Example Domain",
  scannedAt: "2026-12-28T10:00:00.000Z",
  violations: [],
  summary: {
    violationRuleCount: 0,
    affectedNodeCount: 0,
    incompleteCount: 0,
    passedRuleCount: 10,
  },
  manualChecksRequired: ["Klavye kullanımı"],
}

describe("resolveApiBaseUrl", () => {
  it("derives base URL from VITE_SCAN_API_URL and prefers explicit VITE_API_BASE_URL", () => {
    expect(resolveApiBaseUrl("", "https://access-lab-api.onrender.com/api/scan")).toBe(
      "https://access-lab-api.onrender.com"
    )
    expect(
      resolveApiBaseUrl(
        "https://custom.example.com/",
        "https://access-lab-api.onrender.com/api/scan"
      )
    ).toBe("https://custom.example.com")
    expect(resolveApiBaseUrl("", "http://127.0.0.1:4000/api/scan")).toBe(
      "http://127.0.0.1:4000"
    )
  })

  it("rejects insecure remote http URLs and credentialed URLs", () => {
    expect(resolveApiBaseUrl("", "http://example.com/api/scan")).toBe("")
    expect(resolveApiBaseUrl("https://user:pass@example.com", "")).toBe("")
    expect(resolveApiBaseUrl("", "")).toBe("")
  })
})

describe("createAuthApiClient", () => {
  it("sends auth and report requests with Bearer token and maps 401 errors", async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(
        Response.json(
          {
            token: "tok_123",
            user: { id: "u1", email: "a@b.com", name: "Ada", createdAt: "2026-12-28T10:00:00Z" },
          },
          { status: 201 }
        )
      )
      .mockResolvedValueOnce(
        Response.json(
          {
            report: {
              id: "r1",
              targetUrl: SAMPLE_RESULT.targetUrl,
              targetTitle: SAMPLE_RESULT.targetTitle,
              scannedAt: SAMPLE_RESULT.scannedAt,
              summary: SAMPLE_RESULT.summary,
              createdAt: "2026-12-28T10:01:00Z",
            },
          },
          { status: 201 }
        )
      )
      .mockResolvedValueOnce(
        Response.json(
          {
            reports: [],
          },
          { status: 200 }
        )
      )
      .mockResolvedValueOnce(
        Response.json(
          {
            error: "Oturum geçersiz veya süresi dolmuş.",
          },
          { status: 401 }
        )
      )

    const client = createAuthApiClient({
      baseUrl: "https://access-lab-api.onrender.com",
      fetchImpl: fetchMock,
    })

    const reg = await client.register({ email: "a@b.com", password: "password123", name: "Ada" })
    expect(reg.token).toBe("tok_123")
    expect(fetchMock.mock.calls[0]?.[0]).toBe("https://access-lab-api.onrender.com/api/auth/register")

    const saved = await client.saveReport("tok_123", SAMPLE_RESULT)
    expect(saved.id).toBe("r1")
    const secondHeaders = fetchMock.mock.calls[1]?.[1]?.headers as Record<string, string> | undefined
    expect(secondHeaders?.Authorization).toBe("Bearer tok_123")

    const list = await client.listReports("tok_123")
    expect(list).toEqual([])

    await expect(client.getMe("bad_tok")).rejects.toMatchObject({
      name: "AuthApiError",
      status: 401,
    } satisfies Partial<AuthApiError>)
  })
})
