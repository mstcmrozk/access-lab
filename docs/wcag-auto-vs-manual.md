# WCAG 2.2 ve axe-core: Otomatik vs. Manuel Kontrol Farkı

**Sorumlu:** K2 (Erişilebilirlik Tarama Motoru ve WCAG)
**Kapsam:** İlk sürüm yalnızca aynı kökenli (same-origin) kontrollü demo HTML sayfalarının statik taramasını kapsar.

---

## 1. Temel İlke: Neden "WCAG Uyumluluk Yüzdesi" Hesaplanmaz?

`axe-core` gibi otomatik tarama araçları, DOM ve hesaplanan CSS üzerinden kesin olarak doğrulanabilen teknik hataları yakalar; ancak bağlam, anlam ve gerçek kullanıcı deneyimini değerlendiremez.
Bu nedenle **0 otomatik bulgu, sayfanın WCAG 2.2 uyumlu olduğu anlamına gelmez** ve AccessLab kesinlikle otomatik bir "WCAG uyumluluk yüzdesi" üretmez.

---

## 2. İlk Sürüm Temel Kuralları (K3 Açıklama Şemasıyla Uyumlu)

| axe-core `ruleId` | İlgili WCAG 2.2 Kriteri | Otomatik Olarak Yakalanan | Manuel Kontrol Gerektiren Kısım |
| --- | --- | --- | --- |
| `image-alt` | 1.1.1 Non-text Content (A) | `<img>` öğesinde `alt` özniteliğinin eksik olması veya geçersiz kullanımı | `alt` metninin görseli gerçekten doğru ve anlamlı tarif edip etmediği; görselin dekoratif olup olmadığı |
| `label` | 1.3.1 Info and Relationships (A), 4.1.2 Name, Role, Value (A) | Form alanlarının (`<input>`, `<select>`, `<textarea>`) programatik etikete (`<label for>`, `aria-label` vb.) sahip olmaması | Etiket metninin kullanıcı için anlaşılır, doğru ve hata/yardım mesajlarıyla tutarlı olup olmadığı |
| `color-contrast` | 1.4.3 Contrast (Minimum) (AA) | Düz arka plan üzerindeki metinlerde 4.5:1 (normal) veya 3:1 (büyük metin) altındaki kontrast oranları | Arka plan görseli, gradyan veya dinamik hover/focus durumlarındaki metin okunabilirliği |

---

## 3. Sonraki Adımlarda İzlenecek Ek Temel Kurallar

| axe-core `ruleId` | İlgili WCAG 2.2 Kriteri | Otomatik Kapsam | Manuel Kontrol Notu |
| --- | --- | --- | --- |
| `button-name` | 4.1.2 Name, Role, Value (A) | Erişilebilir adı olmayan `<button>` öğeleri | Düğme adının yaptığı eylemi açıkça ifade etmesi |
| `link-name` | 2.4.4 Link Purpose (A), 4.1.2 (A) | Boş veya erişilebilir adı olmayan `<a>` öğeleri | "Buraya tıklayın" gibi belirsiz bağlantı metinlerinin bağlam kontrolü |
| `html-has-lang` | 3.1.1 Language of Page (A) | `<html>` etiketinde `lang` özniteliği eksikliği | `lang` değerinin sayfanın gerçek diliyle eşleşmesi |
| `frame-title` | 4.1.2 Name, Role, Value (A) | `<iframe>` öğesinde `title` eksikliği | `title` değerinin içerik hakkında anlamlı bilgi vermesi |
| `aria-required-attr` | 4.1.2 Name, Role, Value (A) | Bir ARIA rolünün zorunlu özniteliklerinin eksik olması | Seçilen ARIA rolünün ve durum güncellemelerinin ekran okuyucudaki gerçek davranışı |

---

## 4. Otomatik Olarak Güvenilir Biçimde Denetlenemeyen WCAG 2.2 Alanları (Manuel Kontrol Listesi)

Aşağıdaki alanlar AccessLab’de **manuel kontrol gerektirir** olarak ele alınır:
- **Klavye Kullanımı ve Odak Sırası (2.1.1, 2.4.3):** Tüm etkileşimli öğelere yalnızca `Tab` / `Shift+Tab` / `Enter` / `Space` ile mantıklı sırada ulaşılabilmesi ve klavye tuzağı (2.1.2) olmaması.
- **Odak Görünürlüğü ve Engellenmemesi (2.4.7, 2.4.11 - WCAG 2.2):** Odak halkasının net görünmesi ve yapışkan üst/alt çubuklar (sticky header/footer) altında kalmaması.
- **Sürükleme Hareketleri ve Hedef Boyutu Bağlamı (2.5.7, 2.5.8 - WCAG 2.2):** Sürükleme gerektiren etkileşimlerin tek tıklamalı alternatifinin bulunması ve dokunma alanlarının gerçek kullanımda çakışmaması.
- **Anlamsal Başlık ve Okuma Sırası (1.3.2, 2.4.6):** Ekran okuyucu okuma akışının görsel düzenle tutarlı olması ve başlıkların içeriği doğru özetlemesi.
- **Hata Mesajları ve Yardım Metinleri (3.3.1, 3.3.3):** Form hata mesajlarının kullanıcıya sorunu nasıl düzelteceğini anlaşılır biçimde açıklaması.
- **Medya Erişilebilirliği (1.2.x):** Video altyazılarının ve ses dökümlerinin doğruluğu.
