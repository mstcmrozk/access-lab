// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import App from "@/App"
import { createServerExplanationAdapter } from "@/services/ai-adapter"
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
  window.localStorage.clear()
  document.documentElement.classList.remove("light", "dark")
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
  vi.unstubAllEnvs()
  cleanup()
})

describe("App tarama entegrasyonu", () => {
  it("dark/light, TR/EN and ambient motion controls preserve semantic state", async () => {
    render(<App scanExecutor={vi.fn()} />)
    expect(document.querySelectorAll("canvas.accesslab-elastic-grid")).toHaveLength(1)
    expect(document.querySelectorAll(".accesslab-grid-wave, .accesslab-grid-tracer")).toHaveLength(0)
    expect(document.documentElement.lang).toBe("tr")
    expect(document.documentElement.classList.contains("dark")).toBe(true)
    expect(screen.getByRole("button", { name: "Arka plan hareketini durdur" })).toHaveAttribute("aria-pressed", "false")

    fireEvent.click(screen.getByRole("button", { name: "Açık tema" }))
    expect(document.documentElement.classList.contains("light")).toBe(true)
    expect(window.localStorage.getItem("accesslab:theme")).toBe("light")
    expect(screen.getByRole("button", { name: "Koyu tema" })).toBeInTheDocument()

    fireEvent.click(screen.getByRole("button", { name: "Arka plan hareketini durdur" }))
    expect(document.documentElement.dataset.ambientMotion).toBe("off")
    expect(window.localStorage.getItem("accesslab:motion")).toBe("off")
    expect(screen.getByRole("button", { name: "Arka plan hareketini başlat" })).toHaveAttribute("aria-pressed", "true")

    fireEvent.click(screen.getByRole("button", { name: "Dil: Türkçe" }))
    expect(document.documentElement.lang).toBe("en")
    expect(window.localStorage.getItem("accesslab:locale")).toBe("en")
    expect(screen.getByRole("link", { name: "Home" })).toBeInTheDocument()
    expect(screen.getByRole("link", { name: "Sign In" })).toBeInTheDocument()
    expect(screen.getByRole("link", { name: "Register" })).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Run scan" })).toBeInTheDocument()
    expect(screen.getByText("Complex checks,")).toBeInTheDocument()

    fireEvent.click(screen.getByRole("button", { name: "Language: English" }))
    expect(document.documentElement.lang).toBe("tr")
    expect(screen.getByRole("link", { name: "Ana Sayfa" })).toBeInTheDocument()
    expect(screen.getByRole("link", { name: "Giriş Yap" })).toBeInTheDocument()
    expect(screen.getByRole("link", { name: "Kayıt Ol" })).toBeInTheDocument()
  })

  it("baslangicta idle durumunu gosterir ve yukleniyor -> tamamlandi gecisini yapar", async () => {
    let resolveScan!: (value: ScanResult) => void
    const executor = vi.fn(
      () =>
        new Promise<ScanResult>((resolve) => {
          resolveScan = resolve
        })
    )

    render(<App scanExecutor={executor} />)

    expect(screen.getByRole("heading", { name: /Karmaşık kontroller/ })).toBeInTheDocument()
    expect(screen.getByRole("button", { name: /Önceliklendir/ })).toHaveAttribute("aria-pressed", "false")
    fireEvent.click(screen.getByRole("button", { name: /Önceliklendir/ }))
    expect(screen.getByRole("button", { name: /Önceliklendir/ })).toHaveAttribute("aria-pressed", "true")
    expect(screen.getByText("Önemli sorunları önce gör.")).toBeInTheDocument()
    expect(screen.getByText("Azra Meryem Akgün")).toBeInTheDocument()
    expect(screen.getByText("Atakan Albayrak")).toBeInTheDocument()
    expect(screen.getByText("İsra Nur Dörma")).toBeInTheDocument()
    expect(screen.getByText("Mustafa Cumhur Özkaya")).toBeInTheDocument()
    expect(screen.getByText("Proje ekibi")).toBeInTheDocument()
    const presentationLink = screen.getByRole("link", { name: "Proje Sunumu" })
    expect(presentationLink).toHaveAttribute(
      "href",
      "https://docs.google.com/gview?url=https%3A%2F%2Fmstcmrozk.github.io%2Faccess-lab%2Fsunum%2Faccesslab-sunum.pptx"
    )
    expect(presentationLink).toHaveAttribute("target", "_blank")
    expect(presentationLink).toHaveAttribute("rel", "noopener noreferrer")
    expect(presentationLink).not.toHaveAttribute("download")
    expect(screen.getAllByRole("main")).toHaveLength(1)
    expect(screen.queryByRole("link", { name: "Ana içeriğe geç" })).not.toBeInTheDocument()
    expect(screen.getByRole("main")).toHaveAttribute("id", "main-content")
    expect(screen.getByRole("main")).toHaveAttribute("tabindex", "-1")

    expect(
      screen.getByText(/Başlamak için yukarıdan bir demo sayfası seçip/i)
    ).toBeInTheDocument()

    fireEvent.click(screen.getByRole("button", { name: /Analiz Et/i }))

    expect(screen.getByRole("button", { name: /Taranıyor.../i })).toBeDisabled()
    expect(screen.getByLabelText("Analiz özeti yükleniyor")).toBeInTheDocument()
    expect(screen.getByRole("dialog", { name: "Tarama çalışma alanı" })).toHaveAttribute("aria-modal", "true")
    expect(screen.getByRole("group", { name: "Tarama durum ekranı" })).toBeInTheDocument()
    expect(document.querySelector(".accesslab-scan-workspace")).toBeInTheDocument()
    expect(screen.getByText("Tarama isteği başlatıldı.")).toBeInTheDocument()
    expect(screen.getByText(/Hedef işleniyor; tarama sonucunu bekliyoruz/)).toBeInTheDocument()
    expect(screen.getByText(/aşamalarını ayrı ayrı bildirmiyor/)).toBeInTheDocument()
    expect(screen.queryByText("Tarama tamamlandı")).toBeNull()
    expect(document.getElementById("findings")).toBeInTheDocument()
    expect(screen.getByRole("status", { name: "" })).toHaveTextContent("Tarama devam ediyor. Bulgular yükleniyor.")

    resolveScan(MOCK_VIOLATION_RESULT)

    await waitFor(() => {
      expect(screen.getByRole("button", { name: "image-alt bulgusunun detaylarını aç" })).toBeInTheDocument()
    })

    expect(screen.getByRole("heading", { name: "Tarama tamamlandı." })).toBeInTheDocument()
    expect(screen.getByRole("link", { name: "Ana Sayfa" })).toHaveAttribute("href", "#overview")
    expect(screen.queryByRole("link", { name: "Raporlar" })).toBeNull()
    expect(screen.queryByRole("link", { name: "Geçmiş Raporlar" })).toBeNull()
    const saveBanner = screen.getByRole("region", { name: "Rapor kaydetme bilgisi" })
    expect(within(saveBanner).getByText("Bu raporu geçmişinize kaydetmek için giriş yapın.")).toBeInTheDocument()
    expect(within(saveBanner).getByRole("button", { name: "JSON İndir" })).toBeEnabled()

    expect(screen.queryByRole("heading", { name: "Yeni Analiz" })).toBeNull()
    expect(screen.getByRole("heading", { name: "Bulguların önem dağılımı" })).toBeInTheDocument()
    expect(screen.getByRole("img", { name: "Halka grafik: toplam 1 ihlal kuralı" })).toBeInTheDocument()
    expect(screen.getByRole("heading", { name: "Öncelikli bulgular" })).toBeInTheDocument()
    expect(screen.getByText("ÖNCELİK 1")).toBeInTheDocument()
    expect(screen.getByText("1 etkilenen öğe · image-alt")).toBeInTheDocument()
    expect(screen.getByLabelText("Kritik: 1 bulgu türü")).toHaveTextContent("1")
    expect(screen.getByLabelText("Ciddi: 0 bulgu türü")).toHaveTextContent("0")
    expect(screen.getByText(/bir WCAG uyumluluk puanı değildir/)).toBeInTheDocument()

    expect(screen.getAllByText(MOCK_VIOLATION_RESULT.violations[0].description).length).toBeGreaterThan(0)
    expect(screen.getAllByText("Kritik").length).toBeGreaterThan(0)
    expect(screen.getByText(/Manuel Kontrol Gerektiren WCAG 2.2 Alanları/i)).toBeInTheDocument()

    // Detay acildiginda ham HTML metin olarak gosterilir, calistirilmaz
    fireEvent.click(screen.getByRole("button", { name: "image-alt bulgusunun detaylarını aç" }))
    expect(screen.queryByRole("dialog")).toBeNull()
    expect(screen.getByText("Statik açıklama")).toBeInTheDocument()
    expect(screen.getAllByText('<img src="x" onerror="window.__xss=true">').some((node) => node.tagName === "CODE")).toBe(true)
    expect((window as unknown as { __xss?: boolean }).__xss).toBeUndefined()

    // Yeni analiz dugmesi ana sayfaya doner
    fireEvent.click(screen.getByRole("button", { name: "Yeni analiz" }))
    expect(screen.getByRole("heading", { name: /Erişilebilirliği ölç/ })).toBeInTheDocument()
    expect(screen.getByRole("textbox", { name: "Analiz edilecek web sitesi adresi" })).toBeInTheDocument()
    expect(screen.getByRole("main").querySelector(".accesslab-home-page")).toBeInTheDocument()
  })

  it("hata durumunda uyari karti gosterir ve tekrar denemeye izin verir", async () => {
    const executor = vi
      .fn()
      .mockRejectedValueOnce(new Error("Üçüncü parti URL taraması kapalıdır."))
      .mockResolvedValueOnce(MOCK_CLEAN_RESULT)

    render(<App scanExecutor={executor} />)

    const input = screen.getByLabelText("Analiz edilecek web sitesi adresi")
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

    fireEvent.click(screen.getByRole("button", { name: "Yeni analiz" }))
    fireEvent.click(screen.getByRole("button", { name: "Düzeltilmiş Demo Sayfası" }))
    await screen.findByText(/Bu sonuçta otomatik bulgu bulunmuyor/)
    expect(executor).toHaveBeenNthCalledWith(2, MOCK_CLEAN_RESULT.targetUrl)
    expect(screen.getByRole("combobox")).toHaveValue("all")
    expect(screen.queryByRole("button", { name: /bulgusunun detaylarını aç/ })).toBeNull()
    expect(screen.getByText(/Otomatik bulgu olmaması[,]? WCAG uyumluluğu garantisi değildir/)).toBeInTheDocument()
  })

  it("rapordaki hedefi yeniden tarar, yüklenme ve hatada önceki raporu korur", async () => {
    let resolveScan!: (result: ScanResult) => void
    const updatedResult = {
      ...MOCK_CLEAN_RESULT,
      targetUrl: MOCK_VIOLATION_RESULT.targetUrl,
      targetTitle: MOCK_VIOLATION_RESULT.targetTitle,
    }
    const executor = vi.fn()
      .mockResolvedValueOnce(MOCK_VIOLATION_RESULT)
      .mockImplementationOnce(() => new Promise<ScanResult>(resolve => { resolveScan = resolve }))
      .mockRejectedValueOnce(new Error("Demo sayfası yüklenemedi."))

    render(<App scanExecutor={executor} />)
    expect(screen.queryByRole("link", { name: "Raporlar" })).toBeNull()
    fireEvent.click(screen.getByRole("button", { name: "Analiz Et" }))
    await screen.findByRole("button", { name: "Tekrar Tara" })
    const report = screen.getByRole("region", { name: "Tarama Raporu" })
    expect(screen.queryByRole("textbox", { name: "Analiz edilecek web sitesi adresi" })).toBeNull()
    fireEvent.click(within(report).getByRole("button", { name: "Tekrar Tara" }))

    expect(executor).toHaveBeenNthCalledWith(2, MOCK_VIOLATION_RESULT.targetUrl)
    expect(screen.getByText(/Tarama tamamlandı/)).toBeInTheDocument()
    expect(within(report).getByRole("button", { name: "Tarama sürüyor" })).toBeDisabled()
    expect(within(report).getByText(MOCK_VIOLATION_RESULT.targetTitle)).toBeInTheDocument()
    expect(report.querySelector("time")).toHaveAttribute("datetime", MOCK_VIOLATION_RESULT.scannedAt)
    expect(within(report).getByRole("status")).toHaveTextContent("son başarılı taramanın sonuçlarını")

    await act(async () => resolveScan(updatedResult))
    expect(within(report).getByRole("button", { name: "Tekrar Tara" })).toBeEnabled()
    expect(report.querySelector("time")).toHaveAttribute("datetime", updatedResult.scannedAt)
    expect(report.querySelectorAll("details")).toHaveLength(0)
    expect(within(report).queryByRole("status")).toBeNull()

    fireEvent.click(within(report).getByRole("button", { name: "Tekrar Tara" }))
    await screen.findByRole("alert")
    expect(within(report).getByRole("status")).toHaveTextContent("önceki başarılı rapor korunuyor")
    expect(report.querySelector("time")).toHaveAttribute("datetime", updatedResult.scannedAt)
    expect(within(report).getByRole("button", { name: "Tekrar Tara" })).toBeEnabled()
  })

  it("hata tekrarını formda sonradan yazılan adres yerine başarısız hedefe gönderir", async () => {
    const executor = vi.fn()
      .mockRejectedValueOnce(new Error("Demo yüklenemedi."))
      .mockResolvedValueOnce(MOCK_VIOLATION_RESULT)
    render(<App scanExecutor={executor} />)
    fireEvent.click(screen.getByRole("button", { name: "Analiz Et" }))
    await screen.findByRole("alert")
    fireEvent.change(screen.getByRole("textbox"), { target: { value: MOCK_CLEAN_RESULT.targetUrl } })
    fireEvent.click(screen.getByRole("button", { name: "Tekrar Dene" }))
    await screen.findByRole("button", { name: "Tekrar Tara" })
    expect(executor).toHaveBeenNthCalledWith(2, MOCK_VIOLATION_RESULT.targetUrl)
    expect(screen.getByRole("heading", { name: "Tarama tamamlandı." })).toBeInTheDocument()
  })

  it("opsiyonel AI adaptoru gecerli yanit verdiginde AI aciklamasini, hata verdiginde statik fallback'i gosterir", async () => {
    const executor = vi.fn().mockResolvedValue(MOCK_VIOLATION_RESULT)
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(
        JSON.stringify({
          ruleId: "image-alt",
          summary: "Sunucudan gelen AI açıklaması.",
          detail: "Ekran okuyucular için görsele alt özniteliği ekleyin.",
          wcagRef: "WCAG 2.2 — 1.1.1 Non-text Content (A)",
          fixExample: '<img src="logo.png" alt="Logo">',
          source: "ai",
        }),
        { status: 200 }
      )
    )
    const remoteAdapter = createServerExplanationAdapter({
      endpoint: "/api/explain",
      fetchImpl: fetchMock,
    })

    render(<App scanExecutor={executor} explanationAdapter={remoteAdapter} />)
    fireEvent.click(screen.getByRole("button", { name: "Analiz Et" }))

    const detailButton = await screen.findByRole("button", {
      name: "image-alt bulgusunun detaylarını aç",
    })
    fireEvent.click(detailButton)

    expect(screen.queryByRole("dialog")).toBeNull()
    await waitFor(() => {
      expect(screen.getByText("AI açıklaması")).toBeInTheDocument()
    })
    expect(screen.getByText("Sunucudan gelen AI açıklaması.")).toBeInTheDocument()
  })

  it("VITE_SCAN_API_URL tanimli oldugunda canli tarama rozetini ve aciklamasini gosterir", () => {
    vi.stubEnv("VITE_SCAN_API_URL", "https://access-lab-api.onrender.com/api/scan")
    render(<App scanExecutor={vi.fn()} />)

    expect(screen.getByText("Canlı tarama")).toBeInTheDocument()
    expect(
      screen.getByText(/Herkese açık bir web sitesini tarayın/i)
    ).toBeInTheDocument()
  })

})
