# K3 — İki Sayfalık Final Rapor Katkısı ve 6. Hafta Sunum Notları

**Sorumlu:** K3 (`isranurdorma` — Statik Açıklamalar, AI Prompt/Şema ve Değerlendirme)  
**Tarih:** 12 Aralık 2026  
**İlgili Belgeler:** `docs/final-report-draft.md`, `docs/presentation-guide-10min.md`, `docs/k3-eval-results.md`, `docs/ai-prompt-and-schema.md`

---

## 1. İki Sayfalık Final Raporuna K3 Katkısı (AI Yöntemi, Ölçüm ve Sınırlamalar)

### 1.1 Yöntem ve Güvenli Açıklama Mimarisi
AccessLab'de K3 katmanı, `axe-core` tarama bulgularını (`src/types/scan.ts` içindeki `Violation` sözleşmesi) geliştiricinin doğrudan anlayıp uygulayabileceği WCAG 2.2 tabanlı teknik açıklamalara (`src/types/explanation.ts` içindeki `Explanation`) dönüştürür.

- **Sözleşme güdümlü (contract-first) çalışma:** 1. Hafta'da `docs/explanation-schema.md` ile `Explanation` arayüzü (`ruleId`, `summary`, `detail`, `wcagRef`, `fixExample`, `source: "static" | "ai"`) ve `image-alt`, `label`, `color-contrast` verileri sabitlenerek K1 (`FindingsPanel`) ve K2 (`Violation.ruleId`) ile paralel geliştirme sağlandı.
- **Ücretsiz ve çevrimdışı varsayılan katman (`src/data/static-explanations.ts`, `src/services/explanation.ts`):** `staticExplanations` kataloğu temel 3 kurala ek olarak yaygın HTML/ARIA ve dış site kurallarını kapsayacak şekilde **16 doğrulanmış kurala** genişletildi (`image-alt`, `label`, `color-contrast`, `button-name`, `link-name`, `html-has-lang`, `document-title`, `frame-title`, `aria-required-attr`, `heading-order`, `landmark-one-main`, `region`, `page-has-heading-one`, `link-in-text-block`, `list`, `meta-viewport`). Katalogda yer almayan kurallar için `getFallbackExplanation()` uydurma kod üretmeden tarama bulgusunun kendi alanlarından temkinli açıklama üretir.
- **LLM veri sınırlandırması ve çıktı doğrulama (`src/services/ai-payload.ts`):** Tam sayfa HTML'i hiçbir zaman AI servisine gönderilmez. `sanitizeViolationForAI()` en fazla 3 örnek DOM düğümü (`MAX_NODES_FOR_AI = 3`) seçer; `<script>`, `<style>`, inline `on*=` olay işleyicileri, uzun `data:` URI'ler ve e-posta adresleri `sanitizeHtmlSnippet()` ile ayıklanır. Sunucudan dönen yanıt `parseAndValidateAIExplanation()` ile JSON şeması, `ruleId` eşleşmesi, karakter sınırları (`summary <= 150`, `detail <= 600`), yasak `%100 WCAG uyumlu` iddiası ve `<script>` / `javascript:` / `on*=` güvenlik kontrollerinden geçirilir; ihlal durumunda otomatik `source: "static"` açıklamaya düşülür.

### 1.2 Ölçüm Sonuçları (`docs/k3-eval-results.md`)
- `src/services/eval-set.test.ts` içinde 16 statik kuralın tamamı uzunluk, referans ve güvenlik doğrulamasından geçti.
- `jsdom` ortamında çalışan **12 DOM kuralında** (`image-alt`, `label`, `button-name`, `link-name`, `html-has-lang`, `document-title`, `frame-title`, `aria-required-attr`, `heading-order`, `region`, `list`, `meta-viewport`) gerçek `axe-core` ile önce/sonra testi koşuldu ve K3 çözüm örnekleri uygulandığında ihlallerin `> 0 → 0` seviyesine düştüğü doğrulandı.
- `src/services/report-export.test.tsx` içinde K2 ile birlikte `demo-inaccessible.html` üzerinde `buildExplanationMap()` önerilerinin uygulanıp `compareScanResults()` ile `image-alt` ve `label` bulgularının sıfırlandığı kanıtlandı.
- Güncel doğrulama toplamı: `npm run lint` (0 hata), `npm run build` (`tsc -b && vite build` başarılı), `npm test` (**13 test dosyası, 111/111 test geçti**).

### 1.3 Bilinen Sınırlamalar
- `color-contrast` ve `link-in-text-block` kuralları gerçek CSS/layout motoruna bağlı olduğundan `jsdom` yerine gerçek tarayıcıda ölçülür.
- `landmark-one-main` ve `page-has-heading-one` kuralları `axe-core`'un `jsdom` içindeki sayfa görünürlüğü/`innerText` kısıtı nedeniyle birim testte tetiklenmemiştir.
- **Canlı AI doğruluk sınırı:** 12 Aralık 2026 canlı site kontrolünde (`https://mstcmrozk.github.io/access-lab/`) Render `/api/explain` (Gemini) `image-alt` için `WCAG 2.1.1 (Non-text Content)` üretmiştir (`2.1.1` aslında Keyboard kriteridir; *Non-text Content* `1.1.1` / `wcag111` maddesidir). Bu gerçek bulgu `docs/ai-corrections.md` (#6) kaydına işlenmiş ve `src/services/ai-payload.ts` içine `hasMismatchedWcagRef()` koruması (`6985923`) eklenmiştir.

---

## 2. 10 Dakikalık Sunum Rehberi İçin K3 Konuşma Notları (`docs/presentation-guide-10min.md`)

### Bölüm 4 — YZ Geliştirme Metodolojisi ve Teknik Yönlendirme (`2:30 – 4:15`)
> **Konuşma metni (yaklaşık 45–50 saniye, K2 ile paylaşımlı bölüm):**  
> "Geliştirme sürecinde yapay zekâyı rastgele kod ürettirmek yerine **sözleşme güdümlü (contract-first)** bir akışla yönettik. İlk haftada K2'nin `ScanResult` ve benim K3 olarak hazırladığım `Explanation` JSON şemasını sabitledik; böylece 4 kişi birbirini beklemeden paralel geliştirdi.  
> AI kullanırken güvenlik ve doğruluk için sıkı sınırlar koyduk: `ai-payload.ts` içinde tam sayfa HTML'ini LLM'e göndermiyoruz, yalnızca en fazla 3 DOM düğümünü `<script>`, `on*=` ve e-postadan temizleyip yolluyoruz. Dönen JSON'da `%100 WCAG uyumlu` gibi sahte iddiaları ve `<script>` içeren önerileri reddedip statik açıklamaya düşüyoruz. Ayrıca AI'ın yanlış verdiği kuralları olduğu gibi kabul etmedik; örneğin CI Node.js sürüm hatası, demo `placeholder` yanılgısı ve canlı Gemini çıktısındaki `WCAG 2.1.1` madde kayması gibi gerçek hataları testlerle yakalayıp `docs/ai-corrections.md` dosyasına belgeledik. Şu an projede 13 test dosyasında 111 otomatik test, TypeScript build ve Oxlint her PR'da çalışıyor."

### Bölüm 6 — Bütçe ve Kaynaklar (`5:45 – 6:30`)
> **Konuşma metni (yaklaşık 40–45 saniye):**  
> "AccessLab tamamen **0 TL nakit bütçe** ile geliştirildi. Ön yüz GitHub Pages üzerinde, kod ve CI/CD süreçleri GitHub Actions üzerinde ücretsiz açık kaynak kotasıyla çalışıyor.  
> Açıklama katmanında ücretli bir AI aboneliğine bağımlı kalmamak için 16 kurallık çevrimdışı/statik WCAG 2.2 kataloğunu varsayılan güvenli temel olarak kurduk. Dış site taraması ve opsiyonel AI açıklaması için Render üzerindeki sunucu proxy'si (`/api/explain`) çalışmadığında, kota dolduğunda veya zaman aşımına uğradığında sistem çökmeden 5 saniye içinde otomatik olarak bu ücretsiz statik açıklamaya geri dönüyor. Tüm teknoloji yığınımız — React, TypeScript, Vite, axe-core, Vitest ve Playwright — tamamen açık kaynaklıdır."

---

## 3. Canlı Sunum Provası ve Rastgele Kod Anlatımı Özeti

### 3.1 AI API Kullanılamazsa Yerel Fallback Gösterimi
1. İstemci tarafında `createServerExplanationAdapter` (`src/services/ai-adapter.ts`), `VITE_AI_EXPLAIN_ENDPOINT` tanımlı değilse veya geçersizse ağ isteği atmadan `createStaticExplanationAdapter` ile `source: "static"` döndürür.
2. Uzak sunucu (`/api/explain`) zaman aşımına (`5000 ms`) uğrarsa, HTTP `429`/`503` dönerse veya şema dışına çıkarsa `parseAndValidateAIExplanation()` otomatik olarak `getFallbackExplanation()` çağırır; detay çekmecesinde kullanıcıya kesintisiz **"Statik açıklama"** gösterilir.

### 3.2 Rastgele Seçilebilecek Frontend / Tarama Fonksiyonu (2–3 Dakikalık Anlatım Provası)
- **`FindingsPanel` (`src/components/findings/findings-panel.tsx`):** `ScanResult` ve `explanations` haritasını alır. Önem derecesi seçimine göre `violations` dizisini filtreler; canlı sonuç sayacını `role="status"` ile ekran okuyucuya duyurur. "Detayları aç" düğmesine basıldığında sağdan açılan erişilebilir `Sheet` (dialog) içinde kural bilgilerini, K3 açıklama/düzeltme örneğini ve etkilenen DOM düğümlerinin `html` alanını `dangerouslySetInnerHTML` kullanmadan düz metin `<code>` olarak basar; `Escape` ile kapatıldığında odak açan düğmeye geri döner.
- **`scanDemoPage` (`src/services/scanner.ts`):** Önce `validateScanTarget()` ile yalnızca izinli same-origin demo yollarını kabul eder. Ardından sayfayı görünmez ve `aria-hidden="true"` bir `iframe` içinde yükler, `axe-core` çalıştırır, sonucu `mapAxeResultsToScanResult()` ile `ScanResult` sözleşmesine dönüştürür ve hata/zaman aşımı olsa bile `finally` bloğunda `iframe` öğesini DOM'dan temizler.
