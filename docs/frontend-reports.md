# K1 — Rapor görünümü ve tekrar tarama

## Davranış

Sidebar'daki Raporlar bağlantısı artık `#reports` bölümüne gider. İlk başarılı taramadan önce boş durum gösterilir. Rapor son başarılı `ScanResult` için hedef, tarama zamanı, dört özet metriği, beş önem seviyesinin dağılımı, açılabilir tüm bulgu ayrıntıları ve manuel kontrol listesini içerir.

- Bulgular tablosunun önem filtresi raporu değiştirmez.
- Tekrar Tara, rapordaki başarılı hedefi yeniden tarar. Form alanı sonradan değiştirilmiş olsa bile bu hedef kullanılır; form da taranan hedefe güncellenir.
- Tarama sürerken Tekrar Tara devre dışıdır. Önceki rapor korunur ve son başarılı taramaya ait olduğu açıkça belirtilir.
- Yeni başarılı sonuç raporu ve zamanını günceller. Başarısız sonuç önceki raporu silmez; durum mesajı gösterilir.
- Hata kartındaki Tekrar Dene başarısız hedefi yeniden dener; formdaki daha sonra yazılmış başka adrese gitmez.
- Mobil navigasyonda bağlantı seçilince sidebar kapanır.
- HTML örnekleri yalnızca metindir. Sıfır bulgu WCAG uyumluluğu garantisi olarak sunulmaz.

## Kapsam

Rapor yalnızca bu oturumdaki son başarılı taramayı gösterir. Sayfa yenilenince yeniden tarama gerekir. Kalıcı geçmiş, PDF/JSON dışa aktarma ve AI servis bağlantısı bu geliştirmede yoktur.

## Doğrulama — 3 Aralık 2026

- `npm run build`: başarılı; önceki tarama entegrasyonundan gelen büyük paket uyarısı sürüyor.
- `npm test -- --maxWorkers=1`: 27 test başarılı (önceki 20 + 7 yeni rapor/tekrar tarama senaryosu).
- Son hedef/form eşleme ve mobil menü değişikliğinden sonra 5 App entegrasyon testi yeniden geçti.
- `npm run lint`: hata yok; mevcut ortak bileşenlerde 4 uyarı.
- Gerçek Edge tarayıcısında: boş rapor, Raporlar bağlantısı, filtre bağımsızlığı, doğru hedefte tekrar tarama, yüklenirken eski raporun korunması, yenilenen zaman, ağ hatası sonrası raporun korunması ve başarılı toparlanma doğrulandı.
- Sorunlu demo 2 bulgu türü / 3 etkilenen öğe; düzeltilmiş demo 0 otomatik bulgu üretti.
- Açık bulgu ayrıntılarıyla 320 ve 390 pikselde yatay sayfa taşması yok. Mobil menünün Raporlar bağlantısında kapanması doğrulandı.
- Test tarayıcısında yakalanan uygulama hatası yok. Ekran okuyucu doğrulaması yapılmadı.

Testler AI yardımıyla hazırlanmıştır; AI kullanılmadan hazırlanacak test koşulunu karşılamaz.

## Birlikte kontrol

1. Sorunlu Demo Sayfası'nı tarayın ve Raporlar bölümüne gidin.
2. Raporda hedef, zaman, 2 bulgu türü ve 3 etkilenen öğe görünmeli. Bir bulgunun ayrıntılarını açın.
3. Bulgular tablosuna dönüp filtreyi değiştirin; rapor tüm bulguları korumalı.
4. Form adresini değiştirin, rapordaki Tekrar Tara düğmesine basın; raporun kendi hedefi taranmalı.
5. Düzeltilmiş Demo Sayfası'nı tarayın; rapor güncellenmeli, önceki bulgular kalmamalı ve manuel kontroller görünmeli.
