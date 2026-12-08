# AccessLab — Harici Web Sitesi Tarama Mimarisi

**Durum (7 Aralık 2026):** Bu PR yalnızca **React istemci bağlantısını ve API sözleşmesini** hazırlıyor. Henüz çalışan bir harici tarama backend'i kurulmadı veya yayınlanmadı. Bu özellik tamamlandı/çalışıyor diye teslimde gösterilemez.

## Hedef

Kullanıcı `turkiye.gov.tr` veya `https://www.anadolu.edu.tr` gibi bir kamuya açık web sayfası girdiğinde otomatik axe-core analizi alabilmeli. Daha önceki iki kontrollü demo aynı şekilde yerel taranmaya devam eder.

## İstemci davranışı (bu PR)

- `src/services/scan-target.ts` demo URL'lerini yerel `scanDemoPage` servisine yönlendirir.
- Harici adresi HTTPS olarak normalize eder; `javascript:`, `file:`, kullanıcı bilgisi içeren, IP ve localhost biçimlerini erken reddeder.
- Harici adrese **tarayıcıdan doğrudan fetch göndermez**; yalnızca ayrı bir tarama sunucusunun `POST /api/scan` uç noktasını çağırır.
- Beklenen yanıt, mevcut `src/types/scan.ts` içindeki `ScanResult` nesnesidir; mevcut bulgular, rapor, filtre, statik açıklamalar ve JSON dışa aktarma bu sonucu kullanabilir.
- Sunucu yapılandırılmamışsa kullanıcıya açık bir “sunucu henüz bağlanmadı” hatası gösterir; çalışan hizmet varmış gibi davranmaz.

### İstek örneği

```http
POST /api/scan
Content-Type: application/json

{"url":"https://www.anadolu.edu.tr/"}
```

**Yanıt:** `ScanResult` (`targetUrl`, `targetTitle`, `scannedAt`, `violations`, `summary`, `manualChecksRequired` alanları).

### Yapılandırma

Yerelde `.env.local`:

```env
VITE_SCAN_API_URL=http://localhost:4000/api/scan
```

GitHub Pages için repo **Settings → Secrets and variables → Actions → Variables** altında **`SCAN_API_URL`** ayarlanır (örnek `https://api.accesslab.example/api/scan`; bu örnek adres gerçek servis değildir). Deploy workflow bu **genel endpoint URL'sini** `VITE_SCAN_API_URL` olarak uygulama bundle'ına ekler. Bu değer gizli bilgi değildir; API token/parola burada **asla saklanmamalıdır**.

API, GitHub Pages origin'inden CORS isteklerine izin vermeli; yalnızca güvenilir origin CORS ayarı güvenlik veya kimlik doğrulaması yerine geçmez.

## K4 backend geliştirme görevleri (henüz yapılmadı)

1. HTTPS üzerinde ayrı sunucu/worker ve tarayıcı ortamı kur: Node.js + Playwright + axe-core. GitHub Pages backend çalıştıramaz.
2. Kullanıcının verdiği URL'yi sunucuda **yeniden** doğrula. HTTP(S), izin verilen portlar; IP, localhost, dahili/özel ağ, link-local, metadata ve rezerve ağ hedefleri engellensin.
3. SSRF korumasını yalnızca DNS ön kontrolüne bağlama: **DNS rebinding**, yönlendirme ve sayfanın alt kaynak istekleri de kontrol edilmeli. İzole container ve ağ çıkış politikası kullan; başarısız/şüpheli isteği engelle.
4. Hedef sayfaları sınırlı süre ve bellekle, oturum verisi olmadan, gizli anahtarsız, headless Chromium'da aç. Çok sayıda istek ve kötüye kullanım için rate limit/kota, eşzamanlı tarama limiti ve boyut sınırı ekle.
5. `@axe-core/playwright` veya sayfaya enjekte edilen axe-core ile tarama yap; sonucu `ScanResult` formatına dönüştür. `violations`, `incomplete`, `passes` ve `manualChecksRequired` alanları korunmalı.
6. Sitenin anti-bot, CSP, giriş gerektiren sayfa veya dinamik içerik sınırlarını açık hata mesajıyla göster; bunların her birinin taranacağını garanti etme.
7. Backend testleri: güvenli herkese açık URL, localhost/özel IP, DNS yeniden bağlama, redirect zinciri, timeout, kaynak isteği ve kota kontrolü; ayrıca gerçek URL uçtan uca kabul testi.
8. Backend ayrı ortamda deploy edildikten sonra `SCAN_API_URL` ayarlanıp GitHub Pages yeniden yayınlanmalı.

## Kesinlikle yanlış beyan edilmemesi gerekenler

- **Bu PR ile dış site taraması tamamlanmıyor.** Yalnızca istemci, backend hazır olduğunda entegre olmaya hazır duruma geliyor.
- Tarayıcı tarafındaki URL doğrulama SSRF koruması değildir.
- Herhangi bir kamuya açık site tümüyle erişilebilir biçimde taranacak diye garanti verilmez.
- JSON export ve statik çözüm açıklamaları mevcut altyapının yeniden kullanımıdır; bunlar canlı LLM özelliği değildir.

Kaynak: [OWASP SSRF Prevention Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Server_Side_Request_Forgery_Prevention_Cheat_Sheet.html), [Playwright erişilebilirlik testleri](https://playwright.dev/docs/accessibility-testing).
