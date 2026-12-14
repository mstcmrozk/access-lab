// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import App from "@/App"
import {
  buildExportFilename,
  downloadScanResultJson,
  serializeScanResult,
} from "@/lib/export-json"
import { validateScanTarget } from "@/services/demo-targets"
import { scanDemoPage } from "@/services/scanner"
import type { ScanResult } from "@/types/scan"

const T07_INACCESSIBLE_RESULT: ScanResult = {
  targetUrl: "/demos/demo-inaccessible.html",
  targetTitle: "AccessLab Demo — Sorunlu Sayfa",
  scannedAt: "2026-12-07T10:30:00.000Z",
  violations: [
    {
      ruleId: "image-alt",
      impact: "critical",
      description: "Görsellerin alternatif metni olmalıdır.",
      help: "Images must have alternate text",
      helpUrl: "https://dequeuniversity.com/rules/axe/4.10/image-alt",
      wcagTags: ["wcag2a", "wcag111"],
      nodes: [
        {
          target: [".card > img"],
          html: '<img src="logo.png" width="140" height="40">',
          failureSummary: "Element does not have an alt attribute",
        },
      ],
      nodeCount: 1,
    },
    {
      ruleId: "color-contrast",
      impact: "serious",
      description: "Metin yeterli renk kontrastına sahip olmalıdır.",
      help: "Elements must meet minimum color contrast ratio thresholds",
      helpUrl: "https://dequeuniversity.com/rules/axe/4.10/color-contrast",
      wcagTags: ["wcag2aa", "wcag143"],
      nodes: [
        {
          target: [".low-contrast-note"],
          html: '<p class="low-contrast-note">Bültene kayıt olun</p>',
          failureSummary: "Element has insufficient color contrast",
        },
      ],
      nodeCount: 1,
    },
  ],
  summary: {
    violationRuleCount: 2,
    affectedNodeCount: 2,
    incompleteCount: 0,
    passedRuleCount: 21,
  },
  manualChecksRequired: [
    "Klavye kullanımı ve odak sırası (WCAG 2.1.1, 2.4.3, 2.1.2)",
  ],
}

const T07_ACCESSIBLE_RESULT: ScanResult = {
  targetUrl: "/demos/demo-accessible.html",
  targetTitle: "AccessLab Demo — Düzeltilmiş Sayfa",
  scannedAt: "2026-12-07T10:35:00.000Z",
  violations: [],
  summary: {
    violationRuleCount: 0,
    affectedNodeCount: 0,
    incompleteCount: 0,
    passedRuleCount: 24,
  },
  manualChecksRequired: [
    "Klavye kullanımı ve odak sırası (WCAG 2.1.1, 2.4.3, 2.1.2)",
  ],
}

beforeEach(() => {
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  })
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

function mockBlobUrlHelpers() {
  const createObjectURL = vi.fn(() => "blob:mock-url")
  const revokeObjectURL = vi.fn()
  if (typeof URL.createObjectURL !== "function") {
    Object.defineProperty(URL, "createObjectURL", {
      configurable: true,
      writable: true,
      value: createObjectURL,
    })
  } else {
    vi.spyOn(URL, "createObjectURL").mockImplementation(createObjectURL)
  }

  if (typeof URL.revokeObjectURL !== "function") {
    Object.defineProperty(URL, "revokeObjectURL", {
      configurable: true,
      writable: true,
      value: revokeObjectURL,
    })
  } else {
    vi.spyOn(URL, "revokeObjectURL").mockImplementation(revokeObjectURL)
  }

  return { createObjectURL, revokeObjectURL }
}

describe("T03 — Hedef doğrulama ve üçüncü parti URL taramasının kapalı tutulması", () => {
  it("yalnızca kontrollü same-origin ve GitHub Pages base-path altındaki demo yollarını kabul eder", () => {
    expect(validateScanTarget("/demos/demo-inaccessible.html")).toEqual({
      valid: true,
      normalizedUrl: "/demos/demo-inaccessible.html",
    })

    expect(
      validateScanTarget(
        "/access-lab/demos/demo-accessible.html",
        "https://mstcmrozk.github.io",
        "/access-lab/"
      )
    ).toEqual({
      valid: true,
      normalizedUrl: "/demos/demo-accessible.html",
    })

    expect(
      validateScanTarget(
        "https://mstcmrozk.github.io/access-lab/demos/demo-inaccessible.html",
        "https://mstcmrozk.github.io",
        "/access-lab/"
      )
    ).toEqual({
      valid: true,
      normalizedUrl: "/demos/demo-inaccessible.html",
    })
  })

  it("üçüncü parti URL'leri, protokol dışı yolları ve traversal girişimlerini reddeder", async () => {
    const blockedTargets = [
      "",
      "   ",
      "https://example.com",
      "https://example.com/demos/demo-inaccessible.html",
      "http://evil.local/access-lab/demos/demo-inaccessible.html",
      "//evil.com/demos/demo-inaccessible.html",
      "javascript:alert(1)",
      "data:text/html,<h1>test</h1>",
      "/demos/../index.html",
      "/bilinmeyen-sayfa.html",
    ]

    for (const target of blockedTargets) {
      expect(
        validateScanTarget(target, "https://mstcmrozk.github.io", "/access-lab/").valid
      ).toBe(false)
    }

    const fetchMock = vi.fn()
    vi.stubGlobal("fetch", fetchMock)

    await expect(scanDemoPage("https://example.com")).rejects.toThrow(
      /Üçüncü parti URL taraması kapalıdır/i
    )
    expect(fetchMock).not.toHaveBeenCalled()
    expect(document.querySelectorAll("iframe")).toHaveLength(0)
  })
})

describe("T07 — Uçtan uca kullanıcı akışı: tarama, filtre, detay, JSON export ve yeniden tarama", () => {
  it("JSON export yardımcısı geçerli ScanResult çıktısı ve dosya adı üretir", () => {
    const jsonText = serializeScanResult(T07_INACCESSIBLE_RESULT)
    const parsed = JSON.parse(jsonText) as {
      app: string
      schemaVersion: string
      exportedAt: string
      result: ScanResult
    }

    expect(parsed.app).toBe("AccessLab")
    expect(parsed.schemaVersion).toBe("1.0")
    expect(parsed.result.targetUrl).toBe("/demos/demo-inaccessible.html")
    expect(parsed.result.violations).toHaveLength(2)

    expect(buildExportFilename(T07_INACCESSIBLE_RESULT)).toBe(
      "accesslab-demo-inaccessible-2026-12-07.json"
    )

    const { createObjectURL, revokeObjectURL } = mockBlobUrlHelpers()

    const clickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, "click")
      .mockImplementation(() => {})

    const filename = downloadScanResultJson(T07_INACCESSIBLE_RESULT)
    expect(filename).toBe("accesslab-demo-inaccessible-2026-12-07.json")
    expect(createObjectURL).toHaveBeenCalledTimes(1)
    expect(clickSpy).toHaveBeenCalledTimes(1)
    expect(revokeObjectURL).toHaveBeenCalledWith("blob:mock-url")
  })

  it("tarama, önem filtresi, satır içi detay, JSON indirme ve yeniden tarama akışını uçtan uca tamamlar", async () => {
    const user = userEvent.setup()
    const executor = vi
      .fn()
      .mockResolvedValueOnce(T07_INACCESSIBLE_RESULT)
      .mockResolvedValueOnce(T07_ACCESSIBLE_RESULT)
      .mockResolvedValueOnce(T07_ACCESSIBLE_RESULT)

    const { createObjectURL, revokeObjectURL } = mockBlobUrlHelpers()
    const clickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, "click")
      .mockImplementation(() => {})

    render(<App scanExecutor={executor} />)

    // 1. Sorunlu demo sayfasını tara
    await user.click(screen.getByRole("button", { name: "Sorunlu Demo Sayfası" }))
    await screen.findByRole("button", { name: "image-alt bulgusunun detaylarını aç" })

    // 2. Kritik önem derecesine göre filtrele
    const filter = screen.getByRole("combobox", { name: "Önem derecesi" })
    await user.selectOptions(filter, "critical")
    expect(
      screen.getByRole("button", { name: "image-alt bulgusunun detaylarını aç" })
    ).toBeInTheDocument()
    expect(
      screen.queryByRole("button", { name: "color-contrast bulgusunun detaylarını aç" })
    ).toBeNull()

    // 3. Bulgu detayını aynı sayfada açıp kapat
    await user.click(
      screen.getByRole("button", { name: "image-alt bulgusunun detaylarını aç" })
    )
    expect(screen.queryByRole("dialog")).toBeNull()
    expect(screen.getByText("Statik açıklama")).toBeInTheDocument()
    const closeDetail = screen.getByRole("button", { name: "image-alt bulgusunun detaylarını kapat" })
    expect(closeDetail).toHaveAttribute("aria-expanded", "true")
    await user.click(closeDetail)
    expect(screen.queryByText("Statik açıklama")).toBeNull()

    // 4. Rapor bölümünden JSON olarak dışa aktar
    const report = screen.getByRole("region", { name: "Tarama Raporu" })
    await user.click(within(report).getByRole("button", { name: "JSON İndir" }))
    expect(createObjectURL).toHaveBeenCalledTimes(1)
    expect(clickSpy).toHaveBeenCalledTimes(1)
    expect(revokeObjectURL).toHaveBeenCalledWith("blob:mock-url")

    // 5. Düzeltilmiş demo sayfasına geç ve yeniden tara
    await user.click(screen.getByRole("button", { name: "Yeni analiz" }))
    await user.click(screen.getByRole("button", { name: "Düzeltilmiş Demo Sayfası" }))
    await screen.findByText(/Bu sonuçta otomatik bulgu bulunmuyor/i)
    expect(screen.getByRole("combobox")).toHaveValue("all")

    await user.click(within(screen.getByRole("region", { name: "Tarama Raporu" })).getByRole("button", { name: "Tekrar Tara" }))
    await waitFor(() => {
      expect(executor).toHaveBeenCalledTimes(3)
    })
    expect(executor).toHaveBeenNthCalledWith(3, "/demos/demo-accessible.html")
  })
})
