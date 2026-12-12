# Hafta 5 — Güvenlik İncelemesi ve Canlı Yayın Doğrulaması

**Sorumlu:** K4 (`mstcmrozk`)  
**Canlı URL:** https://mstcmrozk.github.io/access-lab/  
**Tarih:** 7 Aralık 2026  

---

## 1. Teknik Güvenlik İncelemesi Tablosu (Bağımlılık, Gizli Anahtar, XSS, Güvenilmeyen İçerik)

| # | Kategori | Güvenlik Bulgusu | Etki | Düzeltme | Doğrulama |
|---|----------|------------------|------|----------|-----------|
| **S1** | Bağımlılık (`npm audit`) | `cross-spawn` (7.0.0–7.1.0, **Kritik**: GHSA-ghv9-86vm-4v8m / m6qr-m48x-3xhh / w3gc-668g-rf8f) ve `minimatch` (7.0.0–11.0.7, **Orta**: `shadcn` -> `ts-morph` bağımlılığı üzerinden ReDoS). | Geliştirme/build ortamında Windows komut enjeksiyonu ve glob ReDoS riski. | `npm audit fix` çalıştırılarak `package-lock.json` güncellendi. | `npm audit` → **0 vulnerabilities**, `npm run build` ve `npm test` (70/70) yeşil. |
| **S2** | Gizli Anahtar (`VITE_` / Bundle) | İstemci kaynak kodu (`src/`) veya derlenmiş paket içinde API anahtarı / gizli token riski kontrol edildi. | Tarayıcı bundle'ında gizli anahtar sızması ve yetkisiz API kullanımı riski. | Varsayılan Statik MVP seçildi; tüm `VITE_*KEY/SECRET/TOKEN/PASSWORD` değişkenleri yasaklandı. | `ai-adapter.test.ts` içinde tüm `src/` dosyaları tarandı; 0 eşleşme. |
| **S3** | XSS ve Güvenilmeyen DOM İçeriği | Taranan sayfadaki `AffectedNode.html`, `failureSummary` ve `fixExample` alanlarının DOM'a ham HTML olarak basılması riski. | Kötü niyetli veya bozuk HTML/SVG içeriğinin (`onerror`, `<script>`) çalışması. | Tüm HTML parçaları `findings-panel.tsx` ve `scan-report.tsx` içinde `<code>` bloğunda düz metin olarak gösterilir; `dangerouslySetInnerHTML`/`innerHTML` kullanılmaz. | `App.test.tsx` & `findings-panel.test.tsx` XSS testi geçti (`window.__xss` tetiklenmedi). |
| **S4** | SSRF / Üçüncü Parti Hedef & Bağlantı Güvenliği | Tarama girdisi veya harici `helpUrl` alanlarına `https://evil.com`, `javascript:`, `data:` enjekte edilmesi riski. | Açık yönlendirme, tarayıcıda zararlı URL açılması veya yetkisiz hedef tarama. | `validateScanTarget()` yalnızca `/demos/demo-inaccessible.html` ve `/demos/demo-accessible.html` yollarına izin verir; `sanitizeHelpUrl()` ve UI sadece `https://`/`http://` linklere `rel="noopener noreferrer"` ile izin verir. | `T03` testleri + canlı sitede `https://example.com` engellendi. |
| **S5** | AI Prompt Enjeksiyonu & Şema Doğrulama | Güvenilmeyen DOM içeriğinin LLM prompt'unu bozması veya geçersiz JSON yanıt dönmesi riski. | Prompt injection veya UI çökmesi. | `sanitizeViolationForAI()` `<script>`, `<style>`, `on*=`, `data:` URI ve e-postaları ayıklar; `createServerExplanationAdapter()` 5 sn timeout, hata ve şema ihlalinde `source: "static"` fallback'e döner. | `explanation.test.ts` (8) ve `ai-adapter.test.ts` (11) geçti. |

---

## 2. Öğretmenin 42. Bölüm Güvenlik İncelemesi Prompt'u

- **Durum:** ⏳ **BEKLEMEDE**
- **Kural:** Plan gereği öğretmenin 42. bölümündeki güvenlik incelemesi prompt'unun **tam metni** elde edilip hiçbir metin tahmin edilmeden aynen uygulanacaktır. Tam metin eklendiğinde çıktılar ve doğrulamalar bu bölüme işlenecektir.

---

## 3. Canlı Yayın Çoklu Cihaz Doğrulaması (`https://mstcmrozk.github.io/access-lab/`)

| Üye | Cihaz / Tarayıcı | Kontrol Edilen Akış | Durum |
|-----|------------------|---------------------|-------|
| **K4 (`mstcmrozk`)** | Masaüstü Chromium (otomatik tarayıcı doğrulaması, 7 Aralık 2026) | HTTP 200, 0 konsol/404 hatası, sorunlu demo (`image-alt`, `label`, `color-contrast`), düzeltilmiş demo (`0` ihlal), `JSON İndir`, `Tekrar Tara`, 3. parti URL engelleme | ✅ Doğrulandı |
| **K1 (`azraa369`)** | Farklı cihaz / mobil | Canlı URL açılışı, demo taraması, filtre, detay ve rapor kontrolü | ⏳ Bekleniyor |
| **K2 (`Atakan1910`)** | Masaüstü tarayıcı doğrulaması (8 Aralık 2026) | Canlı URL açılışı (HTTP 200, 0 konsol hatası), Sorunlu Demo (`image-alt`, `label`, `color-contrast` — 3 kural / 4 öğe, 20 geçen) ve Düzeltilmiş Demo (`0` ihlal, 23 geçen, 6 manuel kontrol, WCAG yüzdesi yok) | ✅ Doğrulandı |
| **K3 (`isranurdorma`)** | Masaüstü tarayıcı doğrulaması (12 Aralık 2026) | Canlı URL açılışı (HTTP 200, 0 konsol/ağ hatası), Sorunlu Demo (`image-alt`, `label`, `color-contrast` — 3 kural/4 öğe), Detay paneli (canlı `AI açıklaması` yanıtı) ve Düzeltilmiş Demo (`0` ihlal, `6` manuel kontrol) | ✅ Doğrulandı |
