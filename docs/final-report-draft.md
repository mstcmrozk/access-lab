# AccessLab — Proje Sonuç Raporu (Teslim Taslağı)

**Ders:** ÖYG213 — Yapay Zekâ Destekli Yazılım Geliştirme  
**Proje:** AccessLab — Web Erişilebilirlik Analizi  
**Ekip:** K1 `azraa369` (UI/UX ve React), K2 `Atakan1910` (axe-core/WCAG), K3 `isranurdorma` (açıklamalar), K4 `mstcmrozk` (entegrasyon/yayın)  
**Hazırlanma tarihi:** 7 Aralık 2026  
**Belge durumu:** Ekipçe gözden geçirilip teslim sürümüne dönüştürülecek **taslak**. Manuel test ve bağımsız T02 sonucu henüz eklenmedi.

## 1. Projenin amacı ve problemi

AccessLab, geliştiricilerin web arayüzlerindeki erişilebilirlik sorunlarını fark etmesini, sorunların etkilediği öğeleri görmesini ve düzeltme yollarını öğrenmesini sağlayan eğitim amaçlı bir uygulamadır. Geliştirme sürecinde yalnızca kod kalitesini değil, WCAG ölçütlerine dayalı erişilebilirlik yaklaşımını da görünür kılmayı amaçladık. Uygulama tarayıcıda çalışır ve **axe-core** yardımıyla otomatik analiz yapar. Otomatik kontrol ile manuel erişilebilirlik değerlendirmesinin aynı şey olmadığını kullanıcıya açıkça belirtir.

Güvenlik ve proje kapsamı nedeniyle ilk sürüm rastgele internet sitelerini taramaz: yalnızca projeyle birlikte gelen sorunlu ve düzeltilmiş iki **aynı kökenli demo HTML sayfası** üzerinde analiz yapar. Böylece hem tekrar üretilebilir test sonuçları elde edilir hem de çapraz köken erişim sorunlarından kaçınılır. Hedef, tam kapsamlı ticari tarayıcı yerine çalışır, belgelenebilir ve sınırlılıkları açık bir MVP üretmektir.

## 2. Kullanılan teknoloji ve mimari

Arayüz React, TypeScript ve Vite ile geliştirilmiştir. Görsel bileşenlerde Tailwind CSS, shadcn/Base UI ve Lucide ikonları kullanılmıştır. Tarama motoru `src/services/scanner.ts` içinde axe-core sonuçlarını ekipçe belirlenen `ScanResult` sözleşmesine dönüştürür. `src/hooks/use-scan.ts` taramanın boşta, yükleniyor, hata ve başarılı sonuç durumlarını yönetir.

K1'in geliştirdiği dashboard; demo seçimi, analiz tetikleme, önem derecesi filtresi, bulgu tablosu, detay paneli ve tarama raporunu bir araya getirir. Detay panelinde kural kimliği, açıklama, WCAG etiketleri, etkilenen DOM seçicileri ve HTML örnekleri gösterilir. Son başarılı tarama özeti raporda korunur; tekrar tarama aynı hedefi kullanır. Ekip entegrasyonu ile son başarılı sonucun **JSON olarak indirilmesi** de eklenmiştir.

K3 tarafından geliştirilen açıklama katmanı, bilinen erişilebilirlik kuralları için statik çözüm bilgileri sağlar. Güvenli AI adaptörü ve fallback mekanizması gelecekte sunucu tarafı proxy kullanımına uygun hazırlanmıştır. Ancak mevcut GitHub Pages sürümünde doğrudan canlı LLM servisi bulunmaz: varsayılan açıklamalar **statik/offline** çalışır.

## 3. İş bölümü, Git akışı ve kalite güvence

Dört kişilik ekipte görevler ayrı branch'lerde geliştirildi; Pull Request üzerinden `main` branch'ine birleştirildi. K1'in dashboard, sidebar, bulgu filtreleme, detay paneli, tarama entegrasyonu, rapor, erişilebilirlik ve görsel yenileme çalışmaları ayrı PR'larla kayda geçti. K2 tarama sözleşmesi, demo sayfaları ve axe-core doğrulamasını; K3 açıklama/veri şemalarını; K4 güvenli entegrasyon, kapsam testleri ve GitHub Pages yayın akışını yürüttü.

Otomatik testler Vitest ve Testing Library ile yürütülür. Kontroller; hedef URL doğrulama, tarama normalizasyonu, hata/zaman aşımı, filtreleme, detay açma-kapama, odak dönüşü, raporun korunması, JSON dışa aktarma ve güvenli render davranışını kapsar. `main` ve PR kontrolleri GitHub Actions üzerinde Node.js 24 ile `npm ci`, lint, TypeScript/Vite build ve test adımlarını çalıştırır. 7 Aralık 2026'da son doğrulanan `main` için CI ve Pages deploy iş akışları başarılıydı. Başarılı otomasyon, bağımsız ekran okuyucu kullanıcı testi yerine geçmez.

`docs/test-plan.md` dosyasında T01–T08 senaryoları listelenmektedir. **T02**, K1'in AI kullanmadan kendisinin hazırlaması gereken bağımsız otomatik testtir ve bu taslak hazırlanırken henüz tamamlanmamıştır. K1'in manuel NVDA/Narrator, kontrast ve odak kontrolleri de tamamlandıktan sonra sonuçlar rapora eklenmelidir.

## 4. Yapay zekâ kullanımı, hatalar ve güvenlik

Ekip; tasarım, TypeScript bileşenleri, test senaryoları, WCAG açıklamaları, güvenlik sınırları ve dokümantasyon için farklı AI araçlarından faydalanmıştır. Üretilen çıktılar doğrudan doğru kabul edilmemiş; build, gerçek tarayıcı davranışı ve otomatik testlerle sınanmıştır. `docs/ai-usage.md` kullanım kaydını, `docs/ai-corrections.md` ise üç gerçek hata/düzeltme kaydını içerir. Örneğin Node.js sürümü farklılığından kaynaklanan CI hatası giderilmiş; demo girdisindeki placeholder davranışı gerçek axe-core testiyle doğrulanıp düzeltilmiştir. Ayrıca jsdom/TypeScript test uyumsuzlukları kayıt altına alınmıştır.

Güvenlik önlemleri arasında kontrolsüz dış URL taramasını engelleme, şüpheli HTML'i kod metni olarak gösterme, tarayıcı bundle'ına API anahtarı eklememe ve uzaktan AI çağrısında sunucu proxy/timeout/şema doğrulama/fallback ilkeleri yer alır. Canlı LLM entegrasyonu kapalı tutulduğu için statik MVP'de API token maliyeti oluşmaz. Dersin ayrı güvenlik denetimi ve bulgu tablosu hâlâ ekipçe son kontrol gerektirir.

## 5. Sonuç, kapsam sınırları ve sonraki adımlar

AccessLab, iki kontrollü demo üzerinde erişilebilirlik sorunlarını tarayan, bulgulara açıklama ve çözüm önerileri sunan, tekrar taramayı ve raporun JSON dışa aktarımını destekleyen çalışır bir MVP'ye ulaşmıştır. Koyu indigo/mor görsel sistem, responsive arayüz, açık bulgu detayları ve kullanıcıya sunulan manuel kontrol uyarıları uygulamanın kullanılabilirliğini destekler.

Sürümün sınırları bilinçli olarak korunmuştur: üçüncü parti URL taraması, kalıcı rapor geçmişi, PDF dışa aktarımı ve canlı üretim LLM API'si kapsam dışındadır. Otomatik testte sıfır ihlal bulunması WCAG uyumluluğunu garanti etmez. Teslimden önce **T02 bağımsız testi**, gerçek ekran okuyucu/klavye/kontrast kaydı, canlı sitenin kabul testi ve güvenlik değerlendirmesi tamamlanmalı; güncel yayın URL'si ve kanıtlar nihai belgeye eklenmelidir.

**Kanıtlar:** `README.md`, `docs/test-plan.md`, `docs/ai-usage.md`, `docs/ai-corrections.md`, `docs/k1-week5-a11y-review.md` (PR #26 ile önerildi), GitHub Actions CI ve Pages deployment geçmişi.

---

*Düzenleme notu:* Bu metin yaklaşık iki sayfalık rapor için hazırlanmış içerik taslağıdır. Sayfa sayısı yazı tipi, kenar boşlukları ve satır aralığına bağlıdır; teslim öncesi ekibin okulun rapor formatına göre düzenlemesi gerekir. ChatGPT yardımıyla hazırlanmıştır ve henüz yapılmamış kontrolleri tamamlanmış olarak sunmaz.
