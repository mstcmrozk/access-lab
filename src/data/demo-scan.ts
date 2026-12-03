import type { ScanResult } from "@/types/scan"

// Arayüz geliştirmesi için örnek veri; gerçek axe-core taraması değildir.
const violations: ScanResult["violations"] = [
  {
    ruleId: "image-alt",
    impact: "critical",
    description: "Görselde alternatif metin eksik",
    help: "Görsellere erişilebilir alternatif metin ekleyin.",
    helpUrl: "https://dequeuniversity.com/rules/axe/4.10/image-alt",
    wcagTags: ["wcag2a", "wcag111"],
    nodes: [{
      target: [".card > img"],
      html: '<img src="logo.svg" width="140" height="40">',
      failureSummary: "Görselin alt özniteliği ve erişilebilir adı yok.",
    }],
    nodeCount: 1,
  },
  {
    ruleId: "label",
    impact: "critical",
    description: "Form alanında erişilebilir etiket yok",
    help: "Form alanlarını programatik bir etiketle ilişkilendirin.",
    helpUrl: "https://dequeuniversity.com/rules/axe/4.10/label",
    wcagTags: ["wcag2a", "wcag131", "wcag412"],
    nodes: [{
      target: ['input[name="email"]'],
      html: '<input type="email" name="email" placeholder="ornek@mail.com">',
      failureSummary: "E-posta alanıyla ilişkili label veya aria-label bulunmuyor.",
    }],
    nodeCount: 1,
  },
  {
    ruleId: "color-contrast",
    impact: "serious",
    description: "Yetersiz renk kontrastı",
    help: "Metin ile arka plan arasında yeterli kontrast sağlayın.",
    helpUrl: "https://dequeuniversity.com/rules/axe/4.10/color-contrast",
    wcagTags: ["wcag2aa", "wcag143"],
    nodes: [
      {
        target: [".low-contrast-note"],
        html: '<p class="low-contrast-note">Haftalık erişilebilirlik bülteni</p>',
        failureSummary: "Normal metnin beyaz arka plan üzerindeki kontrastı yetersiz.",
      },
      {
        target: [".low-contrast-btn"],
        html: '<button type="submit" class="low-contrast-btn">Bültene Kayıt Ol</button>',
        failureSummary: "Düğme metninin arka planla kontrastı yetersiz.",
      },
    ],
    nodeCount: 2,
  },
]

export const demoScan: ScanResult = {
  targetUrl: "/demos/demo-inaccessible.html",
  targetTitle: "AccessLab Demo — Sorunlu Sayfa",
  scannedAt: "2026-11-26T19:32:23Z",
  violations,
  summary: {
    violationRuleCount: violations.length,
    affectedNodeCount: violations.reduce((total, violation) => total + violation.nodeCount, 0),
    incompleteCount: 0,
    passedRuleCount: 0,
  },
  manualChecksRequired: [
    "Klavye kullanımı, odak sırası ve odak görünürlüğü",
    "Alternatif metinlerin ve form etiketlerinin anlamlı olması",
  ],
}
