// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import App from "@/App"
import type { ScanResult } from "@/types/scan"

const MOCK_VIOLATION_RESULT: ScanResult = {
  targetUrl: "/demos/demo-inaccessible.html",
  targetTitle: "AccessLab Demo — Sorunlu Sayfa",
  scannedAt: "2026-12-03T10:00:00.000Z",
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
          target: ["main > img"],
          html: '<img src="x" onerror="window.__xss=true">',
          failureSummary: "Fix any of the following: Element does not have an alt attribute",
        },
      ],
      nodeCount: 1,
    },
  ],
  summary: {
    violationRuleCount: 1,
    affectedNodeCount: 1,
    incompleteCount: 0,
    passedRuleCount: 12,
  },
  manualChecksRequired: ["Klavye kullanımı ve odak sırası (WCAG 2.1.1, 2.4.3)"],
}

const MOCK_CLEAN_RESULT: ScanResult = {
  targetUrl: "/demos/demo-accessible.html",
  targetTitle: "AccessLab Demo — Düzeltilmiş Sayfa",
  scannedAt: "2026-12-03T10:05:00.000Z",
  violations: [],
  summary: {
    violationRuleCount: 0,
    affectedNodeCount: 0,
    incompleteCount: 0,
    passedRuleCount: 15,
  },
  manualChecksRequired: ["Klavye kullanımı ve odak sırası (WCAG 2.1.1, 2.4.3)"],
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
})

describe("App tarama entegrasyonu", () => {
  it("baslangicta idle durumunu gosterir ve yukleniyor -> tamamlandi gecisini yapar", async () => {
    let resolveScan!: (value: ScanResult) => void
    const executor = vi.fn(
      () =>
        new Promise<ScanResult>((resolve) => {
          resolveScan = resolve
        })
    )

    render(<App scanExecutor={executor} />)

    expect(
      screen.getByText(/Başlamak için yukarıdan bir demo sayfası seçip/i)
    ).toBeInTheDocument()

    fireEvent.click(screen.getByRole("button", { name: /Analiz Et/i }))

    expect(screen.getByRole("button", { name: /Taranıyor.../i })).toBeDisabled()
    expect(screen.getByLabelText("Analiz özeti yükleniyor")).toBeInTheDocument()

    resolveScan(MOCK_VIOLATION_RESULT)

    await waitFor(() => {
      expect(screen.getByText("image-alt")).toBeInTheDocument()
    })

    expect(screen.getByText(MOCK_VIOLATION_RESULT.violations[0].description)).toBeInTheDocument()
    expect(within(screen.getByRole("table")).getByText("Kritik")).toBeInTheDocument()
    expect(screen.getByText(/Manuel Kontrol Gerektiren WCAG 2.2 Alanları/i)).toBeInTheDocument()

    // Detay acildiginda ham HTML metin olarak gosterilir, calistirilmaz
    fireEvent.click(screen.getByRole("button", { name: "image-alt bulgusunun detaylarını aç" }))
    const dialog = await screen.findByRole("dialog")
    expect(within(dialog).getByText("Images must have alternate text")).toBeInTheDocument()
    expect(within(dialog).getByText("Statik açıklama")).toBeInTheDocument()
    expect(
      within(dialog).getByText('<img src="x" onerror="window.__xss=true">')
    ).toBeInTheDocument()
    expect((window as unknown as { __xss?: boolean }).__xss).toBeUndefined()
  })

  it("hata durumunda uyari karti gosterir ve tekrar denemeye izin verir", async () => {
    const executor = vi
      .fn()
      .mockRejectedValueOnce(new Error("Üçüncü parti URL taraması kapalıdır."))
      .mockResolvedValueOnce(MOCK_CLEAN_RESULT)

    render(<App scanExecutor={executor} />)

    const input = screen.getByLabelText("Analiz edilecek demo sayfası adresi")
    fireEvent.change(input, { target: { value: "https://example.com" } })
    fireEvent.click(screen.getByRole("button", { name: /Analiz Et/i }))

    await waitFor(() => {
      expect(screen.getByRole("alert")).toBeInTheDocument()
    })

    expect(screen.getByText("Üçüncü parti URL taraması kapalıdır.")).toBeInTheDocument()

    fireEvent.click(screen.getByRole("button", { name: /Tekrar Dene/i }))

    await waitFor(() => {
      expect(
        screen.getByText(/Bu sonuçta otomatik bulgu bulunmuyor/i)
      ).toBeInTheDocument()
    })
  })
  it("demo seçimini gerçek sonuç ekranındaki filtrelere bağlar, yeni taramada filtreyi sıfırlar", async () => {
    const executor = vi.fn()
      .mockResolvedValueOnce(MOCK_VIOLATION_RESULT)
      .mockResolvedValueOnce(MOCK_CLEAN_RESULT)

    render(<App scanExecutor={executor} />)
    fireEvent.click(screen.getByRole("button", { name: "Sorunlu Demo Sayfası" }))
    await screen.findByRole("button", { name: "image-alt bulgusunun detaylarını aç" })
    expect(executor).toHaveBeenNthCalledWith(1, MOCK_VIOLATION_RESULT.targetUrl)
    fireEvent.change(screen.getByRole("combobox", { name: "Önem derecesi" }), { target: { value: "serious" } })
    expect(screen.getByText("Seçilen önem derecesinde bulgu bulunamadı.")).toBeInTheDocument()

    fireEvent.click(screen.getByRole("button", { name: "Düzeltilmiş Demo Sayfası" }))
    await screen.findByText(/Bu sonuçta otomatik bulgu bulunmuyor/)
    expect(executor).toHaveBeenNthCalledWith(2, MOCK_CLEAN_RESULT.targetUrl)
    expect(screen.getByRole("combobox")).toHaveValue("all")
    expect(screen.queryByRole("button", { name: /bulgusunun detaylarını aç/ })).toBeNull()
    expect(screen.getByText(/Otomatik bulgu olmaması, WCAG uyumluluğu garantisi değildir/)).toBeInTheDocument()
  })

})
