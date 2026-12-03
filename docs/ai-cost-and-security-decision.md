# Hafta 3 — AI Entegrasyonu, Maliyet ve Güvenlik Sınırı Kararı

**Sorumlu:** K4 (`mstcmrozk`)  
**Koordinasyon:** K3 (`isranurdorma` — şema/prompt), K1 (`azraa369` — detay paneli)  
**Tarih:** 3 Aralık 2026  

---

## 1. Maliyet ve Yayın Kapsamı Kararı

Proje **GitHub Pages üzerinde statik MVP** olarak yayınlanacaktır; varsayılan mod **ücretsiz statik/offline açıklama katmanı**dır (`createStaticExplanationAdapter`).

| Kriter | Alınan Karar | Gerekçe |
|--------|--------------|---------|
| **Canlı yayın maliyeti** | **0 TL / ay** | GitHub Pages tamamen statiktir; ücretli sunucu veya LLM token faturası oluşmaz. |
| **Varsayılan açıklama kaynağı** | **Statik MVP (`source: "static"`)** | K3'ün doğruladığı 10 temel kural ve bilinmeyen kurallar için güvenli fallback doğrudan yerelde çalışır. |
| **Opsiyonel gerçek AI API** | **Yalnızca sunucu proxy (`/api/explain`) ile** | Gelecekte gerçek LLM bağlanmak istenirse tarayıcıdan değil, rate limit'li ve günlük bütçe sınırlı küçük bir backend proxy üzerinden bağlanır. |

---

## 2. Güvenlik Sınırı Kuralları

1. **İstemci Bundle'ında Sıfır Gizli Anahtar:**
   - Hiçbir `VITE_*_KEY`, `VITE_*_SECRET` veya `VITE_*_TOKEN` ortam değişkeni tanımlanmaz ve tarayıcı kodundan okunmaz.
   - Bu kural otomatik birim testi (`src/services/ai-adapter.test.ts`) ile sürekli denetlenir.

2. **Sunucu Proxy Uç Nokta Kısıtı (`validateExplanationEndpoint`):**
   - İstemci yalnızca aynı kökendeki `/api/` altındaki sunucu proxy yolunu çağırabilir; doğrudan `https://api.openai.com/...` gibi üçüncü parti LLM uç noktalarına tarayıcıdan istek atılması engellenir.

3. **LLM'e Gönderilen Verinin Sınırlandırılması (`sanitizeViolationForAI`):**
   - Tam sayfa HTML'i asla gönderilmez; yalnızca en fazla 3 örnek düğüm, kısaltılmış seçici/HTML ve `<script>`, `<style>`, `on*=` olay işleyicisi, `data:` URI ve e-posta ayıklanmış veri gönderilir.

4. **Şema Doğrulama, Timeout ve Otomatik Fallback (`createServerExplanationAdapter`):**
   - Uzak servis çağrıları `AbortController` ile en fazla **5000 ms** timeout ile sınırlandırılır.
   - Timeout, HTTP 429/5xx hatası, ağ kopması veya K3 JSON şemasına (`parseAndValidateAIExplanation`) uymayan yanıt gelmesi halinde arayüz çökmez; otomatik olarak doğrulanmış `source: "static"` açıklamaya düşülür.

5. **Güvenli Render (XSS Koruması):**
   - Hem DOM bulgu HTML'i hem de `fixExample` kod örnekleri arayüzde `<code>` bloğu içinde düz metin olarak gösterilir; `innerHTML` veya `dangerouslySetInnerHTML` kullanılmaz.
