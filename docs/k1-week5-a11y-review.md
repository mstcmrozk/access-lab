# K1 — 5. hafta erişilebilirlik doğrulaması

> **14 Aralık güncellemesi:** Aşağıdaki tablo PR #26'nın tarihsel kaydıdır. Skip link daha sonra kullanıcı isteğiyle kaldırıldı; güncel inspector modal/Sheet değildir. Eski Escape ve focus-trap beklentileri güncel kabul kriteri sayılmaz. Mobil detay odak hatası ve ilk düzeltmesi [denetimde](project-audit-2026-12-14.md) kayıtlıdır. Gerçek NVDA/Narrator testi hâlâ bekler. T02 son resmi yönergede zorunlu değildir; [gereksinimler](current-requirements.md).

**Tarih:** 7 Aralık 2026  
**Sorumlu:** K1 (`azraa369`)  
**Durum:** Kod incelemesi, atlama bağlantısı ve AI destekli otomatik regresyon testi hazırlanmıştır. Gerçek ekran okuyucu ve klavye cihaz testi **henüz yapılmadı**.

## Kod üzerinden doğrulanabilen durum

| Alan | Koddaki karşılığı | Sonuç |
| --- | --- | --- |
| Ana içerik / landmark | `src/App.tsx`, `SidebarInset` tek `main` | Otomatik test var |
| Klavyeyle ana içeriğe atlama | `Ana içeriğe geç` bağlantısı → `#main-content` | Bu PR'da eklendi, otomatik test eklendi |
| Form erişilebilir adı | `aria-label="Analiz edilecek demo sayfası adresi"` | Kodda mevcut |
| Yüklenme duyurusu | `src/components/scan/scan-results.tsx`, `role=status` | Kodda mevcut ve önceki testte doğrulanıyor |
| Hata duyurusu | Aynı dosya, `role=alert` | Kodda mevcut |
| Bulgularda filtre / durum | `src/components/findings/findings-panel.tsx` etiketli `select`, durum metni | Otomatik test var |
| Detay paneli / odak dönüşü | Base UI `Sheet`; Escape sonrası tetikleyici odağı | `findings-panel.test.tsx` testinde mevcut |
| Raporun açılır ayrıntıları | Yerel `details/summary` öğeleri | Kodda mevcut |
| Klavye odak stili | `src/index.css` `focus-visible` stilleri | Kodda mevcut; görsel test bekliyor |

**Uyarı:** Kaynak kodunda ARIA rollerinin ve testlerin bulunması gerçek NVDA/Narrator kullanımının başarılı olduğunu kanıtlamaz. Tüm manuel kutular bilerek açık bırakıldı.

## Gerçek kullanıcı testi — yapılmadı

Test ortamı kaydı: **Cihaz/tarayıcı/ekran okuyucu: henüz belirtilmedi.**

| ID | Elle uygulanacak kontrol | Beklenen davranış | Sonuç |
| --- | --- | --- | --- |
| M01 | Sayfayı aç, Tab'a bas | `Ana içeriğe geç` görünür, Enter ile ana içerik hedefine gider | ☐ Bekliyor |
| M02 | Yan menüden Tab / Shift+Tab ile gezin | Genel Bakış, Yeni Analiz, Bulgular, Raporlar, Proje Hakkında erişilebilir | ☐ Bekliyor |
| M03 | Sorunlu demoyu Enter ile seç | Tarama başlar, yüklenme durumu duyurulur | ☐ Bekliyor |
| M04 | Analiz bitince ekran okuyucuyla başlıkları dolaş | Analiz özeti, bulgular ve rapor hiyerarşisi anlaşılır | ☐ Bekliyor |
| M05 | Önem derecesi `select` kontrolünü kullan | Etiket ve değişen bulgu sayısı duyurulur | ☐ Bekliyor |
| M06 | Bulgu detayını aç ve Escape'e bas | Odak panel içinde tutulur, kapanınca açan düğmeye döner | ☐ Bekliyor |
| M07 | Rapor `details/summary` ve JSON İndir düğmesi | Klavyeyle kullanılabilir, doğru adlarla duyurulur | ☐ Bekliyor |
| M08 | 320px, 390px ve masaüstü genişlikleri | İçerik ve odak göstergeleri kaybolmaz veya kırpılmaz | ☐ Bekliyor |
| M09 | WCAG 2.2 AA renk kontrastı / görünür odak | Gerçek render üzerinde ölçüm yapılıp bulgular kayıt edilir | ☐ Bekliyor |
| M10 | Yüklenme ve hata sırasında ekran okuyucu | Kullanıcıya durum uygun zaman ve içerikte iletilir | ☐ Bekliyor |

Gerçek test bittiğinde tarih, tarayıcı, ekran okuyucu, sonuç, ekran görüntüsü ve düzeltme commit'leri burada kaydedilebilir. Test edilmeyen alana `Geçti` yazılmamalıdır.

## T02 — AI kullanılmadan yazılması gereken otomatik test

`docs/test-plan.md` gereğince T02 **K1'in AI yardımı olmadan bağımsız yazacağı** bir davranış testidir. Bu belgede veya aynı PR'daki kodda AI ile eklenen test **T02 sayılmaz**.

- [ ] K1 testi kendisi yazdı ve AI'dan kod üretimi almadı.
- [ ] Test adı ve test dosyası `docs/test-plan.md` içerisinde kaydedildi.
- [ ] Test yerel `npm test` ve GitHub Actions üzerinde geçti.
- [ ] PR açıklamasında testin bağımsız yazıldığı ve hangi davranışı doğruladığı belirtildi.

## AI kullanım beyanı

Bu belge, `Ana içeriğe geç` bağlantısı ve ona ait otomatik regresyon testi **ChatGPT yardımıyla** hazırlanmıştır. Bunlar bağımsız yazılan T02'nin yerine geçirilmez.
