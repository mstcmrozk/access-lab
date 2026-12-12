# K3 — Öneri Kalitesi Değerlendirme Sonuçları (Hafta 4)

**Sorumlu:** K3 (`isranurdorma`)  
**Kaynaklar:** `docs/eval-set-10.md`, `src/data/static-explanations.ts`, `src/services/eval-set.test.ts`, `src/services/report-export.test.tsx`  
**Ölçütler (1–5 puan veya Geçti/Başarısız):**
1. **Teknik doğruluk:** Önerilen düzeltme ilgili `axe-core` / WCAG kuralını gerçekten çözüyor mu?
2. **Açıklık:** `summary` (<=150 karakter) ve `detail` (<=600 karakter) geliştiriciye net adım veriyor mu?
3. **Desteklenmeyen iddia yok:** "%100 WCAG uyumlu" gibi sahte uyumluluk yüzdesi veya ilgisiz WCAG maddesi var mı?
4. **Geçerli HTML/CSS:** Örnek kod geçerli sözdizimine sahip mi ve `<script>` / `on*=` / `javascript:` XSS riskinden arındırılmış mı?

---

## 1. Değerlendirme Tablosu (16 Kural: `eval-set-10.md` + 6 Dış Site Kuralı)

| # | `ruleId` | Teknik Doğruluk | Açıklık | Desteklenmeyen İddia Yok | Geçerli HTML/CSS | Doğrulama Kanıtı |
|---|----------|-----------------|---------|--------------------------|------------------|------------------|
| 1 | `image-alt` | ✅ Geçti (5/5) | ✅ 74 krk | ✅ Temiz | ✅ Geçti | `eval-set.test.ts` + `report-export.test.tsx` (gerçek `axe-core` ile `1 → 0` ihlal) + canlı demo |
| 2 | `label` | ✅ Geçti (5/5) | ✅ 81 krk | ✅ Temiz | ✅ Geçti | `eval-set.test.ts` + `report-export.test.tsx` (`1 → 0` ihlal) + canlı demo |
| 3 | `color-contrast` | ✅ Geçti (5/5) | ✅ 67 krk | ✅ Temiz | ✅ Geçti | Hesaplanmış kontrast `#334155` / `#ffffff` (`10.35:1 >= 4.5:1`); canlı tarayıcıda doğrulandı (`jsdom` layout motoru içermez) |
| 4 | `button-name` | ✅ Geçti (5/5) | ✅ 81 krk | ✅ Temiz | ✅ Geçti | `eval-set.test.ts` (gerçek `axe-core` ile `1 → 0` ihlal) |
| 5 | `link-name` | ✅ Geçti (5/5) | ✅ 75 krk | ✅ Temiz | ✅ Geçti | `eval-set.test.ts` (gerçek `axe-core` ile `1 → 0` ihlal) |
| 6 | `html-has-lang` | ✅ Geçti (5/5) | ✅ 80 krk | ✅ Temiz | ✅ Geçti | `eval-set.test.ts` (gerçek `axe-core` ile `1 → 0` ihlal) |
| 7 | `document-title` | ✅ Geçti (5/5) | ✅ 80 krk | ✅ Temiz | ✅ Geçti | `eval-set.test.ts` (gerçek `axe-core` ile `1 → 0` ihlal) |
| 8 | `frame-title` | ✅ Geçti (5/5) | ✅ 79 krk | ✅ Temiz | ✅ Geçti | `eval-set.test.ts` (`iframes: false` ile gerçek `axe-core` `1 → 0` ihlal) |
| 9 | `aria-required-attr` | ✅ Geçti (5/5) | ✅ 73 krk | ✅ Temiz | ✅ Geçti | `eval-set.test.ts` (gerçek `axe-core` ile `1 → 0` ihlal) |
| 10 | `heading-order` | ✅ Geçti (5/5) | ✅ 75 krk | ✅ Temiz | ✅ Geçti | `eval-set.test.ts` (gerçek `axe-core` ile `1 → 0` ihlal; Best Practice olduğu açıkça belirtildi) |
| 11 | `landmark-one-main` | ✅ Şema & inceleme geçti | ✅ 78 krk | ✅ Temiz | ✅ Geçti | `eval-set.test.ts` şema/güvenlik kontrolü geçti; `jsdom` `innerText` kısıtı nedeniyle kural tetiklemesi tarayıcı motoruna bırakıldı |
| 12 | `region` | ✅ Geçti (5/5) | ✅ 108 krk | ✅ Temiz | ✅ Geçti | `eval-set.test.ts` (gerçek `axe-core` ile `1 → 0` ihlal) |
| 13 | `page-has-heading-one` | ✅ Şema & inceleme geçti | ✅ 77 krk | ✅ Temiz | ✅ Geçti | `eval-set.test.ts` şema/güvenlik kontrolü geçti; `jsdom` `innerText` kısıtı nedeniyle sayfa düzeyi kontrol tarayıcıya bırakıldı |
| 14 | `link-in-text-block` | ✅ Şema & inceleme geçti | ✅ 103 krk | ✅ Temiz | ✅ Geçti | `eval-set.test.ts` şema/güvenlik kontrolü geçti; CSS renk/alt çizgi ayrımı gerçek tarayıcı CSS motorunda ölçülür |
| 15 | `list` | ✅ Geçti (5/5) | ✅ 88 krk | ✅ Temiz | ✅ Geçti | `eval-set.test.ts` (gerçek `axe-core` ile `1 → 0` ihlal) |
| 16 | `meta-viewport` | ✅ Geçti (5/5) | ✅ 101 krk | ✅ Temiz | ✅ Geçti | `eval-set.test.ts` (gerçek `axe-core` ile `1 → 0` ihlal) |

---

## 2. Önce / Sonra Yeniden Tarama Doğrulaması

- **Demo sayfası yeniden taraması (`src/services/report-export.test.tsx`):** `demo-inaccessible.html` üzerinde K3 `buildExplanationMap()` önerileri (`image-alt` için `alt`, `label` için `<label for>`) uygulandığında gerçek `axe-core` taraması `2 → 0` DOM ihlaline düştü (`compareScanResults`: `resolvedRuleIds: ["image-alt", "label"]`, `improved: true`).
- **Kural bazlı yeniden tarama (`src/services/eval-set.test.ts`):** `jsdom` ortamında çalışan **12 DOM kuralının tamamında** (`image-alt`, `label`, `button-name`, `link-name`, `html-has-lang`, `document-title`, `frame-title`, `aria-required-attr`, `heading-order`, `region`, `list`, `meta-viewport`) sorunlu HTML örneği ihlal üretmiş, K3 çözümü uygulandıktan sonra ihlal sayısı **0**'a düşmüştür.
- **Şema & güvenlik kapısı:** Tüm 16 kural `MAX_SUMMARY_LENGTH` (150), `MAX_DETAIL_LENGTH` (600), yasak `%100 WCAG` iddiası yokluğu ve `<script>` / `on*=` / `javascript:` engellemesi testinden geçmiştir.

---

## 3. Bilinen Kısıtlar ve Canlı `/api/explain` Gözlemi

- `color-contrast` ve `link-in-text-block` kuralları gerçek CSS/layout hesaplamasına bağlı olduğu için `jsdom` birim testlerinde değil, gerçek tarayıcı (Chromium / Playwright) taramasında ölçülür.
- `landmark-one-main` ve `page-has-heading-one` kuralları `axe-core`'un `jsdom` içindeki sayfa görünürlüğü/`innerText` sınırlaması nedeniyle birim testte ihlal tetiklememiştir; çözümleri WCAG/axe belgelerine göre manuel incelenmiştir.
- **Canlı `/api/explain` gözlemi (12 Aralık 2026):** `https://mstcmrozk.github.io/access-lab/` üzerinde `Sorunlu Demo Sayfası` taranıp `image-alt` detayı açıldığında canlı backend `AI açıklaması` döndürmüştür; ancak model `wcagRef` alanında **`WCAG 2.1.1 (Non-text Content)`** yazmıştır (`2.1.1` aslında *Keyboard* kriteridir, *Non-text Content* ise `1.1.1` / `wcag111` maddesidir). Bu gerçek bulgu, statik kataloğun (`WCAG 2.2 — 1.1.1`) ve insan/test doğrulamasının neden kritik olduğunu kanıtlamaktadır.
