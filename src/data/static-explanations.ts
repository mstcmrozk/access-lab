import type { Explanation } from "@/types/explanation"

/**
 * Offline / ucretsiz kural aciklama verileri.
 * Kaynak: WCAG 2.2 & axe-core kural dokumantasyonu. AI servisine istek yapmaz.
 */
export const staticExplanations: Partial<Record<string, Explanation>> = {
  "image-alt": {
    ruleId: "image-alt",
    summary: "Anlam taşıyan görsellere içeriğini anlatan alternatif metin (alt) ekleyin.",
    detail:
      "Ekran okuyucular <img> öğesinin amacını alt özniteliğinden okur. Yalnızca dekoratif görsellerde boş alt=\"\" kullanılmalı; görselin bağlamsal doğruluğu manuel kontrol edilmelidir.",
    wcagRef: "WCAG 2.2 — 1.1.1 Non-text Content (Seviye A)",
    fixExample:
      '<!-- Anlamlı görsel -->\n<img src="logo.png" alt="AccessLab logosu">\n\n<!-- Dekoratif görsel -->\n<img src="divider.png" alt="">',
    source: "static",
  },
  label: {
    ruleId: "label",
    summary: "Form alanını programatik bir etiket (<label> veya aria-label) ile ilişkilendirin.",
    detail:
      "Ekran okuyucular form alanının ne istediğini programatik etiketten öğrenir. Placeholder tek başına erişilebilir etiket yerine geçmez ve kullanıcı yazmaya başladığında kaybolur.",
    wcagRef: "WCAG 2.2 — 1.3.1 Info and Relationships; 4.1.2 Name, Role, Value (Seviye A)",
    fixExample:
      '<label for="email">E-posta adresi</label>\n<input type="email" id="email" name="email" placeholder="ornek@mail.com">',
    source: "static",
  },
  "color-contrast": {
    ruleId: "color-contrast",
    summary: "Metin ile arka plan rengi arasında yeterli kontrast oranı sağlayın.",
    detail:
      "Normal metin için en az 4.5:1, büyük metin (18pt veya 14pt kalın) için en az 3:1 kontrast oranı gerekir. Hover, focus ve disabled durumları da ayrıca kontrol edilmelidir.",
    wcagRef: "WCAG 2.2 — 1.4.3 Contrast (Minimum) (Seviye AA)",
    fixExample:
      ".low-contrast-note,\n.low-contrast-btn {\n  color: #334155;\n  background-color: #ffffff;\n}",
    source: "static",
  },
  "button-name": {
    ruleId: "button-name",
    summary: "Düğmelerin ekran okuyucular tarafından okunabilen erişilebilir bir adı olmalıdır.",
    detail:
      "Yalnızca ikon içeren veya boş düğmelerde görünür metin yoksa aria-label ya da yalnızca ekran okuyucuya açık metin (sr-only) sağlanmalıdır.",
    wcagRef: "WCAG 2.2 — 4.1.2 Name, Role, Value (Seviye A)",
    fixExample:
      '<button type="button" aria-label="Menüyü kapat">\n  <span aria-hidden="true">×</span>\n</button>',
    source: "static",
  },
  "link-name": {
    ruleId: "link-name",
    summary: "Bağlantıların (<a>) nereye gittiğini açıklayan anlaşılır bir adı olmalıdır.",
    detail:
      "İkon bağlantıları veya boş <a> öğeleri ekran okuyucularda hedefsiz okunur. Bağlantı içinde açıklayıcı metin ya da aria-label kullanılmalıdır.",
    wcagRef: "WCAG 2.2 — 2.4.4 Link Purpose (In Context); 4.1.2 Name, Role, Value (Seviye A)",
    fixExample:
      '<a href="/rapor.pdf" aria-label="Erişilebilirlik raporunu PDF olarak indir">\n  Raporu indir (PDF)\n</a>',
    source: "static",
  },
  "html-has-lang": {
    ruleId: "html-has-lang",
    summary: "<html> öğesine sayfanın ana dilini belirten geçerli bir lang özniteliği ekleyin.",
    detail:
      "Ekran okuyucular telaffuz ve ses sentezini <html> öğesindeki lang özniteliğine göre seçer. Türkçe sayfalar için lang=\"tr\" kullanılmalıdır.",
    wcagRef: "WCAG 2.2 — 3.1.1 Language of Page (Seviye A)",
    fixExample: '<!DOCTYPE html>\n<html lang="tr">',
    source: "static",
  },
  "document-title": {
    ruleId: "document-title",
    summary: "Her sayfa, konusunu veya amacını tanımlayan boş olmayan bir <title> içermelidir.",
    detail:
      "Sayfa başlığı tarayıcı sekmesinde görünür ve ekran okuyucuların sayfa yüklendiğinde ilk okuduğu bilgidir.",
    wcagRef: "WCAG 2.2 — 2.4.2 Page Titled (Seviye A)",
    fixExample: "<head>\n  <title>Erişilebilirlik Analizi — AccessLab</title>\n</head>",
    source: "static",
  },
  "frame-title": {
    ruleId: "frame-title",
    summary: "<iframe> ve <frame> öğelerine içeriğini açıklayan bir title özniteliği ekleyin.",
    detail:
      "Ekran okuyucu kullanıcıları çerçeveler arasında gezinirken çerçevenin ne içerdiğini title özniteliği sayesinde anlar.",
    wcagRef: "WCAG 2.2 — 4.1.2 Name, Role, Value (Seviye A)",
    fixExample: '<iframe src="/video-player" title="Eğitim videosu oynatıcısı"></iframe>',
    source: "static",
  },
  "aria-required-attr": {
    ruleId: "aria-required-attr",
    summary: "Kullanılan ARIA rolünün zorunlu tuttuğu tüm ARIA özniteliklerini ekleyin.",
    detail:
      "Örneğin role=\"checkbox\" için aria-checked, role=\"slider\" için aria-valuenow/aria-valuemin/aria-valuemax belirtilmelidir. Mümkünse yerel HTML öğeleri (<input>, <button>) tercih edilmelidir.",
    wcagRef: "WCAG 2.2 — 4.1.2 Name, Role, Value (Seviye A)",
    fixExample:
      '<div role="checkbox" aria-checked="false" tabindex="0">\n  Bildirimleri aç\n</div>',
    source: "static",
  },
  "heading-order": {
    ruleId: "heading-order",
    summary: "Başlık düzeylerini (<h1>–<h6>) seviye atlamadan hiyerarşik sırada kullanın.",
    detail:
      "Başlıkların <h1> sonrası <h3>'e atlaması ekran okuyucu kullanıcılarının sayfa yapısını anlamasını zorlaştırır. Görsel boyut için CSS sınıfları kullanılmalıdır.",
    wcagRef: "Best Practice — axe-core heading-order (WCAG 2.2 1.3.1 ile ilişkili)",
    fixExample:
      "<h1>Ana Başlık</h1>\n<h2>Bölüm Başlığı</h2>\n<h3>Alt Başlık</h3>",
    source: "static",
  },
}
