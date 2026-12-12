# Hafta 5 — Güvenlik İncelemesi ve Canlı Yayın Doğrulaması

**Sorumlu:** K4 (`mstcmrozk`)  
**Canlı Web URL:** https://mstcmrozk.github.io/access-lab/  
**Canlı Backend API:** https://access-lab-api.onrender.com  
**Tarih:** 7 Aralık 2026 *(Güncelleme: 12 Aralık 2026 — canlı Render backend, Gemini proxy ve S1–S8 tam güvenlik denetimi)*

---

## 1. Teknik Güvenlik İncelemesi Tablosu (İstemci + Canlı Backend)

| # | Kategori | Güvenlik Bulgusu / Risk | Etki | Uygulanan Düzeltme ve Kontrol | Doğrulama Kanıtı |
|---|----------|-------------------------|------|-------------------------------|------------------|
| **S1** | Bağımlılık (`npm audit`) | Ön yüzde `cross-spawn` (7.0.0–7.1.0, **Kritik**) ve `minimatch` ReDoS (**Orta**); ayrıca `server/` paket bağımlılıkları denetlendi. | Build/geliştirme veya sunucu ortamında bilinen CVE açıkları. | Root projede `npm audit fix` ile `package-lock.json` güncellendi; `server/` bağımlılıkları doğrulandı. | `npm audit` (root) → **0 vulnerabilities**, `npm audit` (`server/`) → **0 vulnerabilities**. |
| **S2** | Gizli Anahtar ve Ortam Değişkenleri | İstemci kaynak kodunda (`src/`) veya `VITE_*` değişkenlerinde API anahtarı / gizli token sızma riski. | Tarayıcı bundle'ından API anahtarının çalınması ve yetkisiz kullanım. | `GEMINI_API_KEY` yalnızca Render sunucu ortamında tutulur (`server/src/explain.mjs`, `x-goog-api-key` başlığı). İstemci tarafında `VITE_*KEY/SECRET/TOKEN/PASSWORD` yasaktır; yalnızca herkese açık proxy adresleri (`SCAN_API_URL`, `AI_EXPLAIN_URL`) kullanılır. | `src/services/ai-adapter.test.ts` içindeki gizli anahtar taraması (0 eşleşme); `GET /health` yalnızca `aiConfigured: true/false` döner. |
| **S3** | XSS ve Güvenilmeyen DOM / AI Çıktısı | Taranan sitelerdeki `AffectedNode.html`, `failureSummary` veya AI `fixExample` alanlarının DOM'a çalıştırılabilir HTML olarak basılması. | Zararlı `<script>`, `onerror=` veya `javascript:` bağlantılarının tarayıcıda çalışması. | `findings-panel.tsx` ve `scan-report.tsx` ham HTML'i yalnızca `<code>` bloğunda düz metin olarak gösterir (`dangerouslySetInnerHTML` yok). `ai-payload.ts` içindeki `UNSAFE_FIX_EXAMPLE_PATTERN` `<script>`, `on*=`, `javascript:` içeren AI yanıtlarını reddeder. | `App.test.tsx`, `findings-panel.test.tsx` (`window.__xss` tetiklenmedi) ve `explanation.test.ts` geçti. |
| **S4** | SSRF, Hedef Doğrulama ve Bağlantı Güvenliği | Harici URL taraması (`POST /api/scan`) veya `helpUrl` üzerinden yerel ağa (`127.0.0.1`, `169.254.169.254`, özel IP'ler) ya da tehlikeli protokollere erişim riski. | Sunucu taraflı istek sahteciliği (SSRF), yerel/metadata erişimi veya açık yönlendirme. | Demo taraması `validateScanTarget()` ile same-origin sınırındadır (`T03`). Canlı backend (`server/src/scanner.mjs` ve `security.mjs`) `normalizePublicUrl()` + `assertPublicDns()` ile tüm DNS kayıtlarını kontrol eder, alt kaynak/yönlendirmeleri orijinal host ailesiyle sınırlar, `serviceWorkers: "block"` ve `acceptDownloads: false` uygular. `sanitizeHelpUrl()` yalnızca `http:`/`https:` izin verir. | `T03`, `scanner-security.test.ts` (6), `scan-target.test.ts` (7) ve `server/tests/security.test.mjs` (5) geçti. *(Kalıntı risk: `EGRESS_FIREWALL_VERIFIED` notu gereği tam izolasyon için ağ çıkış güvenlik duvarı gerekir.)* |
| **S5** | AI Prompt Enjeksiyonu, Şema ve WCAG Doğrulama | Güvenilmeyen sayfa içeriğinin LLM prompt'unu yönlendirmesi, bozuk JSON dönmesi veya modelin yanlış WCAG maddesi / sahte `%100 uyumlu` iddiası üretmesi. | Yanıltıcı WCAG bilgisi, bozuk veri veya UI hatası. | İstemcide `sanitizeViolationForAI()`, `FORBIDDEN_COMPLIANCE_CLAIM_PATTERN`, `hasMismatchedWcagRef()`; sunucuda `validateExplainPayload()` ve `validateAIExplanationOutput()` (`MAX_SUMMARY_LENGTH=150`, `MAX_DETAIL_LENGTH=600`). Hata/timeout/ihlalde `source: "static"` fallback'e düşer. | `explanation.test.ts`, `ai-adapter.test.ts` (11) ve `server/tests/explain.test.mjs` (5) geçti. |
| **S6** | CORS ve İstek Kökeni Kısıtı | Tarama ve AI proxy uçlarının (`/api/scan`, `/api/explain`) yetkisiz üçüncü parti web sitelerinden çağrılması. | Başka sitelerin sunucu kotasını tüketmesi veya proxy'yi suistimal etmesi. | `server/src/server.mjs` gelen `Origin` başlığını `CORS_ORIGIN` (`https://mstcmrozk.github.io`) ile birebir karşılaştırır; eşleşmeyen origin'lere `403 Origin is not permitted` ve `Vary: Origin` döner. | `server/tests/http.test.mjs` (`rejects disallowed origins before scanning`) geçti. |
| **S7** | DoS, Rate Limit ve Gövde Boyutu Sınırı | Yüksek boyutlu JSON yükleri veya art arda Playwright/Gemini istekleriyle servisin kilitlenmesi. | Bellek tükenmesi, servis kesintisi veya API kota aşımı. | `MAX_BODY = 8192` bayt (`413 Payload too large`), eşzamanlı tek tarama kilidi (`activeScans >= 1` -> `429`), IP başına dakikada `6` tarama / `24` AI açıklaması sınırı ve istemci timeout'u (`45 sn` scan, `15 sn` explain) uygulanır. Yanıtlarda `X-Content-Type-Options: nosniff` ve `Cache-Control: no-store` bulunur. | `server/tests/http.test.mjs` doğrulama testleri ve `scan-target.test.ts` timeout testi geçti. |
| **S8** | Taşıma Güvenliği (HTTPS) ve Kapsam Dürüstlüğü | Üretimde güvensiz `http://` API uçlarının kullanılması veya otomatik taramanın tam WCAG uyumu gibi sunulması. | Ağ dinleme (MITM) riski veya kullanıcıya hatalı uyumluluk beyanı. | `scan-target.ts` ve `ai-adapter.ts` üretimde yalnızca `https://` uçlarına izin verir (`localhost`/`127.0.0.1` hariç). UI ve JSON raporu otomatik taramanın WCAG yüzdesi üretmediğini ve manuel kontrol gerektiğini açıkça gösterir. | `scan-target.test.ts`, `ai-adapter.test.ts` ve `report-export.test.tsx` (10) geçti. |

---

## 2. 42. Bölüm Güvenlik İncelemesi Durumu ve Tam Denetim Özeti

- **Durum:** ⚠️ **42. Bölüm Prompt Metnine Erişilemedi — Kapsamlı Bağımsız Güvenlik Denetimi Uygulandı**
- **Dürüstlük Notu:** Planda belirtilen öğretmenin 42. bölümündeki güvenlik incelemesi prompt metni ders materyallerinden temin edilememiştir. Planın *"hiçbir metni tahmin etmeden uygula"* kuralı gereği uydurma bir 42. bölüm metni oluşturulmamış; bunun yerine hem ön yüz (`src/`) hem de canlı Render backend (`server/`) için yukarıdaki **S1–S8** teknik güvenlik denetimi eksiksiz yürütülüp doğrulanmıştır. Dersin 42. bölüm prompt metni daha sonra sağlanırsa ayrıca bu bölüme eklenip uygulanacaktır.
- **12 Aralık 2026 Doğrulanan Güvenlik & Kalite Özeti:**
  - `npm audit` (root & `server/`): **0 güvenlik açığı**
  - `npm run lint` (`oxlint`): **0 hata** (mevcut UI bileşenlerinde 4 uyarı)
  - `npm run build` (`tsc -b && vite build`): **Başarılı**
  - Ön yüz testleri (`npm test`): **13 test dosyası, 111/111 test geçti** (`T01`, `T03`, `T04`, `T05`, `T06`, `T07`, `T08`, XSS, SSRF/hedef kapsamı, AI şema/WCAG koruması, JSON dışa aktarma)
  - Arka uç testleri (`cd server; npm test`): **4 test paketi, 14/14 test geçti** (SSRF/DNS/IP engelleme, CORS `403`, payload boyutu, Gemini `x-goog-api-key` ve JSON şema doğrulama)

---

## 3. Canlı Yayın Çoklu Cihaz Doğrulaması (`https://mstcmrozk.github.io/access-lab/`)

| Üye | Cihaz / Tarayıcı | Kontrol Edilen Akış | Durum |
|-----|------------------|---------------------|-------|
| **K4 (`mstcmrozk`)** | Masaüstü Chromium (otomatik tarayıcı doğrulaması, 7 ve 12 Aralık 2026) | 7 Aralık: Demo taramaları, `JSON İndir`, `Tekrar Tara`, 3. parti URL engelleme. 12 Aralık: Render API (`POST /api/scan` + `POST /api/explain` HTTP 200), `https://example.com` canlı taraması (3 kural / 9 öğe), `AI açıklaması` rozeti + Türkçe Gemini çözümü ve `Canlı tarama` rozeti (`0` konsol/ağ hatası). | ✅ Doğrulandı |
| **K1 (`azraa369`)** | Farklı cihaz / mobil | Canlı URL açılışı, demo taraması, filtre, detay ve rapor kontrolü | ⏳ Bekleniyor |
| **K2 (`Atakan1910`)** | Masaüstü tarayıcı doğrulaması (8 Aralık 2026) | Canlı URL açılışı (HTTP 200, 0 konsol hatası), Sorunlu Demo (`image-alt`, `label`, `color-contrast` — 3 kural / 4 öğe, 20 geçen) ve Düzeltilmiş Demo (`0` ihlal, 23 geçen, 6 manuel kontrol, WCAG yüzdesi yok) | ✅ Doğrulandı |
| **K3 (`isranurdorma`)** | Masaüstü tarayıcı doğrulaması (12 Aralık 2026) | Canlı URL açılışı (HTTP 200, 0 konsol/ağ hatası), Sorunlu Demo (`image-alt`, `label`, `color-contrast` — 3 kural/4 öğe), Detay paneli (canlı `AI açıklaması` yanıtı) ve Düzeltilmiş Demo (`0` ihlal, `6` manuel kontrol) | ✅ Doğrulandı |
