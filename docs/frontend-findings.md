# K1 — Bulgu filtreleme ve detay paneli

## Kapsam

- `FindingsPanel`, ortak `ScanResult` tipini kullanır.
- Tümü, Kritik, Ciddi, Orta, Düşük ve Bilinmeyen filtreleri desteklenir.
- Özet kartları tüm örnek sonucun toplamlarını, tablo ise filtrelenen bulguları gösterir.
- Detay panelinde kural, önem derecesi, WCAG etiketleri, kaynak bağlantısı, DOM seçicisi, HTML ve hata açıklaması bulunur.
- K3 açıklama şemasına uygun statik çözüm önerileri `ruleId` ile eşleştirilir. Açıklaması olmayan kurallarda bilgi mesajı gösterilir.
- HTML ve düzeltme örnekleri metin olarak sunulur; çalıştırılmaz.

## Veri ve entegrasyon

`src/data/demo-scan.ts` gerçek tarama sonucu değildir. Kontrollü demo için hazırlanmış üç bulgu türü ve dört etkilenen öğe içerir. Tarama motoru ve AI servisi henüz bağlı değildir. İlk sürüm kapsamı aynı kökenli kontrollü demo sayfalarıdır. `scannedAt` örnek veriye aittir; gerçek tarama zamanı olarak sunulmaz.

K2/K4 gerçek sonuç hazır olduğunda `FindingsPanel` bileşenine `scan` olarak aktarabilir. K3 verileri `explanations` özelliğiyle aktarılır. Ortak tipler: `src/types/scan.ts` ve `src/types/explanation.ts`.

## Otomatik doğrulama

- `npm run build`: başarılı.
- `npm test`: 12 test başarılı; 10 yeni davranış senaryosu ve 2 mevcut başlangıç testi.
- `npm run lint`: hata yok; mevcut UI bileşenlerinde 4 uyarı var.
- Yeni testler filtreleme, beş önem seviyesi, boş sonuç, doğru detaylar, statik açıklama, Escape ile kapatma ve odak dönüşü, kapat düğmesi, HTML'in metin olarak gösterilmesi ve açıklama bulunmaması davranışlarını kapsar.
- Bu geliştirme ve testler AI yardımıyla hazırlanmıştır. AI kullanılmadan hazırlanacak test koşulunu karşılamaz.

## Tarayıcıda birlikte kontrol

1. `npm run dev` ile uygulamayı açın ve Bulgular bölümüne gidin.
2. Tümü seçiliyken 3 bulgu türü ve özet kartında 4 etkilenen öğe görünmeli.
3. Kritik seçildiğinde 2, Ciddi seçildiğinde 1 bulgu görünmeli. Orta, Düşük veya Bilinmeyen seçildiğinde boş sonuç mesajı görünmeli.
4. `label` detayını açın; e-posta seçicisi, HTML kodu ve statik çözüm önerisi görünmeli.
5. Escape ile kapatın; odak açan düğmeye dönmeli. Kontrast detayında iki etkilenen öğe görünmeli.
6. Klavyeyle filtreyi ve detay düğmelerini kullanın. Panel açıkken Tab odağı panelde kalmalı, Kapat düğmesi çalışmalı.
7. Mobil genişlikte sidebar, filtre, tablo kaydırması ve detay panelini kontrol edin. Ekran okuyucuyla başlık ve sonuç sayacı duyurularını doğrulayın.

Tarayıcıda görsel, mobil ve ekran okuyucu kontrolleri henüz elle doğrulanmamıştır.
