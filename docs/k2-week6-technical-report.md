# K2 — İki Sayfalık Final Rapor Katkısı: Teknik Analiz ve Test Sonuçları

**Sorumlu:** K2 (`Atakan1910` — Erişilebilirlik Tarama Motoru ve WCAG)  
**Tarih:** 8 Aralık 2026  
**Amaç:** K4 tarafından birleştirilecek 2 sayfalık proje sonuç raporunun (`docs/final-report-draft.md`) teknik analiz, tarama motoru mimarisi ve otomatik test sonuçları bölümleri için doğrulanmış K2 metni.

---

## 1. Teknik Analiz: Erişilebilirlik Tarama Motoru ve Veri Normalizasyonu

AccessLab’in tarama motoru, tarayıcı tarafında `axe-core` kullanarak kontrollü iki same-origin demo sayfasını (`public/demos/demo-inaccessible.html` ve `public/demos/demo-accessible.html`) denetler ve sonuçları ekibin ortak TypeScript sözleşmesi olan `src/types/scan.ts` (`ScanResult`, `Violation`, `AffectedNode`, `ScanSummary`) yapısına dönüştürür.

- **Same-origin kapsam kontrolü (`src/services/demo-targets.ts`):** `validateScanTarget()` yalnızca izin verilen iki demo yolunu (ve GitHub Pages `/access-lab/` yayın alt yolunu) kabul eder; üçüncü parti alan adları, yol geçişi (`../`, `%2e%2e`), dahili/bulut metadata IP adresleri (`127.0.0.1`, `10.0.0.1`, `169.254.169.254`) ve güvensiz protokoller (`javascript:`, `data:`, `file:`, `vbscript:`) tarama başlamadan reddedilir.
- **İzole yürütme ve normalizasyon (`src/services/scanner.ts`):** `scanDemoPage()` hedef HTML’i erişilebilirliği etkilemeyen gizli bir `iframe` içinde yükler, `axe-core` çalıştırır ve hata ya da zaman aşımı durumunda bile `finally` bloğunda `iframe` öğesini DOM’dan kaldırır. `mapAxeResultsToScanResult()` ham bulguları önem derecesine göre deterministik sıralar (`critical → unknown`), `sanitizeHelpUrl()` ile yalnızca `http:`/`https:` yardım bağlantılarını korur ve `buildManualChecksRequired()` ile `axe-core`’un kesin karar veremediği `incomplete` kurallarını sabit WCAG 2.2 manuel kontrol listesine tekilleştirerek ekler.
- **Ölçüm dürüstlüğü ve K3 uyumu:** Sistem, **ihlal kuralı sayısını (`violationRuleCount`) etkilenen öğe sayısından (`affectedNodeCount`) ayrı tutar** ve otomatik bir "WCAG uyumluluk yüzdesi" kesinlikle hesaplamaz. Her ihlalin `ruleId` alanı (`image-alt`, `label`, `color-contrast`), K3’ün çevrimdışı açıklama katmanındaki (`src/services/explanation.ts`) `Explanation.ruleId` anahtarıyla birebir eşleşir.
- **Tekrar tarama farkı ve JSON dışa aktarma (`src/services/report-export.ts`):** `buildScanReportExport()` tarama tarihini, hedefi, kural ayrıntılarını, ayrı tutulan kural/öğe sayılarını ve manuel kontrol uyarısını standart JSON çıktısına dönüştürür; `downloadScanReportJson()` güvenli dosya adıyla indirme sonrası `URL.revokeObjectURL` temizliği yapar. `compareScanResults()` ise düzeltme öncesi ve sonrası taramaları kıyaslayarak kapanan kuralları ve bulgu farkını ölçer.

---

## 2. Otomatik Test Sonuçları (Yerel ve CI Doğrulaması)

Proje testleri **Vitest**, **Testing Library** ve **jsdom** üzerinde Node.js 24 ile hem yerelde (`npm test`) hem de GitHub Actions CI (`.github/workflows/ci.yml`: `build-and-test` ve `Scanner API unit tests`) üzerinde koşmaktadır. 8 Aralık 2026 tarihli `main` (`bedee89`) doğrulamasında **12 test dosyasındaki 93/93 test yeşil geçmiş**, `npm run lint` (0 hata) ve `npm run build` (`tsc -b && vite build`) hatasız tamamlanmıştır.

| K2 Test Dosyası | Test Sayısı | Kapsanan Senaryo ve Kanıt |
| --- | --- | --- |
| `src/services/scanner.test.ts` | 12 | `validateScanTarget`, `normalizeImpact`, `sanitizeHelpUrl`, `sortViolationsByImpact`, `createErrorScanResult`, `SCAN_FIXTURES` (`empty`, `error`, `inaccessible`) tutarlılığı |
| `src/services/scanner-week3.test.ts` | 12 | **`T01`** normalizasyon + `incomplete` manuel kontrol; **`T04`** gerçek `demo-inaccessible.html` üzerinde gerçek `axe-core` (`image-alt` + `label` yakalama ve K3 eşleşmesi); **`T05`** `demo-accessible.html` üzerinde `0` otomatik ihlal + korunan manuel kontroller; HTTP 404, non-HTML, `iframe.onerror`, `contentDocument === null`, `timeoutMs` ve `iframe` temizliği |
| `src/services/report-export.test.tsx` | 10 | JSON export şema ve mutasyon güvenliği, yol geçişsiz dosya adı, indirme + `finally` bellek temizliği, `compareScanResults` önce/sonra farkı, **K3 `buildExplanationMap` önerileri uygulanarak `image-alt` ve `label` bulgularının gerçek `axe-core` ile sıfırlandığının kanıtı**, `ScanReport` `"JSON İndir"` düğmesi |
| `src/services/scanner-security.test.ts` | 6 | Same-origin izin listesi + GitHub Pages `basePath`, yol geçişi (`../`, `%2e%2e`), alan adı/`@` sahteciliği, dahili/bulut metadata IP adresleri, güvensiz protokoller ve güvenilmeyen HTML/`helpUrl` güvenliği |

### Gerçek AI Hata Düzeltme Katkıları (`docs/ai-corrections.md`)
K2 geliştirme sürecinde yakalanan ve testle düzeltilen iki gerçek hata (`dad169b` commit’i ile) kayıt altına alınmıştır:
1. 1. Hafta’da `demo-inaccessible.html` e-posta `<input>` alanına `placeholder` konulması nedeniyle `axe-core` `label` kuralının `non-empty-placeholder` kontrolünden geçip atlanması (`placeholder` kaldırılarak `T04` ile `label` ihlali kanıtlandı).
2. 3. Hafta testlerinin ilk sürümünde `tsconfig.app.json` yalnızca `vite/client` tiplerini içerirken `node:fs`/`node:path` kullanılması ve `jsdom`’da `iframe.contentDocument` değerinin `null` kalması (Vite `?raw` import ve `document.implementation.createHTMLDocument` ile giderildi).

---

## 3. Bilinen Sınırlamalar ve Teslim Öncesi Açık Kalemler

- **Otomatik vs. manuel sınır:** `jsdom` ortamında canvas/layout motoru bulunmadığından `color-contrast` kuralı gerçek tarayıcıda doğrulanır; `image-alt` ve `label` gibi DOM kuralları gerçek `axe-core` ile otomatik test edilir. Sıfır otomatik bulgu, klavye erişimi, odak görünürlüğü veya ekran okuyucu deneyiminin eksiksiz olduğu anlamına gelmez.
- **Açık kalan ekip ödev kalemleri (dürüst durum):** K1 tarafından AI kullanılmadan yazılacak bağımsız `T02` testi, gerçek ekran okuyucu (NVDA/Narrator) manuel kayıtları ve dersin 42. bölüm güvenlik inceleme prompt’u (`docs/security-review.md` içinde `BEKLEMEDE`) henüz tamamlanmamış olarak korunmaktadır.
