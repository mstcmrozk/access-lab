# AccessLab — Web Erişilebilirlik Analizi

React, TypeScript, Vite ve **axe-core** kullanılarak geliştirilen, kontrollü demo sayfalarındaki erişilebilirlik bulgularını incelemeye yarayan dört kişilik öğrenci projesi.

> **Kapsam:** Bu sürüm genel amaçlı bir URL tarayıcısı değildir. Güvenlik ve aynı köken (same-origin) sınırı gereği yalnızca projeyle birlikte gelen iki kontrollü demo sayfasını tarar. Otomatik taramada sıfır ihlal bulunması, **tam WCAG uyumluluğu garantisi değildir**; manuel kontroller gereklidir.

## Ekip

| Rol | GitHub | Sorumluluk |
| --- | --- | --- |
| K1 | [azraa369](https://github.com/azraa369) | UI/UX, React arayüzü, bulgular ve raporlar |
| K2 | [Atakan1910](https://github.com/Atakan1910) | axe-core tarama, WCAG, örnek sayfalar ve testler |
| K3 | [isranurdorma](https://github.com/isranurdorma) | Statik açıklamalar, AI prompt/şema ve değerlendirme |
| K4 | [mstcmrozk](https://github.com/mstcmrozk) | Entegrasyon, güvenlik, CI ve yayın koordinasyonu |

## Özellikler

- **Demo taraması:** Sorunlu ve düzeltilmiş HTML demo sayfaları; tarama sırasında yüklenme, sonuç, hata ve tekrar deneme durumları.
- **Bulgu analizi:** Önem derecesine göre filtre, etkilenmiş HTML öğeleri, kural açıklaması, WCAG etiketleri ve erişilebilir detay paneli.
- **Çözüm açıklamaları:** Varsayılan olarak ücretsiz ve çevrimdışı/statik açıklama katmanı. Bilinmeyen kurallarda temkinli açıklama.
- **Güvenli AI adaptörü:** Opsiyonel sunucu proxy entegrasyonuna uygun arayüz ve timeout/fallback davranışı; **bu repo tek başına canlı bir LLM servisi sunmaz**.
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

İzin verilen hedefler:
- `/demos/demo-inaccessible.html`
- `/demos/demo-accessible.html`

Dış siteler, rastgele URL'ler ve üçüncü parti alan adları bu sürümde taranamaz.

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
| `src/services/demo-targets.ts` | İzin verilen demo hedefleri ve manuel kontrol listesi |
| `src/hooks/use-scan.ts` | Tarama durumu ve son başarılı sonuç |
| `src/types/scan.ts` | Paylaşılan `ScanResult` veri sözleşmesi |
| `src/components/findings/` | Filtre, bulgu tablosu ve detay paneli |
| `src/components/reports/` | Rapor ve yeniden tarama görünümü |
| `src/services/explanation.ts` | Statik açıklamalar/fallback |
| `src/services/ai-adapter.ts` | Opsiyonel güvenli AI proxy adaptörü |
| `public/demos/` | Kontrollü HTML test hedefleri |

## Kapsam sınırları

- Rapor **yalnızca açık oturumdaki son başarılı taramayı** gösterir; sayfa yenilenince kalıcı geçmiş korunmaz.
- PDF dışa aktarma bu sürümde yoktur; son başarılı tarama sonucu **JSON İndir** ile indirilebilir.
- Varsayılan açıklamalar statiktir; canlı ücretli AI API veya sunucu proxy'si hazır/deploy edilmiş kabul edilmez.
- Taramada manuel değerlendirme gerektiren WCAG alanları ayrı listelenir.
- HTML örnekleri güvenlik için kod/metin olarak gösterilir, çalıştırılmaz.

## AI kullanımı, doğrulama ve dokümantasyon

- [AI kullanım kaydı](docs/ai-usage.md)
- [Üç gerçek AI hatası ve düzeltmesi](docs/ai-corrections.md)
- [K1 bulgu ve detay ekranı](docs/frontend-findings.md)
- [Tarama entegrasyonu](docs/frontend-scan-integration.md)
- [Rapor ve tekrar tarama](docs/frontend-reports.md)
- [AI prompt ve şema](docs/ai-prompt-and-schema.md)
- [Güvenlik ve maliyet kararı](docs/ai-cost-and-security-decision.md)
- [Otomatik ve manuel WCAG testleri](docs/wcag-auto-vs-manual.md)
- [Genel test planı (8 senaryo)](docs/test-plan.md)
- [K1 5. hafta erişilebilirlik test planı (PR #26)](docs/k1-week5-a11y-review.md)
- [İki sayfalık proje sonuç raporu taslağı](docs/final-report-draft.md)
- [K1 6. hafta sunum notları](docs/k1-week6-presentation-notes.md)
- [Yayın ve teslim kontrolü](docs/release-checklist.md)
- [GitHub Pages yayın kılavuzu](docs/pages-deployment.md)
- [Güvenlik incelemesi (Hafta 5)](docs/security-review.md)

**Ödev koşulu notu:** Mevcut otomatik testlerin önemli bölümü AI yardımıyla hazırlanmıştır. AI **kullanılmadan** yazılması gereken en az bir test, onu yazan ekip üyesi tarafından bağımsız olarak hazırlanmalı ve kanıtıyla belgelenmelidir. AI tarafından yazılan test bu koşula dahil edilmemelidir.

## Branch ve PR kuralları

- `main` üzerinde doğrudan geliştirme yapmayın; güncel `main`'den görev bazlı branch açın.
- PR açmadan önce mümkünse `npm run lint`, `npm run build` ve `npm test` çalıştırın.
- PR en az bir ekip arkadaşı tarafından incelensin; GitHub Actions sonucu başarılı olmadan merge etmeyin.

## Yayın durumu

- **Canlı Demo URL:** https://mstcmrozk.github.io/access-lab/ (7 Aralık 2026 tarihinde GitHub Pages üzerinden yayınlandı ve canlı tarayıcıda doğrulandı)
- **Otomatik Dağıtım:** [deploy-pages.yml](.github/workflows/deploy-pages.yml) `main` dalındaki her değişiklikte lint, test, build ve GitHub Pages yayınını çalıştırır.

Plan ve kontroller için [yayın kontrol listesine](docs/release-checklist.md) ve [güvenlik incelemesine](docs/security-review.md) bakın.
