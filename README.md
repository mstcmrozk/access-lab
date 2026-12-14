# AccessLab — Web Erişilebilirlik Analizi

React, TypeScript, Vite ve **axe-core** kullanılarak geliştirilen, kontrollü demo sayfalarındaki erişilebilirlik bulgularını incelemeye yarayan dört kişilik öğrenci projesi.

> **Kapsam:** Kontrollü iki demo sayfası (`/demos/demo-inaccessible.html` ve `/demos/demo-accessible.html`) doğrudan tarayıcı içinde çalışır; harici herkese açık `https://` web siteleri ise Render üzerinde barındırılan Node.js + Playwright + `axe-core` sunucusu (`server/`) üzerinden analiz edilir. Otomatik taramada sıfır ihlal bulunması, **tam WCAG uyumluluğu garantisi değildir**; manuel kontroller gereklidir.

## Ekip

| Rol | GitHub | Sorumluluk |
| --- | --- | --- |
| K1 | [azraa369](https://github.com/azraa369) | UI/UX, React arayüzü, bulgular ve raporlar |
| K2 | [Atakan1910](https://github.com/Atakan1910) | axe-core tarama, WCAG, örnek sayfalar ve testler |
| K3 | [isranurdorma](https://github.com/isranurdorma) | Statik açıklamalar, AI prompt/şema ve değerlendirme |
| K4 | [mstcmrozk](https://github.com/mstcmrozk) | Entegrasyon, güvenlik, CI ve yayın koordinasyonu |

## Özellikler

- **Demo ve canlı URL taraması:** Sorunlu/düzeltilmiş HTML demo sayfaları doğrudan tarayıcıda; herkese açık `https://` web siteleri ise SSRF/özel-IP korumalı backend (`POST /api/scan`) üzerinden taranır.
- **Bulgu analizi:** Önem derecesine göre filtre, etkilenmiş HTML öğeleri, kural açıklaması, WCAG etiketleri ve erişilebilir detay paneli.
- **Çözüm açıklamaları ve AI proxy:** Sunucu tarafında Gemini API (`POST /api/explain`) ile Türkçe çözüm açıklaması üretilir; API erişilemez veya yapılandırılmamışsa ücretsiz çevrimdışı/statik açıklama katmanına (`source: "static"`) düşer.
- **Güvenli AI adaptörü:** İstemci paketine gizli API anahtarı (`VITE_*KEY`) konmaz; zaman aşımı ve şema doğrulaması uygulanır.
- **Tarama raporu ve JSON dışa aktarma:** Son başarılı taramanın bulguları, önem dağılımı ve manuel kontrol alanları; aynı hedefi yeniden tarama ve **JSON İndir** ile sonucu dışa aktarma.
- **Erişilebilir arayüz:** Klavye erişimine yönelik bileşenler, durum mesajları ve responsive sidebar. Gerçek ekran okuyucu kullanıcı testi ayrıca doğrulanmalıdır.

## Kurulum ve çalıştırma

**Gereksinim:** Node.js **24** ve npm. CI da Node.js 24 kullanır.

```bash
git clone https://github.com/mstcmrozk/access-lab.git
cd access-lab
npm ci
npm run dev
```

Vite'ın terminalde gösterdiği yerel adresi tarayıcıda açın (genellikle `http://localhost:5173`).

1. **Sorunlu Demo Sayfası** düğmesine tıklayıp taramayı başlatın.
2. **Bulgular** alanında önem filtresini ve **Detayları aç** düğmesini kullanın.
3. **Raporlar** alanında son başarılı taramanın özetini inceleyin; **Tekrar Tara** ile aynı hedefi yeniden tarayın.
4. **Düzeltilmiş Demo Sayfası** ile karşılaştırın; sıfır otomatik ihlalin manuel doğrulama gereksinimini ortadan kaldırmadığını unutmayın.

Demo sayfaları her ortamda doğrudan çalışır. Dış web sitelerini analiz etmek için ayrıca `server/` sunucusunun çalıştırılması ve `VITE_SCAN_API_URL` adresinin ayarlanması gerekir (canlı yayında GitHub Actions `SCAN_API_URL` ve `AI_EXPLAIN_URL` değişkenleriyle bağlıdır).

## Geliştirme komutları

| Komut | Amaç |
| --- | --- |
| `npm run dev` | Yerel geliştirme sunucusu |
| `npm run lint` | Oxlint statik kontrolü |
| `npm run build` | TypeScript denetimi ve Vite üretim paketi |
| `npm test` | Vitest otomatik testleri |
| `npm run test:watch` | Testleri izleme modunda çalıştırma |
| `npm run preview` | Üretim paketini yerel görüntüleme |

`.github/workflows/ci.yml` her `main` push'unda ve `main` hedefli PR'da Node.js 24 ile `npm ci`, lint, build ve test adımlarını çalıştırır.

## Mimari ve dosyalar

| Konum | Görevi |
| --- | --- |
| `src/App.tsx` | Ana arayüz, demo seçimi ve tarama akışı |
| `src/services/scanner.ts` | axe-core tarama ve sonuç normalizasyonu |
| `src/services/report-export.ts` | JSON rapor dışa aktarma ve önce/sonra fark karşılaştırması |
| `src/services/demo-targets.ts` | İzin verilen demo hedefleri ve manuel kontrol listesi |
| `src/fixtures/scan-fixtures.ts` | Boş, hata ve çoklu öğe tarama fixture verileri |
| `src/hooks/use-scan.ts` | Tarama durumu ve son başarılı sonuç |
| `src/types/scan.ts` | Paylaşılan `ScanResult` veri sözleşmesi |
| `src/components/findings/` | Filtre, bulgu tablosu ve detay paneli |
| `src/components/reports/` | Rapor ve yeniden tarama görünümü |
| `src/services/explanation.ts` | Statik açıklamalar/fallback |
| `src/services/ai-adapter.ts` | Opsiyonel güvenli AI proxy adaptörü |
| `public/demos/` | Kontrollü HTML test hedefleri |

## Tarama mantığı (K2)

1. **Hedef doğrulama:** `validateScanTarget()` yalnızca aynı kökendeki izinli iki demo yolunu (`/demos/demo-inaccessible.html` ve `/demos/demo-accessible.html`) kabul eder; üçüncü parti URL, yol geçişi (`../`), dahili IP ve güvensiz protokoller (`javascript:`, `data:`, `file:`) reddedilir.
2. **İzole iframe ve `axe-core` yürütme:** `scanDemoPage()`, demo HTML sayfasını görünmez bir same-origin `iframe` içinde yükleyip `axe-core` çalıştırır; zaman aşımı veya hata durumunda dahi `finally` bloğunda `iframe` öğesini DOM’dan temizler.
3. **Veri normalizasyonu:** `mapAxeResultsToScanResult()`, ham `axe` çıktısını ortak `ScanResult` sözleşmesine dönüştürür. İhlalleri önem derecesine göre sıralar (`sortViolationsByImpact`), yalnızca güvenli `http:`/`https:` yardım bağlantılarını korur (`sanitizeHelpUrl`), **ihlal kuralı sayısı (`violationRuleCount`) ile etkilenen öğe sayısını (`affectedNodeCount`) ayrı tutar** ve otomatik bir "WCAG uyumluluk yüzdesi" kesinlikle hesaplamaz.
4. **Manuel kontrol ve rapor dışa aktarma:** `buildManualChecksRequired()`, sabit WCAG 2.2 manuel kontrol başlıklarının yanına `axe-core`’un kesin karar veremediği `incomplete` kuralları da tekilleştirerek ekler. `report-export.ts`, sonucu güvenli dosya adıyla JSON olarak dışa aktarır ve `compareScanResults()` ile tekrar tarama sonrası kapanan kuralları ölçer.
5. **Bilinen teknik sınırlamalar:** Vitest `jsdom` ortamında gerçek canvas/layout motoru bulunmadığından `color-contrast` kuralı yalnızca gerçek tarayıcı taramasında ölçülür; DOM kuralları (`image-alt`, `label` vb.) hem yerelde hem CI’da gerçek `axe-core` ile doğrulanır. Sıfır otomatik bulgu tam WCAG 2.2 uyumluluğu anlamına gelmez; klavye, odak sırası ve ekran okuyucu doğrulaması manuel yapılmalıdır.

## Kapsam sınırları

- Rapor **yalnızca açık oturumdaki son başarılı taramayı** gösterir; sayfa yenilenince kalıcı geçmiş korunmaz.
- PDF dışa aktarma bu sürümde yoktur; son başarılı tarama sonucu **JSON İndir** ile indirilebilir.
- Dış site taraması için yerel ağ / özel IP hedefleri hem istemcide hem sunucuda engellenir; kimlik doğrulama gerektiren kapalı sayfalar taranmaz.
- Taramada manuel değerlendirme gerektiren WCAG alanları ayrı listelenir.
- HTML örnekleri güvenlik için kod/metin olarak gösterilir, çalıştırılmaz.

## AI kullanımı, doğrulama ve dokümantasyon

- [AI kullanım kaydı](docs/ai-usage.md)
- [Üç gerçek AI hatası ve düzeltmesi](docs/ai-corrections.md)
- [K1 bulgu ve detay ekranı](docs/frontend-findings.md)
- [Tarama entegrasyonu](docs/frontend-scan-integration.md)
- [Rapor ve tekrar tarama](docs/frontend-reports.md)
- [AI prompt ve şema](docs/ai-prompt-and-schema.md)
- [K3 değerlendirme sonuçları (16 kural)](docs/k3-eval-results.md)
- [K3 6. hafta rapor katkısı ve sunum notları](docs/k3-week6-report-and-notes.md)
- [Güvenlik ve maliyet kararı](docs/ai-cost-and-security-decision.md)
- [Otomatik ve manuel WCAG testleri](docs/wcag-auto-vs-manual.md)
- [Genel test planı (8 senaryo)](docs/test-plan.md)
- [K1 5. hafta erişilebilirlik test planı (PR #26)](docs/k1-week5-a11y-review.md)
- [İki sayfalık proje sonuç raporu taslağı](docs/final-report-draft.md)
- [K1 6. hafta sunum notları](docs/k1-week6-presentation-notes.md)
- [Yayın ve teslim kontrolü](docs/release-checklist.md)
- [GitHub Pages yayın kılavuzu](docs/pages-deployment.md)
- [Güvenlik incelemesi (Hafta 5)](docs/security-review.md)
- [K2 tarama güvenliği, SSRF riskleri ve sunum notu (Hafta 5)](docs/k2-week5-security-and-scope.md)
- [K2 teknik analiz ve test sonuçları rapor katkısı (Hafta 6)](docs/k2-week6-technical-report.md)
- [10 dakikalık resmi sunum rehberi (8 zorunlu başlık)](docs/presentation-guide-10min.md)

**Güncel yönerge notu (14 Aralık 2026):** Mevcut otomatik testlerin önemli bölümü AI yardımıyla hazırlanmıştır. Eski plandaki bağımsız T02 testi yapılmamıştır; K1'in paylaştığı son resmi yönergede AI'sız test zorunluluğu bulunmadığı için teslim engeli sayılmaz. [Güncel gereksinimler](docs/current-requirements.md) ve [kanıtlı proje denetimi](docs/project-audit-2026-12-14.md) eski haftalık belgelerden sonraki durumu açıklar.

## Branch ve PR kuralları

- `main` üzerinde doğrudan geliştirme yapmayın; güncel `main`'den görev bazlı branch açın.
- PR açmadan önce mümkünse `npm run lint`, `npm run build` ve `npm test` çalıştırın.
- PR en az bir ekip arkadaşı tarafından incelensin; GitHub Actions sonucu başarılı olmadan merge etmeyin.

## Yayın durumu

- **Canlı Web Uygulaması:** https://mstcmrozk.github.io/access-lab/ (GitHub Pages üzerinde yayında)
- **Canlı Tarama ve AI API Sunucusu:** https://access-lab-api.onrender.com (Render üzerinde Docker ile yayında; `/api/scan` ve `/api/explain` uçları 12 Aralık 2026 tarihinde canlı olarak doğrulandı)
- **Otomatik Dağıtım:** [deploy-pages.yml](.github/workflows/deploy-pages.yml) `main` dalındaki her değişiklikte lint, test, build ve GitHub Pages yayınını çalıştırır.

Plan ve kontroller için [yayın kontrol listesine](docs/release-checklist.md) ve [güvenlik incelemesine](docs/security-review.md) bakın.
