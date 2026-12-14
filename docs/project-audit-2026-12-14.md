# AccessLab proje denetimi — 14 Aralık 2026

## Takip düzeltmesi — istek gövdesi ve tarama kabulü

Aşağıdaki denetim tablosu ilk incelemenin tarihsel bulgularıdır. İkinci düzeltme paketinde **A02** ve **A04** kaynak kodunda giderildi:

- Gövde okunduktan sonra tek tarama sınırı yeniden kontrol edilip araya `await` girmeden kilit alınıyor. Sayaç ve oran limiti kayıtları her server instance'ına ait.
- Her iki endpoint de JSON scalar/null/array veya bozuk JSON'a 400 döndürüyor; parse hatası ile geçerli fakat falsy veri artık karışmıyor.
- Gövde 8192 **UTF-8 bayt** ile sınırlı. Veriler Buffer olarak biriktirilip sonda çözüldüğünden parçalara bölünmüş UTF-8 karakterleri korunuyor. Büyük gövde reddedildikten sonra kalan veri saklanmıyor.
- Yarıda kesilen veya hatalı request stream'i kontrollü tamamlanıyor; scanner hatası sonrası kilit bırakılıyor.
- Backend **24/24** test başarılı: iki yavaş gövdeli isteğin yarışı, geçersiz JSON şekilleri, çok baytlı boyut sınırı, tam 8192 bayt, bölünmüş UTF-8 ve iptal edilmiş istek dahil. Gerçek localhost HTTP kullanıldı; bu testler Chromium veya gerçek ağ izolasyonu kanıtı değildir.
- Yeni Analiz gradyeni tüm kenarlarda saydamlaşacak şekilde düzeltildi; masaüstü ve 390px açık/koyu tema tarayıcı görünümü incelendi.

**A01 ağ izolasyonu ve A03 AI kota/global eşzamanlılık koruması hâlâ açık.** Backend kaynak düzeltmesinin Render'a dağıtılması, GitHub Pages dağıtımından bağımsızdır ve canlı endpoint'te ayrıca teyit edilmelidir.

Referans: GitHub `main` commit [`ab8d9ae6ef6c67da8401068f68d1950bd0c73437`](https://github.com/mstcmrozk/access-lab/commit/ab8d9ae6ef6c67da8401068f68d1950bd0c73437), PR #68 dahil. Denetim; kaynak kod, testler, CI/Pages, açık PR/issue durumu, teknik belgeler, canlı API ve gerçek tarayıcı gözlemlerini kapsar. Güvenlik sertifikasyonu değildir. Render yönetim düzlemine ve ağ politikalarına erişim yoktur.

## Doğrulanan durum

- Açık PR/issue bulunmadı. #66 ve #31 kapalı fakat merge edilmemiş alternatifler; tamamlanmamış açık geliştirme olarak sayılmadı.
- Aynı commit için [CI](https://github.com/mstcmrozk/access-lab/actions/runs/49248249088) ve [Pages](https://github.com/mstcmrozk/access-lab/actions/runs/49248251702) başarılı. CI loglarında **112 frontend / 15 backend testi**, lint **6 uyarı / 0 hata** ve başarılı build var.
- Yerel kilitli kurulumda root ve server için npm **0 vulnerability** bildirdi. Bu sonuç ağ izolasyonu veya uygulama güvenliği kanıtı değildir.
- Canlı `GET /health`: HTTP 200, `ok:true`, `aiConfigured:true`.
- Canlı `POST /api/scan`, `https://example.com/`, Pages Origin başlığı: HTTP 200; Example Domain, **3 kural / 9 öğe**, 1 incomplete, 10 geçen kural. Yanıt zamanı `2026-12-14T09:35:12.297Z`. Tek sayfalık gözlem genel site doğruluğu/kararlılığı kanıtı değildir.
- Canlı `POST /api/explain`, kişisel veri içermeyen `image-alt / wcag111` örneği: HTTP 200, `source:ai`, `WCAG 2.1 - 1.1.1 Non-text Content (A)`. Bu örnek doğru kriteri kullandı; tüm üretim yanıtlarının doğruluğu çıkarılamaz.
- Canlı mobil demo: **3 kural / 4 öğe**; sonuç başlığına odak geçiyor. Ekip adları, soyadları ve bölüm Hakkında alanında mevcut.
- 390px ana sayfa ölçümünde belge genişliği 386px, 320px raporda 320px; test edilen hallerde yatay sayfa taşması yok. Kullanıcının sola yakınlık/denge gözlemi ayrı tasarım bulgusudur; yalnızca taşma ölçümüyle kapatılmadı.

## Öncelikli teknik bulgular

| ID / öncelik | Bulgu ve kanıt | Sahip / yapılacak iş |
| --- | --- | --- |
| A01 / **P1** | Gerçek ağ izolasyonu doğrulanamıyor. `server/src/server.mjs` bayrağı yalnızca beyan; scanner DNS kontrolünden sonra browser kendi çözümlemesini yapıyor. Dockerfile ağ çıkış politikası tanımlamıyor; Chromium `--no-sandbox` ile başlıyor. Bu, istismarın kanıtı değil, zorunlu güvenlik sınırının kanıtsız oluşudur. Issue #32'nin ağ izolasyonu kabul kriteri kapanmamış. | **K4:** container/proxy/çekirdek seviyesinde private, loopback, metadata, IPv6 çıkış engellerini ve yetkisiz kullanıcı/işlem izolasyonunu yapılandırıp kontrollü ortamda negatif test/log kanıtı sunmalı. |
| A02 / **P1** | Tek tarama kilidinde yarış var: `activeScans` gövde okunmadan önce kontrol edilip `await readJsonBody` sonrasında artırılıyor. Yerelde iki isteğin header'ı gönderilip gövdeleri geciktirildiğinde iki scanner birlikte başladı; sonuç `[200,200]`, peak concurrency **2**. Gerçek Chromium yerine enjekte sahte scanner kullanıldı. | **K4:** gövde sonrası atomik kabul/kilit veya bounded queue; hata ve iptal yollarında kilit bırakma; aynı saldırı şekli için regresyon testi. |
| A03 / **P1** | Kota koruması sınırlı. `remoteAddress`, Render reverse proxy'sinin IP'si olabilir; dağıtımda doğrulanmadı. `Origin` istemci tarafından taklit edilebilir, kimlik doğrulama değildir. Explain ucunda global eşzamanlılık/günlük bütçe sınırı yok; istemci tüm kuralları `Promise.all` ile gönderiyor. | **K4 + K3:** güvenilir proxy zinciri doğrulaması, global AI bütçesi/concurrency, cache ve kısıtlı istemci kuyruğu. Gelişigüzel X-Forwarded-For'a güvenilmemeli. |
| A04 / **P2** | Geçerli JSON `null`, false veya 0 için `if (!payload) return` yanıt göndermeden dönüyor. `null` yerel isteği 500ms sonunda client TimeoutError verdi. `MAX_BODY` UTF-8 byte değil JS karakter sayıyor; byte sınırı belgesindeki 8192 bayt iddiasıyla uyuşmuyor. | **K4:** parse sonucu/hata ayrımı, nesne doğrulama, Buffer byte sayımı ve request stream hata/iptal yönetimi; 400/413 testleri. |
| A05 / **P2** | Server AI doğrulaması frontend'den zayıf: yanlış WCAG `2.1.1` ve `<script>` içeren örnek backend validator'dan `source:ai` olarak geçti. Frontend metin render'ı XSS çalıştırmıyor ve ilave filtre var; bu bulgu çalışır XSS kanıtı değildir. Frontend WCAG kontrolü de bir doğru kriter bulunduğunda ilave yanlış kriterleri kabul ediyor. | **K3 + K4:** ortak doğrulama sözleşmesi, tüm kriterlerin denetimi, iddia/örnek/boyut kontrolleri; hatada static fallback. |
| A06 / **P2** | Harici tarama image/font/media ve host ailesi dışı kaynakları engelliyor; içerik/font/kontrast/yerleşim canlı sayfadan farklı olabilir. İlk commit + kısa bekleme dinamik sayfanın tamamlandığını garanti etmez. `nodes` 60 ile kesiliyor ama `nodeCount` gerçek toplamı koruyor; kullanıcıya kesilme bilgisi yok. | **K2 + K1:** tarama koşullarını rapor sözleşmesine taşımalı; kısıtlı/kısmi sonuç ve kesilmiş örnek sayısı gösterilmeli. Gerçek tarayıcı fixture'larında doğruluk ölçülmeli. |
| A07 / **P2** | Mobil detay açıldığında liste `display:none` oluyor; odak body'ye düşüyor. “Bulgulara dön” de düğmeyi kaldırıp odağı body'de bırakıyor. Canlı 390px'te tekrarlandı. | **K1: ilk düzeltme hazır.** Detay başlığına odak ve liste tetikleyicisine dönüş eklendi. |
| A08 / **P2** | Genel mobil tasarım dengesi, gerçek ekran okuyucu, fiziksel cihaz, iki temada kontrast ve görünür odak kaydı eksik. Son tasarım değişiklikleri eski PR testlerini geçersiz kılıyor. | **K1:** ana sayfa, tarama, rapor, detay, hata; 320/390/768px, TR/EN, light/dark, klavye ve NVDA/Narrator matrisi. Kullanıcının önceki masaüstü onayları tarihsel kanıt olarak korunmalı. |
| A09 / **P2** | T07 “E2E” aslında `@vitest-environment jsdom` ve enjekte scanner kullanıyor. CI'da Chromium kurulumu ve gerçek frontend→backend→axe tarama testi yok. Backend'in 15 testi de gerçek browser taramasını çalıştırmıyor. 429, body sınırı, eşzamanlı kilit, redirect/rebinding için gerçek tarayıcı kanıtı eksik. | **K2 + K4:** kontrollü fixture ve test ortamında Playwright entegrasyon suite'i; güvenlik ve canlı smoke testlerini ayırmalı. |
| A10 / **P2** | `scan-target.ts` yalnızca üst seviye ScanResult yapısını doğruluyor. `violations:[null]`, yanlış impact/nodes ve geçersiz tarih/sayılar kabul edilip UI'da çökebilir. | **K1 + K2:** nested runtime schema, finite/nonnegative sayı ve tarih kontrolü; anlaşılır hata. |
| A11 / **P2** | Belgeler güncel ürünle uyuşmuyor: server README/final rapor/sunum backend veya AI'ın yayında olmadığını, eski palette/çekmece/Escape akışını ve yanlış timeout'ları anlatıyor. T02 son resmi yönergede yok. | **Tüm ekip:** [güncel gereksinimler](current-requirements.md) ve bu rapor esas alınmalı; eski notlar tarihsel olarak işaretlenmeli. Final slaytlar güncellenmeli. |
| A12 / **P3** | Backend CI ve Docker `npm install` kullanıyor. CI cache dependency path root lock'a bağlı. Docker Playwright v1.56.0 tabanlı, server lock'ta Playwright **1.65.2** var; Docker ayrıca browser indiriyor. Node >=24 beklentisi image içinden doğrulanmadı. | **K4:** locked `npm ci`, server lock cache ve image/Node/browser sürüm uyumu. İlk yamada CI düzeltildi; image değişmedi. |
| A13 / **P3** | TR/EN kısmi: manuel maddeler, AI/statik açıklamalar ve servis hata mesajları Türkçe; axe metinleri İngilizce. Belge lang değişiyor fakat karışık dilli içerik ayrıca işaretlenmiyor. | **K1 + K3:** çeviri kapsamı kararı, içerik dili metadata'sı ve hata kodlarından çevrilebilir metin. |
| A14 / **P3** | #68 ve #53 reviews listeleri boş; ekip incelemesi kanıtı yok. Repository rulesets boş. Branch protection okuması integration yetkisiyle **403** verdi; koruma yok denemez. | **K4 + ekip:** main korumasını arayüzden teyit etmeli, CI zorunluluğu ve gerçek ekip review'u uygulamalı. |

## Rol bazında tamamlananlar ve kalanlar

- **K1:** ana sayfa/sonuç ayrımı, filtre, inspector, rapor, JSON, tema/dil ve matris mevcut. Öncelik mobil odak ve tasarım, ekran okuyucu/kontrast, nested response doğrulama ve güncel sunum. T02 resmi teslim engeli değil.
- **K2:** ortak ScanResult, demo taraması, normalizasyon, incomplete/manual listesi, önce/sonra testleri ve JSON araçları mevcut. Öncelik gerçek browser doğruluğu, kaynak engellemenin etkisi ve kısmi sonuç bildirimi. Dört layout kuralının tümü jsdom'da doğrulanmış değil; K3 değerlendirme belgesi bunu kısmen açıkça belirtiyor.
- **K3:** 16 kurallık statik katalog, payload azaltma, schema/fallback, değerlendirme ve altı gerçek AI hata kaydı mevcut. Öncelik server/client doğrulama tutarlılığı, karışık WCAG kriterleri, model çıktılarının doğruluğu ve dil kapsamı. Statik katalog testleri canlı modelin kalite değerlendirmesi yerine geçmez.
- **K4:** çalışan Render scan/explain, Pages/CI, URL/DNS/Origin kontrolleri ve temel limitler mevcut. Öncelik A01–A04, gerçek entegrasyon testleri, image uyumu ve yayın kimliği. `/health` commit kimliği döndürmediği için canlı backend'in birebir bu kaynak revizyonu olduğu kanıtlanamadı.
- **Tüm ekip:** sekiz başlıklı ≤10 dakika sunum, güncel bütçe ve kısıtların dürüst anlatımı; liderin formu ve sunum haftası. Ayrı veritabanı zorunlu değil; canlı server-side işlem koşulu için somut çalışma kanıtı var.

## İlk düzeltme paketi ve doğrulama

Branch: `fix/audit-mobile-focus-and-requirements`. Henüz GitHub'a gönderilmedi veya canlıya alınmadı.

1. A07: detay başlığına programatik odak, “Bulgulara dön” ile açan bulguya dönüş. AI destekli davranış regresyon testi eklendi; bağımsız T02 olarak sayılmıyor.
2. Güncel yönerge notu README/test planına işlendi; tarihsel belgelerde güncel kaynağa yönlendirme var.
3. Backend CI server lock'a cache ve `npm ci` kullanacak şekilde düzenlendi.

Yerel doğrulama: **113 frontend testi**, **15 backend testi**, lint 0 hata/6 mevcut uyarı, başarılı TypeScript/Vite build. Backend HTTP testleri sandbox localhost erişiminde EACCES verdi; aynı suite localhost erişimiyle yeniden çalıştırılınca 15/15 geçti. jsdom canvas uyarıları var; gerçek canvas/layout testi sayılmıyor.

Derlenmiş yerel preview'da gerçek tarayıcı: 390px'te sorunlu demo → detay başlığında `activeElement=H4`; geri dönüşte `activeElement=BUTTON`, label bulgusu. 320px rapor belge genişliği 320px. Bu otomasyon **NVDA/Narrator kullanıcı testi değildir**. Genel mobil yeniden tasarım henüz yapılmadı.

Yerel backend yeniden üretim betiği sohbet çalışma klasöründe `audit-backend-probes.mjs`; gerçek Chromium ve canlı servise saldırı yükü kullanmıyor. A02/A04/A05 hâlâ açık; yalnızca ilk paket uygulandı.

## Sıradaki çalışma sırası

1. K4: ağ izolasyonu kanıtı; aynı anda yerelde A02/A04 için düzeltme ve regresyonlar.
2. K1: bu odak yamasını ekip incelemesine sunma; mobil görsel düzen ve manuel cihaz/ekran okuyucu kayıtları.
3. K2/K3: gerçek fixture taramaları, kısmi tarama kapsamı ve ortak AI doğrulaması.
4. Tüm ekip: güncel ürünle uyumlu final slaytları ve süre provası. Çözülmeyen riskler/kısıtlar açıkça anlatılmalı.

Rapor ve ilk düzeltmeler ChatGPT/Codex yardımıyla hazırlandı. GitHub'a issue/comment gönderilmedi, mevcut issue'lar yeniden açılmadı; Render güvenlik ayarları değiştirilmedi.
