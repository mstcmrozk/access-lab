import { describe, it, expect } from "vitest"

import {
  emptyScanFixture,
  errorScanFixture,
  inaccessibleScanFixture,
  SCAN_FIXTURES,
} from "@/fixtures/scan-fixtures"
import { validateScanTarget } from "@/services/demo-targets"
import {
  buildDemoUrl,
  createErrorScanResult,
  mapAxeResultsToScanResult,
  normalizeImpact,
  sanitizeHelpUrl,
  sortViolationsByImpact,
} from "@/services/scanner"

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

  it("GitHub Pages alt yolundaki demo adreslerini kabul edip kanoniklestirir", () => {
    expect(validateScanTarget(
      "/access-lab/demos/demo-inaccessible.html",
      undefined,
      "/access-lab/"
    )).toEqual({ valid: true, normalizedUrl: "/demos/demo-inaccessible.html" })

    expect(validateScanTarget(
      "https://azraa369.github.io/access-lab/demos/demo-accessible.html",
      "https://azraa369.github.io",
      "/access-lab/"
    )).toEqual({ valid: true, normalizedUrl: "/demos/demo-accessible.html" })

    expect(validateScanTarget(
      "/access-lab-other/demos/demo-accessible.html",
      undefined,
      "/access-lab/"
    ).valid).toBe(false)

    expect(validateScanTarget(
      "https://evil.example/access-lab/demos/demo-accessible.html",
      "https://azraa369.github.io",
      "/access-lab/"
    ).valid).toBe(false)
  })

  it("demo yollarini hem gelistirme hem Pages taban yoluna gore cozer", () => {
    expect(buildDemoUrl("/demos/demo-accessible.html", "/")).toBe("/demos/demo-accessible.html")
    expect(buildDemoUrl("/demos/demo-accessible.html", "/access-lab/")).toBe("/access-lab/demos/demo-accessible.html")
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

  it("ihlalleri onem derecesine gore siralar ve kural/oge sayisini ayri tutar", () => {
    const result = mapAxeResultsToScanResult(
      "/demos/demo-inaccessible.html",
      "   ",
      {
        violations: [
          {
            id: "color-contrast",
            impact: "serious",
            description: "Kontrast yetersiz",
            help: "Contrast",
            helpUrl: "https://dequeuniversity.com/rules/axe/4.10/color-contrast",
            tags: ["wcag2aa", "wcag143", "wcag2aa", "cat.color"],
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
                failureSummary: "Kontrast yetersiz",
                any: [],
                all: [],
                none: [],
              },
            ],
          },
          {
            id: "region",
            impact: "minor",
            description: "Landmark eksik",
            help: "Region",
            helpUrl: "javascript:alert(1)",
            tags: ["best-practice"],
            nodes: [
              {
                html: "<div>Icerik</div>",
                target: ["div"],
                failureSummary: undefined,
                any: [],
                all: [],
                none: [],
              },
            ],
          },
          {
            id: "image-alt",
            impact: "critical",
            description: "Alt metin eksik",
            help: "Images must have alternate text",
            helpUrl: "https://dequeuniversity.com/rules/axe/4.10/image-alt",
            tags: ["wcag2a", "wcag111"],
            nodes: [
              {
                html: '<img src="logo.png">',
                target: [".card > img"],
                failureSummary: "Alt attribute missing",
                any: [],
                all: [],
                none: [],
              },
            ],
          },
        ],
        incomplete: [],
        passes: [],
      }
    )

    expect(result.targetTitle).toBe("/demos/demo-inaccessible.html")
    expect(result.violations.map((v) => v.ruleId)).toEqual([
      "image-alt",
      "color-contrast",
      "region",
    ])
    expect(result.summary.violationRuleCount).toBe(3)
    expect(result.summary.affectedNodeCount).toBe(4)
    expect(result.violations[1].wcagTags).toEqual(["wcag2aa", "wcag143"])
    expect(result.violations[1].nodes[0].failureSummary).toBe("Kontrast 2.32")
    expect(result.violations[2].helpUrl).toBe("")
    expect(result.violations[2].nodes[0].failureSummary).toBe("")
  })
})

describe("sanitizeHelpUrl", () => {
  it("http ve https baglantilarini korur, guvensiz veya gecersiz URL degerlerini temizler", () => {
    expect(
      sanitizeHelpUrl("https://dequeuniversity.com/rules/axe/4.10/image-alt")
    ).toBe("https://dequeuniversity.com/rules/axe/4.10/image-alt")
    expect(sanitizeHelpUrl("http://localhost:5173/docs")).toBe(
      "http://localhost:5173/docs"
    )
    expect(sanitizeHelpUrl("javascript:alert(1)")).toBe("")
    expect(sanitizeHelpUrl("data:text/html,<script>alert(1)</script>")).toBe("")
    expect(sanitizeHelpUrl("not-a-valid-url")).toBe("")
    expect(sanitizeHelpUrl("")).toBe("")
    expect(sanitizeHelpUrl(undefined)).toBe("")
  })
})

describe("sortViolationsByImpact", () => {
  it("esit onem derecesinde ruleId alfabetik sirasini kullanir ve girdi dizisini degistirmez", () => {
    const input = [
      inaccessibleScanFixture.violations[2], // serious: color-contrast
      inaccessibleScanFixture.violations[1], // critical: label
      inaccessibleScanFixture.violations[0], // critical: image-alt
    ]
    const sorted = sortViolationsByImpact(input)

    expect(sorted.map((item) => item.ruleId)).toEqual([
      "image-alt",
      "label",
      "color-contrast",
    ])
    expect(input[0].ruleId).toBe("color-contrast")
  })
})

describe("createErrorScanResult", () => {
  it("hata durumunda ortak ScanResult sozlesmesine uygun sonuc uretir", () => {
    const result = createErrorScanResult(
      " /demos/demo-inaccessible.html ",
      "  Sunucu yanit vermedi.  "
    )

    expect(result.targetUrl).toBe("/demos/demo-inaccessible.html")
    expect(result.targetTitle).toBe("/demos/demo-inaccessible.html")
    expect(result.error).toBe("Sunucu yanit vermedi.")
    expect(result.violations).toEqual([])
    expect(result.summary).toEqual({
      violationRuleCount: 0,
      affectedNodeCount: 0,
      incompleteCount: 0,
      passedRuleCount: 0,
    })
    expect(result.manualChecksRequired.length).toBeGreaterThan(0)
  })
})

describe("SCAN_FIXTURES", () => {
  it("bos, hata ve sorunlu fixture verileri ortak ScanResult kurallarina uyar", () => {
    expect(SCAN_FIXTURES.empty).toBe(emptyScanFixture)
    expect(SCAN_FIXTURES.error).toBe(errorScanFixture)
    expect(SCAN_FIXTURES.inaccessible).toBe(inaccessibleScanFixture)

    expect(emptyScanFixture.violations).toHaveLength(0)
    expect(emptyScanFixture.summary.violationRuleCount).toBe(0)
    expect(emptyScanFixture.summary.affectedNodeCount).toBe(0)
    expect(emptyScanFixture.error).toBeUndefined()
    expect(emptyScanFixture.manualChecksRequired.length).toBeGreaterThan(0)

    expect(errorScanFixture.error).toBeTruthy()
    expect(errorScanFixture.violations).toHaveLength(0)
    expect(errorScanFixture.manualChecksRequired.length).toBeGreaterThan(0)

    expect(inaccessibleScanFixture.summary.violationRuleCount).toBe(3)
    expect(inaccessibleScanFixture.summary.affectedNodeCount).toBe(4)
    expect(inaccessibleScanFixture.violations.map((v) => v.ruleId)).toEqual([
      "image-alt",
      "label",
      "color-contrast",
    ])
  })
})
