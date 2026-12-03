// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { ScanReport } from "./scan-report"
import { demoScan } from "@/data/demo-scan"

afterEach(cleanup)

describe("Tarama raporu", () => {
  it("henüz başarılı tarama yokken boş durumu gösterir", () => {
    render(<ScanReport result={null} status="idle" onRescan={vi.fn()} />)
    expect(screen.getByText(/Henüz rapor yok/)).toBeTruthy()
    expect(screen.queryByRole("button", { name: "Tekrar Tara" })).toBeNull()
    expect(screen.queryByLabelText("Rapor özeti")).toBeNull()
  })

  it("tam sonucun özetini, önem dağılımını ve bulgu ayrıntılarını gösterir", () => {
    const onRescan = vi.fn()
    render(<ScanReport result={demoScan} status="success" onRescan={onRescan} />)
    const report = screen.getByRole("region", { name: "Tarama Raporu" })
    expect(within(report).getByText(demoScan.targetUrl)).toBeTruthy()
    expect(report.querySelector("time")?.dateTime).toBe(demoScan.scannedAt)
    expect(within(report).getByText("Bulgu türü").parentElement?.querySelector("dd")?.textContent).toBe("3")
    expect(within(report).getByText("Etkilenen öğe").parentElement?.querySelector("dd")?.textContent).toBe("4")
    expect(within(report).getByText("Kritik").parentElement?.querySelector("dd")?.textContent).toBe("2")
    expect(within(report).getByText("Bilinmeyen").parentElement?.querySelector("dd")?.textContent).toBe("0")
    expect(report.querySelectorAll("details")).toHaveLength(3)
    expect(within(report).getByText(demoScan.violations[1].nodes[0].html).tagName).toBe("CODE")
    expect(report.querySelector("input, script, img")).toBeNull()
    fireEvent.click(within(report).getByRole("button", { name: "Tekrar Tara" }))
    expect(onRescan).toHaveBeenCalledOnce()
  })

  it("yeni tarama sürerken raporu eski sonuç olarak etiketler ve yeniden başlatmayı engeller", () => {
    const onRescan = vi.fn()
    render(<ScanReport result={demoScan} status="loading" onRescan={onRescan} />)
    expect(screen.getByRole("status").textContent).toContain("son başarılı taramanın sonuçlarını")
    const button = screen.getByRole("button", { name: "Tarama sürüyor" }) as HTMLButtonElement
    expect(button.disabled).toBe(true)
    fireEvent.click(button)
    expect(onRescan).not.toHaveBeenCalled()
    expect(screen.getByText(demoScan.targetTitle)).toBeTruthy()
  })

  it("hata durumunda son başarılı raporu koruduğunu açıklar", () => {
    render(<ScanReport result={demoScan} status="error" onRescan={vi.fn()} />)
    expect(screen.getByRole("status").textContent).toContain("önceki başarılı rapor korunuyor")
    expect(screen.getByText(demoScan.targetTitle)).toBeTruthy()
    expect((screen.getByRole("button", { name: "Tekrar Tara" }) as HTMLButtonElement).disabled).toBe(false)
  })

  it("bulgusuz raporda manuel kontrol gerekliliğini korur", () => {
    const result = { ...demoScan, violations: [], summary: { ...demoScan.summary, violationRuleCount: 0, affectedNodeCount: 0 } }
    render(<ScanReport result={result} status="success" onRescan={vi.fn()} />)
    expect(screen.getByText(/Bu sonuç tam WCAG uyumluluğu anlamına gelmez/)).toBeTruthy()
    expect(screen.getByText(demoScan.manualChecksRequired[0])).toBeTruthy()
    expect(document.querySelectorAll("details")).toHaveLength(0)
  })
})
