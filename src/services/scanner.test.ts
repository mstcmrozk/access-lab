import { describe, it, expect } from "vitest"

import { validateScanTarget } from "@/services/demo-targets"
import { mapAxeResultsToScanResult, normalizeImpact } from "@/services/scanner"

describe("validateScanTarget", () => {
  it("izin verilen demo yollarini kabul eder", () => {
    expect(validateScanTarget("/demos/demo-inaccessible.html")).toEqual({
      valid: true,
      normalizedUrl: "/demos/demo-inaccessible.html",
    })

    expect(validateScanTarget("  /demos/demo-accessible.html  ")).toEqual({
      valid: true,
      normalizedUrl: "/demos/demo-accessible.html",
    })
  })

  it("ayni kokendeki tam URL'yi kabul eder", () => {
    expect(
      validateScanTarget(
        "http://localhost:5173/demos/demo-inaccessible.html",
        "http://localhost:5173"
      )
    ).toEqual({
      valid: true,
      normalizedUrl: "/demos/demo-inaccessible.html",
    })
  })

  it("ucuncu parti URL'leri ve guvenli olmayan protokollere izin vermez", () => {
    expect(
      validateScanTarget("https://example.com/demos/demo-inaccessible.html", "http://localhost:5173").valid
    ).toBe(false)

    expect(validateScanTarget("//evil.com/demos/demo-inaccessible.html").valid).toBe(false)
    expect(validateScanTarget("javascript:alert(1)").valid).toBe(false)
    expect(validateScanTarget("").valid).toBe(false)
    expect(validateScanTarget("/demos/bilinmeyen.html").valid).toBe(false)
  })
})

describe("normalizeImpact", () => {
  it("gecerli impact degerlerini korur, null/undefined icin unknown dondurur", () => {
    expect(normalizeImpact("critical")).toBe("critical")
    expect(normalizeImpact("serious")).toBe("serious")
    expect(normalizeImpact("moderate")).toBe("moderate")
    expect(normalizeImpact("minor")).toBe("minor")
    expect(normalizeImpact(null)).toBe("unknown")
    expect(normalizeImpact(undefined)).toBe("unknown")
  })
})

describe("mapAxeResultsToScanResult", () => {
  it("axe-core ciktisini ScanResult sozlesmesine dogru map eder", () => {
    const result = mapAxeResultsToScanResult(
      "/demos/demo-inaccessible.html",
      "AccessLab Demo — Sorunlu Sayfa",
      {
        violations: [
          {
            id: "image-alt",
            impact: "critical",
            description: "Resimlerin alternatif metni olmalidir.",
            help: "Images must have alternate text",
            helpUrl: "https://dequeuniversity.com/rules/axe/4.10/image-alt",
            tags: ["wcag2a", "wcag111", "section508"],
            nodes: [
              {
                html: '<img src="logo.png">',
                target: ["main > img"],
                failureSummary: "Element does not have an alt attribute",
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
            description: "Kontrast",
            help: "Contrast",
            helpUrl: "https://example.com",
            tags: ["wcag2aa"],
            nodes: [],
          },
        ],
        passes: [
          {
            id: "html-has-lang",
            description: "lang",
            help: "lang",
            helpUrl: "https://example.com",
            tags: ["wcag2a"],
            nodes: [],
          },
          {
            id: "document-title",
            description: "title",
            help: "title",
            helpUrl: "https://example.com",
            tags: ["wcag2a"],
            nodes: [],
          },
        ],
      }
    )

    expect(result.targetUrl).toBe("/demos/demo-inaccessible.html")
    expect(result.targetTitle).toBe("AccessLab Demo — Sorunlu Sayfa")
    expect(result.summary).toEqual({
      violationRuleCount: 1,
      affectedNodeCount: 1,
      incompleteCount: 1,
      passedRuleCount: 2,
    })
    expect(result.violations[0].wcagTags).toEqual(["wcag2a", "wcag111"])
    expect(result.violations[0].nodes[0].html).toBe('<img src="logo.png">')
    expect(result.manualChecksRequired.length).toBeGreaterThan(0)
  })
})
