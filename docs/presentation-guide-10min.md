# AccessLab — 10 Dakikalık Resmi Sunum Rehberi (8 Zorunlu Başlık)

> **14 Aralık güncellemesi:** Sekiz başlık ve 10 dakika sınırı geçerli; aşağıdaki teknik anlatımın bazı bölümleri eskidir. Canlı Render scan/explain doğrulandı; “backend/LLM yayınlanmadı” ifadeleri, 93 test ve 5sn AI timeout güncel değildir. Güncel main: 112 frontend/15 backend test, scan client 55sn, AI client 15sn. Toplam 0 TL harcama gerçek hesap kayıtlarından ekipçe teyit edilmelidir. T02 ve saat belgeleme teslim engeli değildir. [Güncel gereksinimler](current-requirements.md) ve [denetim](project-audit-2026-12-14.md) esas alınarak slaytlar güncellenmelidir.

**Proje:** AccessLab — Web Erişilebilirlik Analizi  
**Canlı Web Sitesi:** https://mstcmrozk.github.io/access-lab/  
**Ekip (Ön-Yüz Yazılım Geliştirme):**
- **K1 — Azra Meryem Akgün (`azraa369`):** UI/UX, Figma, React arayüzü, bulgu filtreleme/detay, rapor ekranı ve UI erişilebilirliği
- **K2 — Atakan Albayrak (`Atakan1910`):** `axe-core` tarama motoru, WCAG 2.2 kuralları, demo HTML sayfaları, veri normalizasyonu, JSON dışa aktarma ve otomatik testler
- **K3 — İsra Nur Dörma (`isranurdorma`):** Çevrimdışı (statik) kural açıklamaları, AI prompt/JSON şeması, payload temizleme ve değerlendirme
- **K4 — Mustafa Cumhur Özkaya (`mstcmrozk`):** Repo/CI/CD, GitHub Pages yayını, güvenli AI adaptörü, yerel Playwright tarama API’si ve güvenlik koordinasyonu

---

## Zaman Bütçesi Özeti (Toplam: En Fazla 10 Dakika)

| Zaman | Başlık | Konuşmacı (Öneri) |
| --- | --- | --- |
| `0:00 – 1:00` | 1. Fikir ve problem tanımı | K1 |
| `1:00 – 1:45` | 2. Hedef kitle ve pazar | K1 |
| `1:45 – 2:30` | 3. Farklılaşma | K2 |
| `2:30 – 4:15` | 4. YZ geliştirme metodolojisi ve teknik yönlendirme | K3 + K2 |
| `4:15 – 5:45` | 5. Karşılaşılan sorunlar, çözümler ve çözülemeyen kısıtlar | K2 + K4 |
| `5:45 – 6:30` | 6. Bütçe ve kaynaklar | K3 |
| `6:30 – 7:30` | 7. Ekip içi iş bölümü ve efor | K4 |
| `7:30 – 9:15` | **Canlı Demo** (Canlı URL + Sorunlu/Düzeltilmiş + JSON + Yerel Sunucu Notu) | K1 + K2 |
| `9:15 – 10:00` | 8. Gelecek vizyonu ve kapanış | K4 |

---

## 1. Fikir ve Problem Tanımı (`0:00 – 1:00`)

- **Problem:** Frontend geliştiricileri ve öğrenciler, geliştirme sırasında eksik `alt` metni, programatik etiketsiz form alanları ve yetersiz renk kontrastı gibi WCAG 2.2 erişilebilirlik hatalarını kolayca gözden kaçırır. Mevcut ham denetim araçları teknik ve dağınık çıktılar verir; yeni başlayan geliştiriciye *neden sorun olduğunu* ve *nasıl düzelteceğini* sade biçimde anlatmaz.
- **Fikir (AccessLab):** `axe-core` motoruyla gerçek otomatik erişilebilirlik taraması yapan, bulguları önem derecesine göre filtreleyip WCAG referanslı düzeltme örnekleriyle açıklayan, düzeltme sonrası tekrar tarama ve JSON rapor dışa aktarma sunan eğitim ve geliştirme amaçlı web uygulaması.

---

## 2. Hedef Kitle ve Pazar (`1:00 – 1:45`)

- **Birincil hedef kitle:** Yazılım/ön-yüz geliştirme öğrencileri, junior frontend geliştiriciler ve UI tasarımcıları.
- **İkincil hedef kitle:** Kendi ürünlerinde temel WCAG 2.2 AA uyumluluğunu hızlıca kontrol etmek isteyen küçük geliştirme ekipleri.
- **Kullanım ihtiyacı:** Kurulum ve ücretli abonelik gerektirmeden tarayıcıdan anında açılıp erişilebilirlik hatalarını uygulamalı öğreten, bulguyu düzeltip gerçekten kapandığını doğrulayabilen yalın bir araç.

---

## 3. Farklılaşma (`1:45 – 2:30`)

Benzer araçlardan ayrışan 4 temel mühendislik kararımız:
1. **Sahte "WCAG % uyumluluğu" yasağı:** Otomatik tarayıcılar WCAG kriterlerinin tamamını ölçemez. AccessLab kesinlikle otomatik bir uyumluluk yüzdesi uydurmaz; sıfır otomatik ihlalde bile klavye, odak ve ekran okuyucu için sabit WCAG 2.2 manuel kontrol listesini ve `axe-core`’un kesin karar veremediği `incomplete` kuralları (`buildManualChecksRequired`) açıkça gösterir.
2. **İhlal kuralı ve etkilenen öğe ayrımı:** `violationRuleCount` ile `affectedNodeCount` ayrı raporlanır (ör. Sorunlu Demo’da 3 kural ihlaline karşılık 4 etkilenen DOM öğesi).
3. **Sıfır maliyetli çevrimdışı açıklama + güvenli opsiyonel AI mimarisi:** Ücretli LLM API olmadan da tüm temel kurallar yerel WCAG 2.2 rehberiyle çalışır; uzak AI proxy bağlanırsa 5 sn timeout, şema doğrulama ve otomatik `static` fallback devrededir.
4. **Önce/sonra doğrulanabilir düzeltme döngüsü:** K3’ün önerdiği düzeltme uygulandıktan sonra tekrar tarama (`compareScanResults`) ile bulguların gerçekten kaybolduğu ölçülebilir biçimde kanıtlanır.

---

## 4. YZ Geliştirme Metodolojisi ve Teknik Yönlendirme (`2:30 – 4:15`)

- **Kullanılan YZ teknikleri ve iş akışları:**
  - Kural ve şema güdümlü (contract-first) geliştirme: İlk haftada ortak `ScanResult` (`src/types/scan.ts`) ve `Explanation` (`docs/explanation-schema.md`) sözleşmeleri sabitlendi; tüm ekip ve ajanlar bu sözleşmeye bağlı kalarak paralel çalıştı.
  - Adım adım onaylı (iki turlu öneri → onay → uygulama → doğrulama) agentic geliştirme akışı, rol bazlı çalışma kuralları, PR şablonları ve her haftanın sonunda başka bir ekip üyesinin fonksiyonunu sözlü savunma provası.
- **Çoklu model ve araç kullanımı (neden tek model değil?):**
  - **Antigravity (Gemini ve Claude modelleri):** K2 tarama motoru, normalizasyon, güvenlik testleri, JSON dışa aktarma; K3 kural açıklamaları ve şema; K4 AI güvenlik adaptörü, CI/Pages ve entegrasyon.
  - **ChatGPT / Codex:** K1 UI bileşenleri, erişilebilir bulgu paneli, rapor ekranı, görsel sistem yenilemesi ve erişilebilirlik incelemesi.
  - Görev türüne göre (UI/UX tasarımı vs. TypeScript motor/test/güvenlik) farklı araçlardan yararlanılıp tüm çıktılar ortak `oxlint`, `tsc -b` ve `vitest` kapısından geçirildi (`docs/ai-usage.md`).
- **Kritik mimari kararlarda YZ yönlendirmesi:**
  - Same-origin demo kapsamı, `dangerouslySetInnerHTML` yasağı (`<code>` metin gösterimi), `sanitizeHelpUrl()` protokol filtresi, tarayıcıda gizli API anahtarı (`VITE_*KEY`) yasağı ve Node.js 24 CI standardı ekip kurallarıyla zorunlu tutuldu.
- **Üretilen kodun doğrulanması:**
  - Yerelde ve GitHub Actions CI’da (`build-and-test` ve `Scanner API unit tests`): `npm run lint` (0 hata), `npm run build` (`tsc -b && vite build`), **12 test dosyasında 93/93 Vitest testi** (`T01`, `T03`, `T04`, `T05`, `T06`, `T07`, `T08` + güvenlik + JSON export) ve `https://mstcmrozk.github.io/access-lab/` üzerinde gerçek tarayıcı doğrulaması.

---

## 5. Karşılaşılan Sorunlar, Çözümler ve Çözülemeyen Kısıtlar (`4:15 – 5:45`)

### Aşılan 3 Gerçek YZ Hatası ve Teknik Engel (`docs/ai-corrections.md`)
1. **CI Node.js 20 / jsdom uyumsuzluğu (`ecaea71`):** Yerelde Node 24 ile geçen `jsdom` testleri GitHub Actions Node 20’de patladı → CI ve `README` Node.js 24 + `npm ci` standardına geçirildi.
2. **Demo HTML `placeholder` yüzünden `label` kuralının atlanması (`dad169b`):** 1. Hafta’da YZ ile yazılan sorunlu demo `<input>` alanındaki `placeholder`, `axe-core`’da `non-empty-placeholder` kontrolünden geçtiği için canlı taramada 3 yerine 2 kategori yakalandı → `placeholder` kaldırıldı ve hem `T04` testinde hem canlı sitede **3 kural / 4 öğe** (`image-alt`, `label`, `color-contrast`) kanıtlandı.
3. **Testlerde `node:fs` tip hatası ve `jsdom` iframe `contentDocument` (`dad169b`):** `tsconfig.app.json` yalnızca `vite/client` içerdiği için `node:fs` derlemesi kırıldı ve `jsdom` harici `iframe.src` yüklemedi → Vite `?raw` import’u ve `document.implementation.createHTMLDocument` ile kök nedeninden çözüldü.

### Çözülemeyen / Kapsam Dışı Kısıtlar ve Teknik Gerekçeleri (Dürüst Beyan)
- **Canlı harici URL backend barındırma kısıtı:** GitHub Pages yalnızca statik dosya sunar; Node.js/Playwright tarayıcı sunucusu çalıştıramaz. Repoda SSRF korumalı yerel Playwright tarama API’si (`server/`) hazırlanmıştır; ancak ücretsiz sürekli çalışan Chromium konteyner barındırma/bellek maliyeti ve SSRF/DNS-rebinding güvenlik yüzeyi nedeniyle kamuya açık canlı backend henüz yayınlanmamıştır.
- **Otomatik erişilebilirlik sınırı:** `axe-core` yalnızca programatik olarak tespit edilebilen kuralları ölçer; anlamlı alternatif metin kalitesi ve ekran okuyucu deneyimi manuel test gerektirir.
- **Ücretli canlı LLM API kısıtı:** Sıfır bütçeli öğrenci projesi olduğu için canlı LLM anahtarı dağıtılmamıştır; çevrimdışı statik rehber varsayılandır.
- **Teslim öncesi açık ekip kalemleri:** K1’in AI kullanmadan yazacağı bağımsız `T02` testi, gerçek NVDA/Narrator ekran okuyucu kaydı ve dersin 42. bölüm güvenlik prompt’u (tam metin gelince) ayrıca tamamlanacaktır.

---

## 6. Bütçe ve Kaynaklar (`5:45 – 6:30`)

- **Toplam harcanan nakit bütçe:** **0 TL** (tamamen açık kaynak ve ücretsiz katmanlar).
- **Kullanılan ücretsiz altyapı ve araçlar:**
  - Barındırma ve CI/CD: GitHub Public Repo, GitHub Pages, GitHub Actions (ücretsiz eğitim/public kotası).
  - Yazılım yığını: React 19, TypeScript, Vite, Tailwind CSS, shadcn/Base UI, `axe-core`, Vitest, Testing Library, Oxlint, yerel `server/` için Playwright (açık kaynak).
  - Açıklama katmanı: Sıfır API maliyetli yerel WCAG 2.2 statik kural rehberi (`src/data/static-explanations.ts`).

---

## 7. Ekip İçi İş Bölümü ve Canlı Demo (`6:30 – 9:15`)

- **Efor ve iş bölümü (4 kişi × ≥ 8 saat, toplam 35+ anlamlı PR):**
  - **Azra Meryem Akgün (K1):** Dashboard yerleşimi, responsive sidebar, önem filtresi, erişilebilir detay paneli, rapor görünümü, koyu görsel tema ve erişilebilirlik iyileştirmeleri.
  - **Atakan Albayrak (K2):** `ScanResult` sözleşmesi, kontrollü demo HTML sayfaları, `axe-core` normalizasyon/güvenlik sağlamlaştırması, fixture seti, `T01`/`T04`/`T05` testleri, JSON dışa aktarma, `compareScanResults`, SSRF/kapsam güvenlik testleri ve belgeleri.
  - **İsra Nur Dörma (K3):** WCAG 2.2 statik açıklama kataloğu, `Explanation` şeması, AI yük temizleyici (`ai-payload.ts`), değerlendirme seti ve AI kayıt koordinasyonu.
  - **Mustafa Cumhur Özkaya (K4):** Repo/CI/CD ve GitHub Pages dağıtımı, `useScan` entegrasyonu, güvenli AI proxy adaptörü (`ai-adapter.ts`), `T03`/`T07` E2E testleri, `npm audit` düzeltmesi ve yerel Playwright tarama API’si (`server/`).
- **Canlı Demo Akışı (`7:30 – 9:15` — https://mstcmrozk.github.io/access-lab/):**
  1. **Sorunlu Demo Sayfası** taranır → **3 kural / 4 öğe** (`image-alt`, `label`, `color-contrast`) ve önem filtresi + detay paneli (düz metin HTML + statik WCAG çözümü) gösterilir.
  2. **Raporlar** bölümünde **JSON İndir** ve **Tekrar Tara** gösterilir.
  3. **Düzeltilmiş Demo Sayfası** taranır → **0 otomatik ihlal** ama **6 manuel WCAG 2.2 kontrol maddesinin korunduğu** vurgulanır.
  4. **AccessLab Hakkında** bölümünde tüm ekip üyelerinin Ad, Soyad ve Bölüm künyesi gösterilir. *(İsteğe bağlı olarak yerelde `server/` çalışıyorsa canlı bir harici URL taraması da gösterilebilir.)*

---

## 8. Gelecek Vizyonu (`9:15 – 10:00`)

1. **İzole bulut tarama sunucusu:** `server/` içindeki Playwright + SSRF korumalı API’nin izole konteyner (egress firewall + rate limit) ile canlıya alınıp kamuya açık URL’lerin güvenli taranması.
2. **Kalıcı tarama geçmişi ve karşılaştırma veritabanı:** Zaman içinde erişilebilirlik regresyonlarını takip eden proje bazlı tarama geçmişi.
3. **Opsiyonel sunucu taraflı AI açıklaması:** Mevcut `ai-adapter.ts` sözleşmesine bağlı, anahtarı sunucuda tutulan bağlama özel kod düzeltme önerileri.
4. **PDF / CI entegrasyon raporları:** Geliştirme ekiplerinin PR aşamasında kullanabileceği paylaşılabilir PDF rapor ve GitHub Action çıktısı.
