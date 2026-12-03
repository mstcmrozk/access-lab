import { DEFAULT_MANUAL_CHECKS } from "@/services/demo-targets"
import type { ScanResult, Violation } from "@/types/scan"

/**
 * Bos (sifir ihlalli) tarama sonucu ornegi.
 * Duzeltilmis demo sayfasi veya ihlalsiz sonuc durumunu dogrulamak icin kullanilir.
 */
export const emptyScanFixture: ScanResult = {
  targetUrl: "/demos/demo-accessible.html",
  targetTitle: "AccessLab Demo — Düzeltilmiş Sayfa",
  scannedAt: "2026-12-03T10:00:00.000Z",
  violations: [],
  summary: {
    violationRuleCount: 0,
    affectedNodeCount: 0,
    incompleteCount: 0,
    passedRuleCount: 18,
  },
  manualChecksRequired: [...DEFAULT_MANUAL_CHECKS],
}

/**
 * Basarisiz veya kapsam disi tarama sonucu ornegi.
 * Arayuz hata gorunumu ve hata isleme testleri icin kullanilir.
 */
export const errorScanFixture: ScanResult = {
  targetUrl: "/demos/demo-inaccessible.html",
  targetTitle: "AccessLab Demo — Tarama Hatası",
  scannedAt: "2026-12-03T10:00:00.000Z",
  violations: [],
  summary: {
    violationRuleCount: 0,
    affectedNodeCount: 0,
    incompleteCount: 0,
    passedRuleCount: 0,
  },
  manualChecksRequired: [...DEFAULT_MANUAL_CHECKS],
  error: "Demo sayfası yüklenemedi veya tarama kapsamı dışında kaldı.",
}

const inaccessibleViolations: Violation[] = [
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
        html: '<img src="data:image/svg+xml,..." width="140" height="40">',
        failureSummary:
          "Fix any of the following: Element does not have an alt attribute",
      },
    ],
    nodeCount: 1,
  },
  {
    ruleId: "label",
    impact: "critical",
    description: "Form öğelerinin programatik etiketi olmalıdır.",
    help: "Form elements must have labels",
    helpUrl: "https://dequeuniversity.com/rules/axe/4.10/label",
    wcagTags: ["wcag2a", "wcag131", "wcag412"],
    nodes: [
      {
        target: ['input[name="email"]'],
        html: '<input type="email" name="email" placeholder="ornek@mail.com">',
        failureSummary:
          "Fix any of the following: Form element does not have an implicit or explicit label",
      },
    ],
    nodeCount: 1,
  },
  {
    ruleId: "color-contrast",
    impact: "serious",
    description: "Metin ve arka plan arasında yeterli renk kontrastı olmalıdır.",
    help: "Elements must meet minimum color contrast ratio thresholds",
    helpUrl: "https://dequeuniversity.com/rules/axe/4.10/color-contrast",
    wcagTags: ["wcag2aa", "wcag143"],
    nodes: [
      {
        target: [".low-contrast-note"],
        html: '<p class="low-contrast-note">Haftalık erişilebilirlik bültenine kayıt olmak için e-posta adresinizi bırakın.</p>',
        failureSummary:
          "Fix any of the following: Element has insufficient color contrast of 2.32",
      },
      {
        target: [".low-contrast-btn"],
        html: '<button type="submit" class="low-contrast-btn">Bültene Kayıt Ol</button>',
        failureSummary:
          "Fix any of the following: Element has insufficient color contrast of 2.32",
      },
    ],
    nodeCount: 2,
  },
]

/**
 * Coklu oge etkileyen sorunlu demo tarama sonucu ornegi.
 * violationRuleCount (3) ile affectedNodeCount (4) ayrimini acikca gosterir.
 */
export const inaccessibleScanFixture: ScanResult = {
  targetUrl: "/demos/demo-inaccessible.html",
  targetTitle: "AccessLab Demo — Sorunlu Sayfa",
  scannedAt: "2026-12-03T10:00:00.000Z",
  violations: inaccessibleViolations,
  summary: {
    violationRuleCount: inaccessibleViolations.length,
    affectedNodeCount: inaccessibleViolations.reduce(
      (total, violation) => total + violation.nodeCount,
      0
    ),
    incompleteCount: 0,
    passedRuleCount: 12,
  },
  manualChecksRequired: [...DEFAULT_MANUAL_CHECKS],
}

/**
 * K1 arayuz durum onizlemeleri ve K2 birim/entegrasyon testleri icin
 * standart tarama sonucu fixture koleksiyonu.
 */
export const SCAN_FIXTURES = {
  empty: emptyScanFixture,
  error: errorScanFixture,
  inaccessible: inaccessibleScanFixture,
} as const
