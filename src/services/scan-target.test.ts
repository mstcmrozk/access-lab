import { describe, expect, it, vi } from "vitest"
import { demoScan } from "@/data/demo-scan"
import {
  isDemoTarget,
  normalizeExternalTarget,
  scanTarget,
} from "@/services/scan-target"

describe("external scan client", () => {
  it("keeps same-origin demo targets on the local scanner", () => {
    expect(isDemoTarget("/demos/demo-accessible.html")).toBe(true)
    expect(isDemoTarget("https://www.anadolu.edu.tr")).toBe(false)
  })

  it("accepts an ordinary domain as an HTTPS target", () => {
    expect(normalizeExternalTarget("turkiye.gov.tr")).toBe("https://turkiye.gov.tr/")
    expect(normalizeExternalTarget(" https://www.anadolu.edu.tr/tr ")).toBe(
      "https://www.anadolu.edu.tr/tr"
    )
  })

  it("rejects non-web and local targets on the client", () => {
    for (const input of [
      "",
      "//evil.example",
      "javascript:alert(1)",
      "file:///etc/passwd",
      "http://127.0.0.1/",
      "http://localhost:8080",
      "https://username:password@example.com/",
    ]) {
      expect(() => normalizeExternalTarget(input)).toThrow()
    }
  })

  it("shows a clear backend-not-configured message", async () => {
    await expect(
      scanTarget("https://www.anadolu.edu.tr", vi.fn<typeof fetch>(), "")
    ).rejects.toThrow("sunucu henüz bağlanmadı")
  })

  it("posts external target to the configured HTTPS scanner API and preserves ScanResult", async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
      Response.json({ ...demoScan, targetUrl: "https://www.anadolu.edu.tr/" })
    )
    const result = await scanTarget(
      "www.anadolu.edu.tr",
      fetchMock,
      "https://api.example.org/api/scan"
    )
    expect(fetchMock).toHaveBeenCalledTimes(1)
    const [endpoint, init] = fetchMock.mock.calls[0]
    expect(endpoint).toBe("https://api.example.org/api/scan")
    expect(init?.method).toBe("POST")
    expect(JSON.parse(String(init?.body))).toEqual({
      url: "https://www.anadolu.edu.tr/",
    })
    expect(result.summary).toEqual(demoScan.summary)
  })

  it("rejects broken API payloads and handles HTTP errors", async () => {
    const invalid = vi.fn<typeof fetch>().mockResolvedValue(Response.json({ ok: true }))
    await expect(
      scanTarget("anadolu.edu.tr", invalid, "https://api.example.org/api/scan")
    ).rejects.toThrow("ScanResult")

    const rateLimit = vi.fn<typeof fetch>().mockResolvedValue(new Response(null, { status: 429 }))
    await expect(
      scanTarget("anadolu.edu.tr", rateLimit, "https://api.example.org/api/scan")
    ).rejects.toThrow("Tarama sınırına")

    await expect(
      scanTarget("anadolu.edu.tr", invalid, "http://api.example.org/api/scan")
    ).rejects.toThrow("HTTPS")

    const gatewayTimeout = vi.fn<typeof fetch>().mockResolvedValue(new Response(null, { status: 504 }))
    await expect(
      scanTarget("anadolu.edu.tr", gatewayTimeout, "https://api.example.org/api/scan")
    ).rejects.toThrow("zaman aşımına uğradı")

    const badGateway = vi.fn<typeof fetch>().mockResolvedValue(new Response(null, { status: 502 }))
    await expect(
      scanTarget("youtube.com", badGateway, "https://api.example.org/api/scan")
    ).rejects.toThrow(/HTTP 502.*tekrar deneyin/i)
  })
  it("cancels a stalled remote request with a useful timeout error", async () => {
    const neverResponds = vi.fn<typeof fetch>().mockImplementation(
      (_url, options) =>
        new Promise<Response>((_resolve, reject) => {
          const signal = options?.signal
          signal?.addEventListener("abort", () => {
            reject(new DOMException("Aborted", "AbortError"))
          }, { once: true })
        })
    )

    await expect(
      scanTarget(
        "https://www.anadolu.edu.tr",
        neverResponds,
        "https://api.example.org/api/scan",
        15
      )
    ).rejects.toThrow("zaman aşımına uğradı")

    expect(neverResponds).toHaveBeenCalledOnce()
  })

})
