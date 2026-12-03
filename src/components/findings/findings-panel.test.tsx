// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest"
import { cleanup, render, screen, waitFor, within } from "@testing-library/react"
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

  it("seçilen bulgunun detayını ve statik açıklamasını açar, Escape ile kapatıp odağı geri verir", async () => {
    const user = userEvent.setup()
    render(<FindingsPanel scan={demoScan} explanations={staticExplanations} />)
    const trigger = screen.getByRole("button", { name: "label bulgusunun detaylarını aç" })
    await user.click(trigger)
    const dialog = await screen.findByRole("dialog", { name: "Form alanında erişilebilir etiket yok" })
    expect(within(dialog).getByText("Statik açıklama")).toBeTruthy()
    expect(within(dialog).getByText('input[name="email"]', { exact: false })).toBeTruthy()
    expect(within(dialog).getByText(demoScan.violations[1].nodes[0].html)).toBeTruthy()
    expect(within(dialog).getByRole("link").getAttribute("href")).toBe(demoScan.violations[1].helpUrl)
    await user.keyboard("{Escape}")
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull())
    await waitFor(() => expect(document.activeElement).toBe(trigger))
    await user.click(screen.getByRole("button", { name: "color-contrast bulgusunun detaylarını aç" }))
    const nextDialog = await screen.findByRole("dialog", { name: "Yetersiz renk kontrastı" })
    expect(within(nextDialog).getAllByRole("article")).toHaveLength(2)
    await user.click(within(nextDialog).getByRole("button", { name: "Kapat" }))
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull())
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
    const dialog = await screen.findByRole("dialog")
    expect(within(dialog).getByText(html).tagName).toBe("CODE")
    expect(dialog.querySelector("img, script")).toBeNull()
    expect(within(dialog).queryByRole("link")).toBeNull()
    expect(within(dialog).getByText(/Bu kural için henüz açıklama bulunmuyor/)).toBeTruthy()
  })

  it("bulgusuz sonuçta manuel kontrollerin gerektiğini belirtir", () => {
    render(<FindingsPanel scan={{ ...demoScan, violations: [] }} />)
    expect(screen.getByText(/Bu sonuçta otomatik bulgu bulunmuyor/)).toBeTruthy()
    expect(screen.queryByRole("button", { name: /bulgusunun detaylarını aç/ })).toBeNull()
  })
})
