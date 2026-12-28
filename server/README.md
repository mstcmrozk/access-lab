# AccessLab dış site tarama API'si (geliştirme sürümü)

Bu klasör **Node.js 24 + Playwright Chromium + @axe-core/playwright** kullanarak bir genel web URL'sini axe-core ile tarar ve AccessLab'in mevcut `ScanResult` sözleşmesini döndürür.

**Durum (14 Aralık 2026):** Render üzerinde canlı scan ve AI explain uçları HTTP 200 ile doğrulandı. Bu çalışma ağ izolasyonunu kanıtlamaz; güvenlik ve eşzamanlılık açıkları [güncel denetimde](../docs/project-audit-2026-12-14.md) listelenmiştir. Yerel varsayılan bind `127.0.0.1` olarak kalır.

## Yerelde çalıştırma

```bash
cd server
npm install
npx playwright install chromium
npm test
npm start
```

Yerel API: `http://127.0.0.1:4000/api/scan` ve `http://127.0.0.1:4000/api/explain`. İsteğe bağlı olarak AI açıklamalarını da açmak için sunucuyu başlatmadan önce `GEMINI_API_KEY` veya `OPENAI_API_KEY` ortam değişkenini (ör. `server/.env` içinde — asla Git'e eklemeyin) tanımlayın.

Frontend'de proje kökündeki `.env.local` dosyasına şunu ekleyin:

```env
VITE_SCAN_API_URL=http://127.0.0.1:4000/api/scan
VITE_AI_EXPLAIN_ENDPOINT=http://127.0.0.1:4000/api/explain
```

`npm run dev` ile React uygulamasını başlatın. Tarayıcı girdisine `https://www.anadolu.edu.tr` yazınca istek API'ye gönderilecektir. Site korumalıysa veya dış alt kaynaklar engellenirse analiz eksik/hatalı olabilir.

Örnek istek:

```bash
curl -X POST http://127.0.0.1:4000/api/scan -H "Origin: http://localhost:5173" -H "Content-Type: application/json" -d '{"url":"https://www.anadolu.edu.tr/"}'
```

## İstek ve yanıt

`POST /api/scan` için JSON gövde `{"url":"https://www.anadolu.edu.tr/"}`; yanıt `ScanResult` biçimindedir. CORS başlangıç değeri `http://localhost:5173`. `GET /health` temel durum bilgisini döndürür. `CORS_ORIGIN` farklı köken için ayarlanabilir.

## Zaman aşımı ve kullanıcı deneyimi

- Harici URL taraması frontend tarafında **55 saniye** sonra iptal edilir ve kullanıcıya tekrar deneme mesajı gösterilir.
- Chromium başlatma için **20 saniye**, browser başlatıldıktan sonraki tarama için **42 saniye** sınır vardır. İlk DNS kontrolü bu iki sürenin dışındadır; uçtan uca tek server deadline yoktur. Frontend iptali server taramasını otomatik iptal etmez.
- Bunlar **kaynak izolasyonunun alternatifi değildir**. Backend dışarıya açılmadan önce ağ politikası ve işletim sistemi düzeyinde kaynak kotaları gerekir.

## Güvenlik sınırları

Bu sunucu, **internetten gelen ve güvenilmeyen URL'leri ziyaret ettiği için yüksek riskli** bir bileşendir.

- Varsayılan bind `127.0.0.1`; dış arayüze açmak için `EGRESS_FIREWALL_VERIFIED=true` kabulü gerekir. **Bu değişken güvenlik kontrolü değildir; yalnızca açık bir ön koşul hatırlatıcısıdır.**
- URL scheme/kimlik/port, DNS'de özel IP, localhost ve yönlendirme/alt kaynaklar kontrol edilir. Alt kaynaklar yalnızca ilk hostname ailesinden yüklenir.
- DNS precheck ve Playwright route kontrolü, DNS rebinding ve farklı network katmanlarından kaynaklı SSRF'i **tam engelleyemez**. Üretimde tarayıcı ayrı, yetkisiz container/VM'de çalıştırılmalı; **çekirdek/ağ düzeyinde RFC1918, loopback, link-local, IPv6 ULA, cloud metadata ve dahili DNS/IP çıkışları engellenmeli**. İzolasyon olmadan internete açık deploy yapmayın.
- Kullanıcı çerezleri ve kimlik bilgileri aktarılmaz. Genel internete açık kaynaklar taranır; oturum gerektiren içerik taranmaz.
- Uygulama basit IP başına oran limiti ve tek eşzamanlı tarama uygular. Herkese açık kullanımda ayrıca proxy/WAF, toplam CPU/bellek limitleri, istek kotası, tarayıcı işlem zaman aşımı ve saldırı izleme gerekir.
- Resmî kurumsal sitelerdeki tarama trafiğinin kullanım koşullarına uygunluğu kontrol edilmelidir. Bazı siteler otomasyonu engeller.
- Bu sunucu içinde API token veya üçüncü parti gizli anahtarlar istemciye aktarılmaz. Hesap sistemi (`POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`) ve geçmiş rapor uçları (`GET/POST /api/reports`, `GET/DELETE /api/reports/:id`) `scrypt` parola özetleme, HMAC-SHA256 imzalı oturum anahtarları ve `user_id` sahiplik kontrolü kullanır. Üretimde kalıcı depolama için `DATABASE_URL` (PostgreSQL) ve güçlü bir `AUTH_SECRET` ayarlanmalıdır; `DATABASE_URL` tanımlı değilse yerel JSON dosya deposu (`DATA_FILE`) kullanılır.

## GitHub Pages bağlantısı (backend yayınlandıktan sonra)

1. K4 `server/Dockerfile` ile güvenli backend'i ayrı bir HTTPS platformuna (Render, Railway, Fly.io vb.) deploy eder; `GEMINI_API_KEY` (veya `OPENAI_API_KEY`) yalnızca o sunucunun gizli ortam değişkenine eklenir.
2. `CORS_ORIGIN=https://mstcmrozk.github.io` gibi **gerçek** GitHub Pages origin değerini backend'e ayarlar.
3. GitHub repo Settings → Secrets and variables → Actions → Variables altına:
   - `SCAN_API_URL` = backend'in **HTTPS** `/api/scan` adresi
   - `AI_EXPLAIN_URL` = backend'in **HTTPS** `/api/explain` adresi
4. Pages workflow yeniden çalıştırılarak frontend build'ine `VITE_SCAN_API_URL` ve `VITE_AI_EXPLAIN_ENDPOINT` yerleştirilir.
5. Canlı sitede önce izinli bir genel domain, sonra URL reddi/timeout, canlı AI açıklaması ve statik fallback akışı doğrulanır.

**Not:** GitHub Pages Node.js backend çalıştırmaz; frontend Pages üzerinde kalabilir, bu API ayrı host edilmelidir.

## Test

`npm test` ile ağ erişimi gerektirmeyen URL/SSRF sınırı ve axe sonuç eşleme testleri çalışır. Gerçek harici siteyle canlı analiz, browser kurulumu ve egress izolasyonu sonrası ayrıca doğrulanmalıdır.

Kaynaklar: [OWASP SSRF Prevention](https://cheatsheetseries.owasp.org/cheatsheets/Server_Side_Request_Forgery_Prevention_Cheat_Sheet.html), [Playwright Network](https://playwright.dev/docs/network), [@axe-core/playwright](https://www.npmjs.com/package/@axe-core/playwright).
