# K2 — Hafta 5 Tarama Güvenliği, Kapsam Doğrulaması ve Sunum Notu

**Sorumlu:** K2 (`Atakan1910` — Erişilebilirlik Tarama Motoru ve WCAG)  
**Tarih:** 8 Aralık 2026  
**İlgili dosyalar:** `src/services/demo-targets.ts`, `src/services/scanner.ts`, `src/services/scanner-security.test.ts`, `docs/security-review.md`, `docs/external-site-scanning.md`

---

## 1. Same-Origin Tarama Kapsamı Doğrulaması

Statik GitHub Pages MVP sürümünde K2 tarama motoru (`validateScanTarget` ve `scanDemoPage`) yalnızca projeyle birlikte sunulan **iki kontrollü aynı kökenli (same-origin) demo sayfasına** izin verir:

- `/demos/demo-inaccessible.html` (kasıtlı `image-alt`, `label`, `color-contrast` ihlalleri)
- `/demos/demo-accessible.html` (temel otomatik kontrolleri geçen düzeltilmiş sürüm)

`src/services/scanner-security.test.ts` içindeki 6 otomatik güvenlik testi şu saldırı ve kapsam dışı girdi sınıflarının reddedildiğini doğrular:

| Test edilen kategori | Örnek reddedilen girdiler | Beklenen davranış |
| --- | --- | --- |
| Yol geçişi (Path Traversal) | `/demos/../index.html`, `/demos/%2e%2e/index.html`, `http://localhost:5173/demos/..%2findex.html` | `validateScanTarget` → `valid: false` |
| Alan adı ve kullanıcı bilgisi sahteciliği | `http://localhost:5173.evil.com/demos/demo-inaccessible.html`, `http://localhost:5173@evil.com/...`, `//evil.com/...` | `validateScanTarget` → `valid: false` |
| Dahili ağ ve bulut metadata adresleri | `http://127.0.0.1/...`, `http://10.0.0.1/...`, `http://169.254.169.254/latest/meta-data/`, `http://[::1]:5173/...` | `validateScanTarget` → `valid: false` |
| Güvensiz protokoller ve izin dışı yollar | `javascript:alert(1)`, `data:text/html,...`, `file:///C:/Windows/win.ini`, `vbscript:...`, `/demos/demo-unknown.html` | `validateScanTarget` → `valid: false` |

Yayın ortamında GitHub Pages alt yolu (`/access-lab/demos/...`) yalnızca aynı köken eşleştiğinde kanonik `/demos/...` yoluna indirgenir; üçüncü parti kökenler reddedilir.

---

## 2. İlerideki Backend Taraması İçin SSRF ve İzolasyon Risk Belgesi

GitHub Pages statik barındırma olduğu için canlı harici URL tarama sunucusu çalıştırmaz. İleride ayrı bir sunucu/backend üzerinden harici web sitelerinin taranması devreye alınacaksa (yerel geliştirme taslağı `server/` dahil) aşağıdaki SSRF ve izolasyon riskleri **zorunlu sunucu kontrolleri** olarak uygulanmalıdır:

| Risk alanı | Tehdit senaryosu | Zorunlu sunucu önlemi |
| --- | --- | --- |
| **SSRF — Özel ve Dahili Ağlar** | Kullanıcının `127.0.0.1`, `10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`, `::1` veya bulut metadata (`169.254.169.254`) hedeflerine istek göndermesi | URL sunucuda yeniden doğrulanmalı; yalnızca `http`/`https` ve izinli portlar kabul edilmeli; tüm loopback, özel, link-local ve rezerve IP aralıkları çözümlendikten sonra engellenmelidir. |
| **DNS Rebinding ve Yönlendirme Zinciri** | İlk DNS sorgusunda kamuya açık IP dönüp ikinci bağlantıda `127.0.0.1` adresine yönlendirme veya `302` ile iç ağa yönlendirme | Yalnızca ön-kontrol DNS çözümüne güvenilmemeli; her HTTP yönlendirme adımı ve sayfanın alt kaynak istekleri (görsel, iframe, XHR/fetch) aynı ağ çıkış filtresinden geçirilmelidir. |
| **Tarayıcı ve Süreç İzolasyonu** | Zararlı sayfa betiklerinin tarayıcı oturumuna, çerezlere veya sunucu ortam değişkenlerine erişmesi | Her tarama gizli anahtarsız, oturumsuz (ephemeral) ve izole edilmiş konteyner/sandbox içinde açılmalı; çıkış (egress) güvenlik duvarı iç ağı kapatmalıdır. |
| **Kaynak Tükenmesi (DoS)** | Sonsuz yüklenen sayfalar, devasa DOM ağaçları veya ardışık yoğun istekler | Katı zaman aşımı (timeout), bellek/CPU sınırı, eşzamanlı tarama limiti ve IP/kullanıcı bazlı istek hız sınırı (rate limit) uygulanmalıdır. |

> **Açık kapsam uyarısı:** İstemci (tarayıcı) tarafındaki URL doğrulaması tek başına SSRF koruması değildir. Ayrı, izole edilmiş bir backend dağıtılmadan harici site taraması canlı MVP özelliği olarak sunulmaz.

---

## 3. Güvenilmeyen Kaynak İçeriği ve Bulguların Güvenli İşlenmesi

Taranan HTML sayfalarından elde edilen tüm veriler (`AffectedNode.html`, `target`, `failureSummary`, `helpUrl`) ve olası AI yanıtları **güvenilmeyen dış veri** olarak kabul edilir:

- **Ham HTML çalıştırma yasağı:** Arayüzde (`src/components/findings/findings-panel.tsx` ve `src/components/reports/scan-report.tsx`) `dangerouslySetInnerHTML` veya `innerHTML` kullanılmaz; `AffectedNode.html` parçaları `<code>` içinde düz metin olarak gösterilir.
- **Bağlantı protokolü temizliği:** `sanitizeHelpUrl()` (`src/services/scanner.ts`) yalnızca `http:` ve `https:` bağlantılarına izin verir; `javascript:`, `data:`, `vbscript:` ve `file:` değerlerini boş string `""` olarak temizler.
- **Metrik dürüstlüğü:** `mapAxeResultsToScanResult()` kural ihlali sayısını (`violationRuleCount`) etkilenen öğe sayısından (`affectedNodeCount`) ayrı tutar ve otomatik bir "WCAG uyumluluk yüzdesi" kesinlikle hesaplamaz.

### Dersin 42. Bölüm Güvenlik İncelemesi Durumu

- **Durum:** **BEKLEMEDE** (`docs/security-review.md` ile uyumlu).
- Dersin 42. bölüm güvenlik inceleme prompt’u henüz uygulanmamıştır; tam metin sağlandığında ekipçe çalıştırılıp gerçek çıktıları `docs/security-review.md` dosyasına işlenecektir.

---

## 4. K2 Sunum Metni Katkısı — Otomatik Bulgu ve Manuel Kontrol Ayrımı

*(Sınıf sunumunda K2 bölümünde doğrudan kullanılabilecek ~90 saniyelik konuşma metni)*

> “AccessLab’de erişilebilirlik denetimini `axe-core` motoruyla gerçekleştiriyoruz. Ancak projemizin en önemli mühendislik ilkelerinden biri, **otomatik bulgularla manuel erişilebilirlik kontrollerini birbirine karıştırmamaktır**.
>
> `axe-core`, eksik `alt` metni, etiketsiz form alanı veya yetersiz renk kontrastı gibi kural tabanlı sorunları hızlı ve tekrarlanabilir biçimde yakalar. Bu sonuçları ortak `ScanResult` sözleşmemize dönüştürürken iki sayıyı bilinçli olarak ayrı tutuyoruz: **ihlal kuralı sayısı (`violationRuleCount`)** ve **etkilenen öğe sayısı (`affectedNodeCount`)**. Örneğin bir sayfada 3 kural ihlali varken aynı kontrast kuralı 2 farklı öğeyi etkilediği için 4 etkilenen öğe raporlanır.
>
> Uygulamamızda kesinlikle otomatik bir **‘WCAG uyumluluk yüzdesi’** hesaplamıyoruz. Çünkü düzeltilmiş demo sayfamızda sıfır otomatik bulgu çıksa bile bu, sayfanın yüzde 100 erişilebilir olduğu anlamına gelmez. Klavye odak sırası, ekran okuyucu deneyimi, görselin alternatif metninin bağlama gerçekten uygun olup olmadığı ve odak görünürlüğü gibi kriterler yalnızca insan tarafından manuel kontrol edilebilir. Bu yüzden hem sıfır ihlalli sonuçlarda sabit WCAG 2.2 manuel kontrol listemizi koruyor hem de `axe-core`’un kesin karar veremediği `incomplete` kuralları `buildManualChecksRequired` ile kullanıcıya otomatik olarak manuel inceleme maddesi şeklinde gösteriyoruz.”
