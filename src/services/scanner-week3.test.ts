// @vitest-environment jsdom
import axe from "axe-core"
import { afterEach, describe, expect, it, vi } from "vitest"

import accessibleDemoHtml from "../../public/demos/demo-accessible.html?raw"
import inaccessibleDemoHtml from "../../public/demos/demo-inaccessible.html?raw"
import { staticExplanations } from "@/data/static-explanations"
import { DEFAULT_MANUAL_CHECKS } from "@/services/demo-targets"
import {
  buildManualChecksRequired,
  mapAxeResultsToScanResult,
  scanDemoPage,
  type AxeRunner,
} from "@/services/scanner"

const DEMO_HTML_FILES = {
  "demo-inaccessible.html": inaccessibleDemoHtml,
  "demo-accessible.html": accessibleDemoHtml,
} as const

type DemoFileName = keyof typeof DEMO_HTML_FILES

async function runRealAxeOnDemoHtml(fileName: DemoFileName, targetUrl: string) {
  const html = DEMO_HTML_FILES[fileName]
  document.open()
  document.write(html)
  document.close()

  // jsdom ortaminda canvas/layout motoru bulunmadigi icin yalnizca color-contrast kurali devre disi birakilir.
  const axeResults = await axe.run(document.documentElement, {
    rules: {
      "color-contrast": { enabled: false },
    },
  })

  return {
    html,
    scanResult: mapAxeResultsToScanResult(
      targetUrl,
      document.title,
      axeResults
    ),
  }
}

function createHtmlFetchResponse(
  status = 200,
  contentType = "text/html; charset=utf-8"
): Response {
  return new Response("<!doctype html><html lang='tr'><body></body></html>", {
    status,
    headers: { "content-type": contentType },
  })
}

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  document.body.innerHTML = ""
})

describe("T01 — axe-core normalizasyon donusumu ve manuel kontrol isaretlemesi", () => {
  it("ham axe sonucunu ScanResult sozlesmesine donusturur, kural/oge sayisini ayirir ve incomplete kurallari manuel kontrole ekler", () => {
    const rawAxe: Pick<axe.AxeResults, "violations" | "incomplete" | "passes"> = {
      violations: [
        {
          id: "color-contrast",
          impact: "serious",
          description: "Renk kontrasti yetersiz",
          help: "Elements must meet minimum color contrast ratio thresholds",
          helpUrl: "https://dequeuniversity.com/rules/axe/4.10/color-contrast",
          tags: ["wcag2aa", "wcag143", "cat.color", "wcag143"],
          nodes: [
            {
              html: '<p class="low-contrast-note">Not</p>',
              target: [".low-contrast-note"],
              failureSummary: "  Kontrast 2.32  ",
              any: [],
              all: [],
              none: [],
            },
            {
              html: '<button class="low-contrast-btn">Gonder</button>',
              target: [".low-contrast-btn"],
              failureSummary: "Kontrast 2.32",
              any: [],
              all: [],
              none: [],
            },
          ],
        },
        {
          id: "image-alt",
          impact: "critical",
          description: "Gorselde alt metni eksik",
          help: "Images must have alternate text",
          helpUrl: "https://dequeuniversity.com/rules/axe/4.10/image-alt",
          tags: ["wcag2a", "wcag111"],
          nodes: [
            {
              html: '<img src="logo.svg">',
              target: [".card > img"],
              failureSummary: "Element does not have an alt attribute",
              any: [],
              all: [],
              none: [],
            },
          ],
        },
        {
          id: "label",
          impact: "critical",
          description: "Form alaninda etiket eksik",
          help: "Form elements must have labels",
          helpUrl: "https://dequeuniversity.com/rules/axe/4.10/label",
          tags: ["wcag2a", "wcag131", "wcag412"],
          nodes: [
            {
              html: '<input type="email" name="email">',
              target: ['input[name="email"]'],
              failureSummary: "Form element does not have an implicit or explicit label",
              any: [],
              all: [],
              none: [],
            },
          ],
        },
      ],
      incomplete: [
        {
          id: "color-contrast",
          description: "Arka plan goruntusu nedeniyle kesin kontrast hesaplanamadi",
          help: "Elements must meet minimum color contrast ratio thresholds",
          helpUrl: "https://dequeuniversity.com/rules/axe/4.10/color-contrast",
          tags: ["wcag2aa"],
          nodes: [],
        },
        {
          id: "color-contrast",
          description: "Tekrarli incomplete kaydi",
          help: "Elements must meet minimum color contrast ratio thresholds",
          helpUrl: "https://dequeuniversity.com/rules/axe/4.10/color-contrast",
          tags: ["wcag2aa"],
          nodes: [],
        },
      ],
      passes: [
        {
          id: "html-has-lang",
          description: "html lang tanimli",
          help: "<html> element must have a lang attribute",
          helpUrl: "https://dequeuniversity.com/rules/axe/4.10/html-has-lang",
          tags: ["wcag2a"],
          nodes: [],
        },
      ],
    }

    const result = mapAxeResultsToScanResult(
      "/demos/demo-inaccessible.html",
      "AccessLab Demo — Sorunlu Sayfa",
      rawAxe
    )

    expect(result.violations.map((v) => v.ruleId)).toEqual([
      "image-alt",
      "label",
      "color-contrast",
    ])
    expect(result.summary).toEqual({
      violationRuleCount: 3,
      affectedNodeCount: 4,
      incompleteCount: 2,
      passedRuleCount: 1,
    })
    expect("compliancePercentage" in result.summary).toBe(false)
    expect(result.manualChecksRequired.length).toBe(DEFAULT_MANUAL_CHECKS.length + 1)
    expect(
      result.manualChecksRequired.some((entry) =>
        entry.includes("color-contrast")
      )
    ).toBe(true)
  })

  it("buildManualChecksRequired bos kural kimliklerini yoksayar ve sabit kontrolleri korur", () => {
    const checks = buildManualChecksRequired([
      { id: "   ", help: "Gecersiz" },
      { id: "aria-allowed-attr", help: "" },
    ])

    expect(checks.slice(0, DEFAULT_MANUAL_CHECKS.length)).toEqual([
      ...DEFAULT_MANUAL_CHECKS,
    ])
    expect(checks[checks.length - 1]).toBe(
      "Otomatik doğrulanamayan kural — manuel kontrol gerekli: aria-allowed-attr"
    )
  })
})

describe("T04 — gercek hatali demo sayfasi (demo-inaccessible.html) axe-core taramasi", () => {
  it("image-alt ve label ihlallerini gercek axe-core ile yakalar, K3 aciklamalariyla eslestirir", async () => {
    const { html, scanResult } = await runRealAxeOnDemoHtml(
      "demo-inaccessible.html",
      "/demos/demo-inaccessible.html"
    )

    const ruleIds = scanResult.violations.map((v) => v.ruleId)

    expect(scanResult.targetUrl).toBe("/demos/demo-inaccessible.html")
    expect(scanResult.targetTitle).toBe("AccessLab Demo — Sorunlu Sayfa")
    expect(ruleIds).toContain("image-alt")
    expect(ruleIds).toContain("label")
    expect(scanResult.summary.violationRuleCount).toBeGreaterThanOrEqual(2)
    expect(scanResult.summary.affectedNodeCount).toBeGreaterThanOrEqual(
      scanResult.summary.violationRuleCount
    )
    expect(scanResult.manualChecksRequired.length).toBeGreaterThanOrEqual(
      DEFAULT_MANUAL_CHECKS.length
    )

    for (const ruleId of ["image-alt", "label"]) {
      expect(staticExplanations[ruleId]).toBeDefined()
    }

    // 3. kategori olan dusuk kontrastli CSS orneklerinin demo sayfasinda korundugunu dogrula
    expect(html).toContain("low-contrast-note")
    expect(html).toContain("low-contrast-btn")
    expect(html).toContain("color: #aaaaaa")
  })
})

describe("T05 — duzeltilmis demo sayfasi (demo-accessible.html) once/sonra beklentisi", () => {
  it("hatali demoda bulunan image-alt ve label ihlalleri duzeltilmis demoda sifirlanir, manuel kontroller korunur", async () => {
    const before = await runRealAxeOnDemoHtml(
      "demo-inaccessible.html",
      "/demos/demo-inaccessible.html"
    )
    const after = await runRealAxeOnDemoHtml(
      "demo-accessible.html",
      "/demos/demo-accessible.html"
    )

    expect(before.scanResult.summary.violationRuleCount).toBeGreaterThan(0)
    expect(before.scanResult.violations.map((v) => v.ruleId)).toEqual(
      expect.arrayContaining(["image-alt", "label"])
    )

    expect(after.scanResult.targetUrl).toBe("/demos/demo-accessible.html")
    expect(after.scanResult.targetTitle).toBe("AccessLab Demo — Düzeltilmiş Sayfa")
    expect(after.scanResult.violations).toEqual([])
    expect(after.scanResult.summary.violationRuleCount).toBe(0)
    expect(after.scanResult.summary.affectedNodeCount).toBe(0)
    expect(after.scanResult.summary.passedRuleCount).toBeGreaterThan(0)
    expect(after.scanResult.manualChecksRequired.length).toBeGreaterThanOrEqual(
      DEFAULT_MANUAL_CHECKS.length
    )
  })
})

describe("scanDemoPage — basarisiz tarama, iframe ve yuklenme sinir durumlari", () => {
  it("ucuncu parti URL ve izin disi yollari fetch cagirmadan reddeder", async () => {
    const fetchMock = vi.fn()
    vi.stubGlobal("fetch", fetchMock)

    await expect(
      scanDemoPage("https://evil.example/demos/demo-inaccessible.html")
    ).rejects.toThrow(/Üçüncü parti URL taraması kapalıdır/)

    await expect(scanDemoPage("/demos/izin-disi.html")).rejects.toThrow(
      /yalnızca izin verilen demo sayfaları/
    )

    expect(fetchMock).not.toHaveBeenCalled()
    expect(document.querySelectorAll("iframe")).toHaveLength(0)
  })

  it("HTTP 404 yanitinda anlamli hata firlatir ve DOM'da iframe olusturmaz", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(createHtmlFetchResponse(404))
    )

    await expect(scanDemoPage("/demos/demo-inaccessible.html")).rejects.toThrow(
      /HTTP 404/
    )
    expect(document.querySelectorAll("iframe")).toHaveLength(0)
  })

  it("HTML disi content-type geldiginde taramayi reddeder", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(createHtmlFetchResponse(200, "application/json"))
    )

    await expect(scanDemoPage("/demos/demo-inaccessible.html")).rejects.toThrow(
      "Beklenen HTML içeriği alınamadı."
    )
    expect(document.querySelectorAll("iframe")).toHaveLength(0)
  })

  it("iframe onerror tetiklenince hata firlatir ve iframe'i DOM'dan temizler", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(createHtmlFetchResponse(200))
    )

    const originalAppendChild = document.body.appendChild.bind(document.body)
    vi.spyOn(document.body, "appendChild").mockImplementation((node) => {
      const appended = originalAppendChild(node)
      if (node instanceof HTMLIFrameElement) {
        queueMicrotask(() => {
          node.onerror?.(new Event("error"))
        })
      }
      return appended
    })

    await expect(scanDemoPage("/demos/demo-inaccessible.html")).rejects.toThrow(
      "Demo sayfası tarama alanına yüklenemedi."
    )
    expect(document.querySelectorAll("iframe")).toHaveLength(0)
  })

  it("iframe yuklenme suresini asarsa zaman asimi hatasi firlatir ve iframe'i temizler", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(createHtmlFetchResponse(200))
    )

    await expect(
      scanDemoPage("/demos/demo-inaccessible.html", { timeoutMs: 25 })
    ).rejects.toThrow("Tarama zaman aşımına uğradı. Lütfen tekrar deneyin.")
    expect(document.querySelectorAll("iframe")).toHaveLength(0)
  })

  it("iframe contentDocument bos donerse hata firlatir ve iframe'i temizler", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(createHtmlFetchResponse(200))
    )

    const originalAppendChild = document.body.appendChild.bind(document.body)
    vi.spyOn(document.body, "appendChild").mockImplementation((node) => {
      const appended = originalAppendChild(node)
      if (node instanceof HTMLIFrameElement) {
        queueMicrotask(() => {
          node.onload?.(new Event("load"))
        })
      }
      return appended
    })

    await expect(scanDemoPage("/demos/demo-inaccessible.html")).rejects.toThrow(
      "Demo sayfası belge içeriğine erişilemedi."
    )
    expect(document.querySelectorAll("iframe")).toHaveLength(0)
  })

  it("axe calistiricisi hata firlatirsa hatayi iletir ve iframe'i DOM'dan temizler", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(createHtmlFetchResponse(200))
    )

    const mockIframeDoc = document.implementation.createHTMLDocument(
      "AccessLab Demo — Sorunlu Sayfa"
    )
    const originalAppendChild = document.body.appendChild.bind(document.body)
    vi.spyOn(document.body, "appendChild").mockImplementation((node) => {
      const appended = originalAppendChild(node)
      if (node instanceof HTMLIFrameElement) {
        Object.defineProperty(node, "contentDocument", {
          configurable: true,
          value: mockIframeDoc,
        })
        queueMicrotask(() => {
          node.onload?.(new Event("load"))
        })
      }
      return appended
    })

    const failingRunner: AxeRunner = vi
      .fn()
      .mockRejectedValue(new Error("axe motor hatası"))

    await expect(
      scanDemoPage("/demos/demo-inaccessible.html", {}, failingRunner)
    ).rejects.toThrow("axe motor hatası")
    expect(document.querySelectorAll("iframe")).toHaveLength(0)
  })

  it("basarili iframe yuklemesinde normalize edilmis ScanResult dondurur ve iframe'i temizler", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(createHtmlFetchResponse(200))
    )

    const mockIframeDoc = document.implementation.createHTMLDocument(
      "AccessLab Demo — Düzeltilmiş Sayfa"
    )
    const originalAppendChild = document.body.appendChild.bind(document.body)
    vi.spyOn(document.body, "appendChild").mockImplementation((node) => {
      const appended = originalAppendChild(node)
      if (node instanceof HTMLIFrameElement) {
        Object.defineProperty(node, "contentDocument", {
          configurable: true,
          value: mockIframeDoc,
        })
        queueMicrotask(() => {
          node.onload?.(new Event("load"))
        })
      }
      return appended
    })

    const cleanRunner: AxeRunner = vi.fn().mockResolvedValue({
      violations: [],
      incomplete: [],
      passes: [
        {
          id: "document-title",
          description: "title",
          help: "Documents must have <title> element",
          helpUrl: "https://dequeuniversity.com/rules/axe/4.10/document-title",
          tags: ["wcag2a"],
          nodes: [],
        },
      ],
    } as unknown as axe.AxeResults)

    const result = await scanDemoPage(
      "/demos/demo-accessible.html",
      {},
      cleanRunner
    )

    expect(result.targetUrl).toBe("/demos/demo-accessible.html")
    expect(result.targetTitle).toBe("AccessLab Demo — Düzeltilmiş Sayfa")
    expect(result.summary.violationRuleCount).toBe(0)
    expect(result.summary.passedRuleCount).toBe(1)
    expect(document.querySelectorAll("iframe")).toHaveLength(0)
  })
})
