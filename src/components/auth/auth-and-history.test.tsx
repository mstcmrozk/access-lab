// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import App from "@/App"
import type { AuthApiClient } from "@/services/auth-api"
import type { AuthUser, SavedReportDetail, SavedReportSummary } from "@/types/auth"
import type { ScanResult } from "@/types/scan"

const MOCK_USER: AuthUser = {
  id: "user-1",
  email: "test@accesslab.dev",
  name: "Test Kullanıcısı",
  createdAt: "2026-12-28T10:00:00.000Z",
}

const MOCK_RESULT: ScanResult = {
  targetUrl: "/demos/demo-inaccessible.html",
  targetTitle: "AccessLab Demo — Sorunlu Sayfa",
  scannedAt: "2026-12-28T10:05:00.000Z",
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
          html: '<img src="demo.png">',
          failureSummary: "Element does not have an alt attribute",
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
  manualChecksRequired: ["Klavye kullanımı ve odak sırası"],
}

function createMockAuthClient() {
  const reports: SavedReportDetail[] = []
  const toSummary = (item: SavedReportDetail): SavedReportSummary => ({
    id: item.id,
    targetUrl: item.targetUrl,
    targetTitle: item.targetTitle,
    scannedAt: item.scannedAt,
    summary: item.summary,
    createdAt: item.createdAt,
  })

  const client: AuthApiClient = {
    register: vi.fn(async ({ email, name }) => ({
      token: "mock-token-1",
      user: { ...MOCK_USER, email, name: name ?? "" },
    })),
    login: vi.fn(async ({ email }) => ({
      token: "mock-token-1",
      user: { ...MOCK_USER, email },
    })),
    getMe: vi.fn(async () => MOCK_USER),
    listReports: vi.fn(async () => reports.map(toSummary)),
    saveReport: vi.fn(async (_token, result) => {
      const created: SavedReportDetail = {
        id: `report-${reports.length + 1}`,
        targetUrl: result.targetUrl,
        targetTitle: result.targetTitle,
        scannedAt: result.scannedAt,
        summary: result.summary,
        createdAt: "2026-12-28T10:06:00.000Z",
        result,
      }
      reports.unshift(created)
      return toSummary(created)
    }),
    getReport: vi.fn(async (_token, id) => {
      const found = reports.find((item) => item.id === id)
      if (!found) throw new Error("Rapor bulunamadı.")
      return found
    }),
    deleteReport: vi.fn(async (_token, id) => {
      const idx = reports.findIndex((item) => item.id === id)
      if (idx !== -1) reports.splice(idx, 1)
    }),
  }

  return client
}

beforeEach(() => {
  window.localStorage.clear()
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

describe("Giriş, geçmiş raporlar ve overlay sidebar akışı", () => {
  it("giriş yapılmadığında sidebar sadece Raporlama bölümünü gizler, overlay olarak açılıp kapanır", () => {
    const authClient = createMockAuthClient()
    render(<App scanExecutor={vi.fn()} authClient={authClient} />)

    const sidebarRoot = document.querySelector('[data-slot="sidebar"]') as HTMLElement
    expect(sidebarRoot).toHaveAttribute("data-state", "collapsed")

    fireEvent.click(screen.getByRole("button", { name: "Toggle Sidebar" }))
    expect(sidebarRoot).toHaveAttribute("data-state", "expanded")
    const sidebarLinks = within(sidebarRoot).getAllByRole("link")
    expect(sidebarLinks).toHaveLength(6)
    for (const visibleLabel of ["Ana Sayfa", "Yeni Analiz", "Bulgular", "Proje Hakkında", "Giriş Yap", "Kayıt Ol"]) {
      expect(within(sidebarRoot).getByRole("link", { name: visibleLabel })).toBeInTheDocument()
    }
    expect(within(sidebarRoot).getByRole("link", { name: "Giriş Yap" })).toHaveAttribute("href", "#login")
    expect(within(sidebarRoot).getByRole("link", { name: "Kayıt Ol" })).toHaveAttribute("href", "#register")
    expect(within(sidebarRoot).queryByText("Raporlama")).toBeNull()
    for (const hiddenLabel of ["Raporlar", "Geçmiş Raporlar"]) {
      expect(within(sidebarRoot).queryByRole("link", { name: hiddenLabel })).toBeNull()
    }

    // Backdrop click closes sidebar on desktop overlay mode
    const backdrop = document.querySelector('[data-slot="sidebar-backdrop"]')
    expect(backdrop).toBeInTheDocument()
    fireEvent.click(backdrop!)
    expect(sidebarRoot).toHaveAttribute("data-state", "collapsed")

    // Reopen and close with Escape
    fireEvent.click(screen.getByRole("button", { name: "Toggle Sidebar" }))
    expect(sidebarRoot).toHaveAttribute("data-state", "expanded")
    fireEvent.keyDown(window, { key: "Escape" })
    expect(sidebarRoot).toHaveAttribute("data-state", "collapsed")

    // Clicking Kayıt Ol opens AuthPanel directly on the register tab
    fireEvent.click(screen.getByRole("button", { name: "Toggle Sidebar" }))
    fireEvent.click(within(sidebarRoot).getByRole("link", { name: "Kayıt Ol" }))
    const accountSection = document.getElementById("account")!
    expect(within(accountSection).getByRole("tab", { name: "Kayıt Ol" })).toHaveAttribute("aria-selected", "true")
    expect(within(accountSection).getByRole("button", { name: "Hesap Oluştur" })).toBeInTheDocument()
  })

  it("giriş yapıp tam sidebar menüsünü gösterir, taramayı otomatik kaydeder, geçmişten raporu açar, siler ve çıkış yapar", async () => {
    const authClient = createMockAuthClient()
    const executor = vi.fn().mockResolvedValue(MOCK_RESULT)
    render(<App scanExecutor={executor} authClient={authClient} />)

    const sidebarRoot = document.querySelector('[data-slot="sidebar"]') as HTMLElement

    // Navigate to login via sidebar
    fireEvent.click(screen.getByRole("button", { name: "Toggle Sidebar" }))
    fireEvent.click(within(sidebarRoot).getByRole("link", { name: "Giriş Yap" }))

    const accountSection = document.getElementById("account")!
    fireEvent.change(within(accountSection).getByLabelText(/E-posta/i), { target: { value: "test@accesslab.dev" } })
    fireEvent.change(within(accountSection).getByLabelText(/^Şifre$/i), { target: { value: "password123" } })
    fireEvent.click(within(accountSection).getByRole("button", { name: "Giriş Yap" }))

    // Redirected to Report History empty state
    await screen.findByText("Henüz kayıtlı rapor yok")
    expect(authClient.login).toHaveBeenCalledWith({
      email: "test@accesslab.dev",
      password: "password123",
    })

    // Full sidebar navigation is visible after sign in
    fireEvent.click(screen.getByRole("button", { name: "Toggle Sidebar" }))
    expect(within(sidebarRoot).getByRole("link", { name: "Ana Sayfa" })).toBeInTheDocument()
    expect(within(sidebarRoot).getByRole("link", { name: "Raporlar" })).toBeInTheDocument()
    expect(within(sidebarRoot).getByRole("link", { name: "Geçmiş Raporlar" })).toBeInTheDocument()
    expect(within(sidebarRoot).getByRole("button", { name: "Çıkış Yap" })).toBeInTheDocument()
    fireEvent.keyDown(window, { key: "Escape" })

    // Start a scan and assert automatic save
    fireEvent.click(screen.getAllByRole("button", { name: "Yeni analiz" })[0])
    fireEvent.click(screen.getByRole("button", { name: "Analiz Et" }))

    await waitFor(() => {
      expect(authClient.saveReport).toHaveBeenCalledTimes(1)
    })
    await screen.findByText("Geçmişe kaydedildi")

    // Open history and reopen saved report without triggering a duplicate save
    fireEvent.click(screen.getByRole("button", { name: "Geçmiş Raporları Gör" }))
    await screen.findByText("AccessLab Demo — Sorunlu Sayfa")
    fireEvent.click(screen.getByRole("button", { name: "Raporu Aç" }))
    await screen.findByRole("heading", { name: "Tarama tamamlandı." })
    expect(authClient.saveReport).toHaveBeenCalledTimes(1)

    // Delete report from history
    fireEvent.click(screen.getByRole("button", { name: "Geçmiş Raporları Gör" }))
    fireEvent.click(await screen.findByRole("button", { name: /raporunu sil/i }))
    await screen.findByText("Henüz kayıtlı rapor yok")
    expect(authClient.deleteReport).toHaveBeenCalledTimes(1)

    // Logout from sidebar
    fireEvent.click(screen.getByRole("button", { name: "Toggle Sidebar" }))
    fireEvent.click(screen.getByRole("button", { name: "Çıkış Yap" }))
    await screen.findByText("Geçmiş raporlar için giriş yapın")
    expect(window.localStorage.getItem("accesslab:auth-token")).toBeNull()
  })

  it("misafir taramada kaydetmek için giriş yapın uyarısı ve JSON İndir görünür; giriş yapınca rapor otomatik kaydedilir", async () => {
    const authClient = createMockAuthClient()
    const executor = vi.fn().mockResolvedValue(MOCK_RESULT)
    render(<App scanExecutor={executor} authClient={authClient} />)

    fireEvent.click(screen.getByRole("button", { name: "Analiz Et" }))
    await screen.findByRole("heading", { name: "Tarama tamamlandı." })

    const saveBanner = screen.getByRole("region", { name: "Rapor kaydetme bilgisi" })
    expect(within(saveBanner).getByText("Bu raporu geçmişinize kaydetmek için giriş yapın.")).toBeInTheDocument()
    expect(within(saveBanner).getByRole("button", { name: "Giriş Yap" })).toBeInTheDocument()
    expect(within(saveBanner).getByRole("button", { name: "Kayıt Ol" })).toBeInTheDocument()
    expect(within(saveBanner).getByRole("button", { name: "JSON İndir" })).toBeEnabled()

    const reportRegion = screen.getByRole("region", { name: "Tarama Raporu" })
    expect(within(reportRegion).getByRole("button", { name: "JSON İndir" })).toBeEnabled()

    // Sign in from the guest save prompt and verify the guest scan auto-saves cleanly
    fireEvent.click(within(saveBanner).getByRole("button", { name: "Giriş Yap" }))
    const accountSection = document.getElementById("account")!
    fireEvent.change(within(accountSection).getByLabelText(/E-posta/i), { target: { value: "test@accesslab.dev" } })
    fireEvent.change(within(accountSection).getByLabelText(/^Şifre$/i), { target: { value: "password123" } })
    fireEvent.click(within(accountSection).getByRole("button", { name: "Giriş Yap" }))

    await waitFor(() => {
      expect(authClient.saveReport).toHaveBeenCalledTimes(1)
    })
    expect(authClient.saveReport).toHaveBeenCalledWith("mock-token-1", MOCK_RESULT)
    await screen.findByText("AccessLab Demo — Sorunlu Sayfa")
  })
})
