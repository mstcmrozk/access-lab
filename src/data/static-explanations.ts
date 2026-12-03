import type { Explanation } from "@/types/explanation"

// Kaynak: docs/wcag-rule-explanations.md. AI servisine istek yapılmaz.
export const staticExplanations: Partial<Record<string, Explanation>> = {
  "image-alt": {
    ruleId: "image-alt",
    summary: "Anlam taşıyan görsellere, içeriğini anlatan alternatif metin ekleyin.",
    detail: "Ekran okuyucular görselin amacını alternatif metin üzerinden aktarır. Dekoratif görsellerde boş alt kullanılabilir; görselin amacı manuel kontrol edilmelidir.",
    wcagRef: "WCAG 2.2 — 1.1.1 Non-text Content (A)",
    fixExample: '<img src="logo.svg" alt="AccessLab logosu">',
    source: "static",
  },
  label: {
    ruleId: "label",
    summary: "Form alanını açıklayıcı bir etiketle ilişkilendirin.",
    detail: "Ekran okuyucular alanın amacını programatik etiketten öğrenir. Placeholder tek başına etiket yerine geçmez.",
    wcagRef: "WCAG 2.2 — 1.3.1 Info and Relationships; 4.1.2 Name, Role, Value (A)",
    fixExample: '<label for="email">E-posta adresi</label>\n<input type="email" id="email" name="email">',
    source: "static",
  },
  "color-contrast": {
    ruleId: "color-contrast",
    summary: "Metin ile arka plan arasında yeterli kontrast sağlayın.",
    detail: "Normal metinde en az 4.5:1; büyük metinde (18pt veya 14pt kalın) en az 3:1 kontrast gerekir. Hover ve odak durumları da manuel incelenmelidir.",
    wcagRef: "WCAG 2.2 — 1.4.3 Contrast (Minimum) (AA)",
    fixExample: '.low-contrast-note, .low-contrast-btn {\n  color: #333333;\n  background-color: #ffffff;\n}',
    source: "static",
  },
}
