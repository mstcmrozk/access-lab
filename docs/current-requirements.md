# Güncel ders gereksinimleri ve kanıtlar

Denetim: 14 Aralık 2026. Kaynak: K1'in “Proje Analizi ve Yol Haritası” sohbetinde paylaştığı **PROJE VE SUNUM YÖNERGESİ**, kullanıcı mesajı `b557e1ed-9ee9-46cf-a90d-3f41899cf564`. Aynı sohbette K1, hocanın 8 saat için belge istemediğini bildirmiştir. Bu dosya yönergenin özetidir; eski haftalık planı resmi yönerge yerine kullanmaz.

| Gereksinim | Güncel kanıt / kalan iş |
| --- | --- |
| Herkese açık canlı web sitesi | GitHub Pages yayını ve güncel main deploy'u başarılı. |
| Tüm üyelerin ad, soyad ve bölüm bilgileri | Canlı Hakkında bölümünde dört üye ve Ön-Yüz Yazılım Geliştirme bölümü doğrulandı. Fotoğraf isteğe bağlı. |
| Aktif veritabanı **ve/veya** sunucu işlemleri | Render `/api/scan` gerçek URL'den sonuç döndürüyor. Veritabanı ayrıca zorunlu değil. Ağ izolasyonunun kanıtı ayrı bir güvenlik açığı olarak açık. |
| Özenli, kapsamlı ve farklılaşan ürün; gerçek kullanıcı testi | Mobil, klavye, ekran okuyucu ve kontrast doğrulaması tamamlanmalı. Giderilemeyen kısıtlar sunumda açıklanmalı. |
| En fazla 5 kişi; herkes kendi katkısını açıklayabilmeli | Dört kişilik ekip. Repo katkıları mevcut; sözlü prova otomasyonla doğrulanamaz. |
| En fazla 10 dakika ve sekiz sunum başlığı | Fikir/problem, hedef kitle/pazar, farklılaşma, YZ metodolojisi/yönlendirme, sorunlar/çözümler/kısıtlar, bütçe/kaynaklar, iş bölümü, gelecek vizyonu. Rehber var; gerçek sunum dosyası ve süre provası teyit edilmeli. |
| Formu yalnızca grup lideri doldurur | Formun teslimi ve sunum haftası GitHub üzerinden doğrulanamadı. |

## Eski planla farklar

- **T02 / AI kullanılmadan test:** Paylaşılan son resmi yönergede bu koşul yok. Depoda tamamlanmamış eski bir plan maddesidir; zorunlu teslim engeli olarak sınıflandırılmaz. Ekip isterse bağımsız tamamlar; AI ile yazılan test bağımsız yazılmış gibi gösterilmez.
- **8 saat:** Yazılı yönergede efor beklentisi var; K1 daha sonra hocanın zorunlu olmadığını ve belgeleme gerekmediğini bildirmiştir. Saat çizelgesi veya gerçekleşmiş efor uydurulmaz.
- **İki sayfalık rapor, en az 10 commit, üç AI hatası, “42. bölüm” prompt'u:** Eski proje planında geçer; paylaşılan son yönergede ayrı zorunlu teslim maddeleri değildir. Kalite/izlenebilirlik için mevcut belgeler korunabilir. YZ hataları ve doğrulama yöntemi sunumda yine anlatılmalıdır.
- Veritabanı, canlı server-side işlemler varken ayrıca zorunlu değildir. Sunucunun yalnızca kodunun bulunması çalışan sistem kanıtı sayılmaz.

AI yardımıyla hazırlanmıştır. Geçmiş tarihli PR doğrulama notları tarihsel kanıttır; yeni tasarımın test edildiği anlamına gelmez. Güncel teknik bulgular: [proje denetimi](project-audit-2026-12-14.md).
