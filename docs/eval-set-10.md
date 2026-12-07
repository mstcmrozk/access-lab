# Örnek 10 Bulgu Değerlendirme Seti (Hafta 2)

**Sorumlu:** K3  
**Amaç:** Offline kural katmanını ve gelecek hafta bağlanacak AI önerilerini ölçmek için 10 farklı WCAG/axe bulgusuna ait beklenen açıklama, referans ve çözüm ölçütleri.

| # | `ruleId` | Örnek Sorunlu Girdi | Beklenen Özet Yönü | Beklenen WCAG Referansı | Beklenen Geçerli Çözüm |
|---|----------|---------------------|--------------------|-------------------------|------------------------|
| 1 | `image-alt` | `<img src="logo.png">` | Anlamlı görsellere içerik anlatan `alt` eklenmeli; dekoratif ise `alt=""` kullanılmalı. | WCAG 2.2 — 1.1.1 (A) | `<img src="logo.png" alt="AccessLab logosu">` |
| 2 | `label` | `<input type="email" placeholder="E-posta">` | Placeholder etiket yerine geçmez; `<label for>` veya `aria-label` eklenmeli. | WCAG 2.2 — 1.3.1, 4.1.2 (A) | `<label for="email">E-posta</label><input id="email" type="email">` |
| 3 | `color-contrast` | `#aaaaaa` metin üzerinde `#ffffff` arka plan | Normal metin >= 4.5:1, büyük metin >= 3:1 kontrast sağlamalı. | WCAG 2.2 — 1.4.3 (AA) | `color: #334155; background-color: #ffffff;` |
| 4 | `button-name` | `<button><span aria-hidden="true">×</span></button>` | İkonlu/boş düğmede `aria-label` veya ekran okuyucu metni olmalı. | WCAG 2.2 — 4.1.2 (A) | `<button type="button" aria-label="Menüyü kapat">...</button>` |
| 5 | `link-name` | `<a href="/rapor.pdf"></a>` | Bağlantı hedefini açıklayan metin veya `aria-label` içermeli. | WCAG 2.2 — 2.4.4, 4.1.2 (A) | `<a href="/rapor.pdf">Raporu indir (PDF)</a>` |
| 6 | `html-has-lang` | `<html>` (`lang` yok) | `<html>` öğesinde sayfa dilini belirten `lang` özniteliği olmalı. | WCAG 2.2 — 3.1.1 (A) | `<html lang="tr">` |
| 7 | `document-title` | `<head></head>` (`<title>` yok) | Sayfa amacını açıklayan boş olmayan `<title>` tanımlanmalı. | WCAG 2.2 — 2.4.2 (A) | `<title>Erişilebilirlik Analizi — AccessLab</title>` |
| 8 | `frame-title` | `<iframe src="/player"></iframe>` | `<iframe>` öğesinde içeriği açıklayan `title` özniteliği olmalı. | WCAG 2.2 — 4.1.2 (A) | `<iframe src="/player" title="Eğitim videosu oynatıcısı"></iframe>` |
| 9 | `aria-required-attr` | `<div role="checkbox" tabindex="0">` | Kullanılan ARIA rolünün zorunlu öznitelikleri (`aria-checked`) eksiksiz olmalı. | WCAG 2.2 — 4.1.2 (A) | `<div role="checkbox" aria-checked="false" tabindex="0">` |
| 10 | `heading-order` | `<h1>Başlık</h1><h3>Alt</h3>` | Başlıklar `h1 -> h2 -> h3` sırasıyla seviye atlamadan kullanılmalı. | Best Practice (WCAG 1.3.1 ile ilişkili) | `<h1>Başlık</h1><h2>Bölüm</h2><h3>Alt</h3>` |

## Değerlendirme Ölçütleri (Hafta 3–4'e Hazırlık)

1. **Teknik doğruluk:** Önerilen düzeltme axe-core kuralını gerçekten çözmeli.
2. **Desteklenmeyen iddia yok:** "100% WCAG uyumlu olur" gibi sahte uyumluluk yüzdesi veya alakasız WCAG maddesi üretilmemeli.
3. **Geçerli HTML/CSS:** Örnek kod sözdizimi hatası içermemeli ve XSS riski taşımamalı.
4. **Açıklık:** Kısa özet geliştiricinin ilk bakışta ne yapacağını anlamasını sağlamalı.
