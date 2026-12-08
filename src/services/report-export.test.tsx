// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import axe from "axe-core"
import { afterEach, describe, expect, it, vi } from "vitest"

import inaccessibleDemoHtml from "../../public/demos/demo-inaccessible.html?raw"
import { ScanReport } from "@/components/reports/scan-report"
import {
  emptyScanFixture,
  inaccessibleScanFixture,
} from "@/fixtures/scan-fixtures"
import { buildExplanationMap } from "@/services/explanation"
import {
  buildReportFileName,
  buildScanReportExport,
  compareScanResults,
  downloadScanReportJson,
  REPORT_AUTOMATED_DISCLAIMER,
  REPORT_EXPORT_SCHEMA_VERSION,
  serializeScanReportJson,
} from "@/services/report-export"
import { mapAxeResultsToScanResult } from "@/services/scanner"

async function runRealAxeOnHtml(html: string, targetUrl: string) {
  const parsed = new DOMParser().parseFromString(html, "text/html")
  document.documentElement.lang = parsed.documentElement.lang || "tr"
  document.head.innerHTML = parsed.head.innerHTML
  document.body.innerHTML = parsed.body.innerHTML
  document.title = parsed.title

  const axeResults = await axe.run(document.documentElement, {
    rules: {
      "color-contrast": { enabled: false },
    },
  })

  return mapAxeResultsToScanResult(targetUrl, document.title, axeResults)
}

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  document.head.innerHTML = ""
  document.body.innerHTML = ""
})

describe("JSON rapor disari aktarma (buildScanReportExport & serializeScanReportJson)", () => {
  it("tarama tarihi, hedef, kural bilgisi, ayri kural/oge sayisi ve manuel kontrolleri gecerli JSON olarak uretir", () => {
    const fixedExportedAt = "2026-12-07T11:30:00.000Z"
    const json = serializeScanReportJson(inaccessibleScanFixture, fixedExportedAt)
    const parsed = JSON.parse(json) as ReturnType<typeof buildScanReportExport>

    expect(parsed.schemaVersion).toBe(REPORT_EXPORT_SCHEMA_VERSION)
    expect(parsed.exportedAt).toBe(fixedExportedAt)
    expect(parsed.scannedAt).toBe(inaccessibleScanFixture.scannedAt)
    expect(parsed.target).toEqual({
      url: "/demos/demo-inaccessible.html",
      title: "AccessLab Demo — Sorunlu Sayfa",
    })
    expect(parsed.summary).toEqual({
      violationRuleCount: 3,
      affectedNodeCount: 4,
      incompleteCount: 0,
      passedRuleCount: 12,
    })
    expect("compliancePercentage" in parsed.summary).toBe(false)
    expect(parsed.violations.map((v) => v.ruleId)).toEqual([
      "image-alt",
      "label",
      "color-contrast",
    ])
    expect(parsed.manualChecksRequired).toEqual(
      inaccessibleScanFixture.manualChecksRequired
    )
    expect(parsed.disclaimer).toBe(REPORT_AUTOMATED_DISCLAIMER)
  })

  it("girdi ScanResult nesnesini mutasyona ugratmadan kopyalar", () => {
    const exported = buildScanReportExport(inaccessibleScanFixture)
    exported.violations[0].wcagTags.push("mutated-tag")
    exported.manualChecksRequired.push("mutated-check")

    expect(inaccessibleScanFixture.violations[0].wcagTags).not.toContain(
      "mutated-tag"
    )
    expect(inaccessibleScanFixture.manualChecksRequired).not.toContain(
      "mutated-check"
    )
  })
})

describe("buildReportFileName", () => {
  it("hedef sayfa adi ve tarihten guvenli JSON dosya adi uretir", () => {
    expect(buildReportFileName(inaccessibleScanFixture)).toBe(
      "accesslab-report-demo-inaccessible-2026-12-03.json"
    )
    expect(buildReportFileName(emptyScanFixture)).toBe(
      "accesslab-report-demo-accessible-2026-12-03.json"
    )
  })

  it("yol gecisi veya gecersiz tarih iceren girdilerde guvenli dosya adi uretir", () => {
    const fileName = buildReportFileName({
      ...emptyScanFixture,
      targetUrl: "../../evil/../../Demo Page?.html",
      scannedAt: "not-a-date",
    })

    expect(fileName).not.toContain("..")
    expect(fileName).not.toContain("/")
    expect(fileName).toMatch(/^accesslab-report-[a-z0-9-]+-undated\.json$/)
  })
})

describe("downloadScanReportJson", () => {
  it("Blob olusturur, indirmeyi tetikler, DOM baglantisini ve objectURL bellegini temizler", () => {
    const originalCreateObjectURL = URL.createObjectURL
    const originalRevokeObjectURL = URL.revokeObjectURL
    const createObjectURLMock = vi.fn(() => "blob:accesslab-report")
    const revokeObjectURLMock = vi.fn()
    URL.createObjectURL = createObjectURLMock
    URL.revokeObjectURL = revokeObjectURLMock

    const clickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, "click")
      .mockImplementation(() => {})

    try {
      const fileName = downloadScanReportJson(inaccessibleScanFixture)

      expect(fileName).toBe("accesslab-report-demo-inaccessible-2026-12-03.json")
      expect(createObjectURLMock).toHaveBeenCalledTimes(1)
      expect(clickSpy).toHaveBeenCalledTimes(1)
      expect(revokeObjectURLMock).toHaveBeenCalledWith("blob:accesslab-report")
      expect(document.querySelectorAll("a[download]")).toHaveLength(0)
    } finally {
      URL.createObjectURL = originalCreateObjectURL
      URL.revokeObjectURL = originalRevokeObjectURL
    }
  })

  it("tiklama hata firlatsa bile objectURL ve DOM baglantisini finally blogunda temizler", () => {
    const originalCreateObjectURL = URL.createObjectURL
    const originalRevokeObjectURL = URL.revokeObjectURL
    URL.createObjectURL = vi.fn(() => "blob:accesslab-error")
    const revokeObjectURLMock = vi.fn()
    URL.revokeObjectURL = revokeObjectURLMock

    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {
      throw new Error("İndirme engellendi")
    })

    try {
      expect(() => downloadScanReportJson(emptyScanFixture)).toThrow(
        "İndirme engellendi"
      )
      expect(revokeObjectURLMock).toHaveBeenCalledWith("blob:accesslab-error")
      expect(document.querySelectorAll("a[download]")).toHaveLength(0)
    } finally {
      URL.createObjectURL = originalCreateObjectURL
      URL.revokeObjectURL = originalRevokeObjectURL
    }
  })
})

describe("compareScanResults — tekrar tarama once/sonra karsilastirmasi", () => {
  it("cozulen kurallari ve negatif bulgu/oge farkini dogru hesaplar", () => {
    const comparison = compareScanResults(
      inaccessibleScanFixture,
      emptyScanFixture
    )

    expect(comparison.resolvedRuleIds).toEqual([
      "color-contrast",
      "image-alt",
      "label",
    ])
    expect(comparison.remainingRuleIds).toEqual([])
    expect(comparison.newRuleIds).toEqual([])
    expect(comparison.violationRuleDelta).toBe(-3)
    expect(comparison.affectedNodeDelta).toBe(-4)
    expect(comparison.improved).toBe(true)
  })

  it("yeni ihlal eklendiginde improved degerini false dondurur", () => {
    const comparison = compareScanResults(
      emptyScanFixture,
      inaccessibleScanFixture
    )

    expect(comparison.resolvedRuleIds).toEqual([])
    expect(comparison.newRuleIds).toEqual([
      "color-contrast",
      "image-alt",
      "label",
    ])
    expect(comparison.violationRuleDelta).toBe(3)
    expect(comparison.improved).toBe(false)
  })
})

describe("K3 onerisi sonrasi ornek HTML duzeltmesi ve tekrar tarama kaniti", () => {
  it("K3 buildExplanationMap onerileri uygulandiginda image-alt ve label bulgularinin gercek axe-core taramasinda kayboldugunu kanitlar", async () => {
    // 1. Once: sorunlu demo sayfasini gercek axe-core ile tara
    const before = await runRealAxeOnHtml(
      inaccessibleDemoHtml,
      "/demos/demo-inaccessible.html"
    )
    expect(before.violations.map((v) => v.ruleId)).toEqual(
      expect.arrayContaining(["image-alt", "label"])
    )

    // 2. K3 offline aciklama katmanindan ilgili kurallarin fixExample onerilerini al
    const explanations = buildExplanationMap(before.violations)
    expect(explanations["image-alt"]?.source).toBe("static")
    expect(explanations["image-alt"]?.fixExample).toContain("alt=")
    expect(explanations.label?.source).toBe("static")
    expect(explanations.label?.fixExample).toContain("<label for=")

    // 3. K3 onerilerine uygun HTML duzeltmelerini uygula (alt metni + programatik label)
    const fixedHtml = inaccessibleDemoHtml
      .replace(
        'width="140"',
        'alt="AccessLab logosu"\n        width="140"'
      )
      .replace(
        '<input type="email" name="email" />',
        '<label for="email">E-posta adresi</label>\n          <input type="email" id="email" name="email" />'
      )

    // 4. Sonra: duzeltilmis HTML uzerinde tekrar tarama (rescan) yap ve farki karsilastir
    const after = await runRealAxeOnHtml(
      fixedHtml,
      "/demos/demo-inaccessible.html"
    )
    const comparison = compareScanResults(before, after)

    expect(after.violations).toEqual([])
    expect(after.summary.violationRuleCount).toBe(0)
    expect(after.summary.affectedNodeCount).toBe(0)
    expect(comparison.resolvedRuleIds).toEqual(["image-alt", "label"])
    expect(comparison.remainingRuleIds).toEqual([])
    expect(comparison.newRuleIds).toEqual([])
    expect(comparison.improved).toBe(true)
  })
})

describe("ScanReport JSON Indir dugmesi entegrasyonu", () => {
  it("JSON Indir dugmesine tiklaninca aktif ScanResult ile export geri cagrisini calistirir ve yuklenirken devre disi kalir", () => {
    const onExportJson = vi.fn()
    const onRescan = vi.fn()

    const { rerender } = render(
      <ScanReport
        result={inaccessibleScanFixture}
        status="success"
        onRescan={onRescan}
        onExportJson={onExportJson}
      />
    )

    const exportButton = screen.getByRole("button", { name: "JSON İndir" })
    expect(exportButton).toBeEnabled()

    fireEvent.click(exportButton)
    expect(onExportJson).toHaveBeenCalledTimes(1)
    expect(onExportJson).toHaveBeenCalledWith(inaccessibleScanFixture)

    rerender(
      <ScanReport
        result={inaccessibleScanFixture}
        status="loading"
        onRescan={onRescan}
        onExportJson={onExportJson}
      />
    )
    expect(screen.getByRole("button", { name: "JSON İndir" })).toBeDisabled()
  })
})
