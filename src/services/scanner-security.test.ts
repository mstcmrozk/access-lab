import { describe, expect, it } from "vitest"

import {
  DEFAULT_MANUAL_CHECKS,
  DEMO_TARGETS,
  validateScanTarget,
} from "@/services/demo-targets"
import {
  mapAxeResultsToScanResult,
  sanitizeHelpUrl,
} from "@/services/scanner"

describe("K2 Hafta 5 — Same-origin tarama kapsamı doğrulaması", () => {
  it("yalnızca izinli iki aynı kökenli demo yolunu ve yayın basePath eşleşmesini kabul eder", () => {
    expect(DEMO_TARGETS.map((target) => target.url)).toEqual([
      "/demos/demo-inaccessible.html",
      "/demos/demo-accessible.html",
    ])

    expect(
      validateScanTarget(
        "http://localhost:5173/demos/demo-inaccessible.html",
        "http://localhost:5173"
      )
    ).toEqual({
      valid: true,
      normalizedUrl: "/demos/demo-inaccessible.html",
    })

    expect(
      validateScanTarget(
        "https://mstcmrozk.github.io/access-lab/demos/demo-accessible.html",
        "https://mstcmrozk.github.io",
        "/access-lab/"
      )
    ).toEqual({
      valid: true,
      normalizedUrl: "/demos/demo-accessible.html",
    })
  })

  it("yol geçişi (path traversal) ve kodlanmış üst dizin denemelerini reddeder", () => {
    const traversalInputs = [
      "/demos/../index.html",
      "/demos/%2e%2e/index.html",
      "/demos/demo-inaccessible.html/../../index.html",
      "http://localhost:5173/demos/../index.html",
      "http://localhost:5173/demos/..%2findex.html",
    ]

    for (const input of traversalInputs) {
      expect(
        validateScanTarget(input, "http://localhost:5173").valid,
        `Reddedilmeli: ${input}`
      ).toBe(false)
    }
  })

  it("alan adı sahteciliği, kullanıcı bilgisi hilesi, dahili IP ve bulut metadata adreslerini reddeder", () => {
    const spoofAndInternalInputs = [
      "http://localhost:5173.evil.com/demos/demo-inaccessible.html",
      "http://localhost:5173@evil.com/demos/demo-inaccessible.html",
      "https://evil.com/demos/demo-inaccessible.html",
      "//evil.com/demos/demo-inaccessible.html",
      "http://127.0.0.1/demos/demo-inaccessible.html",
      "http://169.254.169.254/latest/meta-data/",
      "http://10.0.0.1/demos/demo-inaccessible.html",
      "http://[::1]:5173/demos/demo-inaccessible.html",
    ]

    for (const input of spoofAndInternalInputs) {
      expect(
        validateScanTarget(input, "http://localhost:5173").valid,
        `Reddedilmeli: ${input}`
      ).toBe(false)
    }
  })

  it("güvensiz protokolleri ve izin dışı yolları reddeder", () => {
    const unsafeProtocolInputs = [
      "javascript:alert(1)",
      "JAVASCRIPT:alert(1)",
      "data:text/html,<script>alert(1)</script>",
      "file:///C:/Windows/win.ini",
      "vbscript:msgbox(1)",
      "/index.html",
      "/demos/demo-unknown.html",
      "   ",
    ]

    for (const input of unsafeProtocolInputs) {
      expect(
        validateScanTarget(input, "http://localhost:5173").valid,
        `Reddedilmeli: ${input}`
      ).toBe(false)
    }
  })
})

describe("K2 Hafta 5 — Güvenilmeyen kaynak içeriği ve bulgu normalizasyon güvenliği", () => {
  it("zararlı HTML parçalarını düz metin olarak korur, güvensiz helpUrl değerlerini temizler ve WCAG yüzdesi üretmez", () => {
    const untrustedHtmlSnippet =
      '<img src="x" onerror="window.__xss=true"><script>alert(1)</script>'

    const result = mapAxeResultsToScanResult(
      "/demos/demo-inaccessible.html",
      "AccessLab Demo — Güvenlik Testi",
      {
        violations: [
          {
            id: "image-alt",
            impact: "critical",
            description: "Görsellerin alternatif metni olmalıdır.",
            help: "Images must have alternate text",
            helpUrl: "javascript:alert('xss')",
            tags: ["wcag2a", "wcag111", "wcag2a"],
            nodes: [
              {
                html: untrustedHtmlSnippet,
                target: ["main > img"],
                failureSummary: "Alternatif metin eksik",
                any: [],
                all: [],
                none: [],
              },
              {
                html: '<img src="y" onload="alert(2)">',
                target: ["footer > img"],
                failureSummary: "Alternatif metin eksik",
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
            description: "Kontrast otomatik doğrulanamadı",
            help: "Elements must meet minimum color contrast ratio thresholds",
            helpUrl: "data:text/html,<script>alert(1)</script>",
            tags: ["wcag2aa"],
            nodes: [],
          },
        ],
        passes: [],
      }
    )

    expect(result.violations).toHaveLength(1)
    expect(result.violations[0].helpUrl).toBe("")
    expect(result.violations[0].nodes[0].html).toBe(untrustedHtmlSnippet)
    expect(result.violations[0].wcagTags).toEqual(["wcag2a", "wcag111"])
    expect(result.summary.violationRuleCount).toBe(1)
    expect(result.summary.affectedNodeCount).toBe(2)
    expect("compliancePercentage" in result.summary).toBe(false)
    expect(result.manualChecksRequired.length).toBe(
      DEFAULT_MANUAL_CHECKS.length + 1
    )
    expect(
      result.manualChecksRequired.some((entry) =>
        entry.includes("color-contrast")
      )
    ).toBe(true)
  })

  it("sanitizeHelpUrl yalnızca http ve https bağlantılarına izin verir", () => {
    expect(
      sanitizeHelpUrl("https://dequeuniversity.com/rules/axe/4.10/label")
    ).toBe("https://dequeuniversity.com/rules/axe/4.10/label")
    expect(sanitizeHelpUrl("javascript:void(0)")).toBe("")
    expect(sanitizeHelpUrl("data:text/html,test")).toBe("")
    expect(sanitizeHelpUrl("vbscript:msgbox(1)")).toBe("")
    expect(sanitizeHelpUrl("file:///etc/passwd")).toBe("")
  })
})
