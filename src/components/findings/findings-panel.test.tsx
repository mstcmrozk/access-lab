import "@testing-library/jest-dom/vitest"
// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { FindingsPanel } from "./findings-panel"
import { demoScan } from "@/data/demo-scan"
import { staticExplanations } from "@/data/static-explanations"
import type { ImpactLevel, ScanResult } from "@/types/scan"

afterEach(cleanup)

describe("Bulgu ekranı", () => {
  it("önem derecesine göre filtreler ve tümüne dönünce bütün bulguları gösterir", async () => {
    const user = userEvent.setup()
    render(<FindingsPanel scan={demoScan} />)
    const select = screen.getByRole("combobox", { name: "Önem derecesi" })
    expect(screen.getAllByRole("button", { name: /bulgusunun detaylarını aç/ })).toHaveLength(3)
    await user.selectOptions(select, "serious")
    expect(screen.getByRole("button", { name: "color-contrast bulgusunun detaylarını aç" })).toBeTruthy()
    expect(screen.queryByRole("button", { name: "label bulgusunun detaylarını aç" })).toBeNull()
    expect(screen.getByRole("status").textContent).toContain("3 bulgu türünden 1 gösteriliyor")
    await user.selectOptions(select, "all")
    expect(screen.getAllByRole("button", { name: /bulgusunun detaylarını aç/ })).toHaveLength(3)
  })

  it.each<ImpactLevel>(["critical", "serious", "moderate", "minor", "unknown"])("%s seviyesini destekler", async (impact) => {
    const user = userEvent.setup()
    const scan: ScanResult = {
      ...demoScan,
      violations: [{ ...demoScan.violations[0], impact }],
    }
    render(<FindingsPanel scan={scan} />)
    await user.selectOptions(screen.getByRole("combobox"), impact)
    expect(screen.getAllByRole("button", { name: /bulgusunun detaylarını aç/ })).toHaveLength(1)
  })

  it("eşleşmeyen filtrede boş durum gösterir", async () => {
    const user = userEvent.setup()
    render(<FindingsPanel scan={demoScan} />)
    await user.selectOptions(screen.getByRole("combobox"), "minor")
    expect(screen.getByText("Seçilen önem derecesinde bulgu bulunamadı.")).toBeTruthy()
    expect(screen.queryByRole("button", { name: /bulgusunun detaylarını aç/ })).toBeNull()
  })

  it("bulgu seçimini yan yana inceleme alanında gösterir ve kapatır", async () => {
    const user = userEvent.setup()
    render(<FindingsPanel scan={demoScan} explanations={staticExplanations} />)
    const trigger = screen.getByRole("button", { name: "label bulgusunun detaylarını aç" })
    await user.click(trigger)
    const close = screen.getByRole("button", { name: "label bulgusunun detaylarını kapat" })
    expect(close).toHaveAttribute("aria-expanded", "true")
    expect(screen.getByRole("region", { name: "label bulgu incelemesi" })).toBeInTheDocument()
    expect(screen.queryByRole("dialog")).toBeNull()
    expect(screen.getByText("Statik açıklama")).toBeTruthy()
    expect(screen.getByText('input[name="email"]', { exact: false })).toBeTruthy()
    expect(screen.getByText(demoScan.violations[1].nodes[0].html)).toBeTruthy()
    expect(screen.getByRole("link", { name: /Kuralın kaynak belgesi/ }).getAttribute("href")).toBe(demoScan.violations[1].helpUrl)
    await user.click(close)
    expect(screen.queryByText("Statik açıklama")).toBeNull()
    expect(screen.getByRole("button", { name: "label bulgusunun detaylarını aç" })).toHaveFocus()

    await user.click(screen.getByRole("button", { name: "color-contrast bulgusunun detaylarını aç" }))
    expect(screen.getAllByRole("article")).toHaveLength(2)
    await user.selectOptions(screen.getByRole("combobox", { name: "Önem derecesi" }), "minor")
    expect(screen.queryByRole("article")).toBeNull()
  })

  it("HTML verisini çalıştırmadan metin olarak gösterir ve açıklama yoksa bilgi verir", async () => {
    const user = userEvent.setup()
    const html = '<img src="invalid" onerror="alert(1)"><script>alert(1)</script>'
    const scan: ScanResult = {
      ...demoScan,
      violations: [{
        ...demoScan.violations[0],
        helpUrl: "javascript:alert(1)",
        nodes: [{ target: ["img"], html, failureSummary: "Eksik alternatif metin" }],
      }],
    }
    render(<FindingsPanel scan={scan} />)
    await user.click(screen.getByRole("button", { name: /bulgusunun detaylarını aç/ }))
    expect(screen.queryByRole("dialog")).toBeNull()
    expect(screen.getByText(html).tagName).toBe("CODE")
    expect(document.querySelector("script, img")).toBeNull()
    expect(screen.queryByRole("link", { name: /Kuralın kaynak belgesi/ })).toBeNull()
    expect(screen.getByText(/Bu kural için henüz açıklama bulunmuyor/)).toBeTruthy()
  })

  it("detaya geçince başlığa, Bulgulara dön ile seçilen bulguya odaklanır", async () => {
    const user = userEvent.setup()
    render(<FindingsPanel scan={demoScan} />)
    await user.click(screen.getByRole("button", { name: "label bulgusunun detaylarını aç" }))
    expect(screen.getByRole("heading", { name: demoScan.violations.find(v => v.ruleId === "label")!.description })).toHaveFocus()
    await user.click(screen.getByRole("button", { name: "Bulgulara dön" }))
    expect(screen.getByRole("button", { name: "label bulgusunun detaylarını aç" })).toHaveFocus()
  })

  it("bulgusuz sonuçta manuel kontrollerin gerektiğini belirtir", () => {
    render(<FindingsPanel scan={{ ...demoScan, violations: [] }} />)
    expect(screen.getByText(/Bu sonuçta otomatik bulgu bulunmuyor/)).toBeTruthy()
    expect(screen.queryByRole("button", { name: /bulgusunun detaylarını aç/ })).toBeNull()
  })
})
