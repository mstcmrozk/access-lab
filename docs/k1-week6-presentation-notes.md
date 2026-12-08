# K1 — Hafta 6 Sunum ve Teslim Notları

**Sorumlu:** `azraa369` (K1 — UI/UX ve React)  
**Durum:** Sunum konuşma planı ve prova soruları hazırlandı. Gerçek sunum ve manuel testler yapılmış sayılmaz.

## K1'in sunum sırası (yaklaşık 3–4 dakika)

**1. Sorun ve hedef (30–40 saniye)**  
“AccessLab, web sitelerindeki erişilebilirlik sorunlarını anlamayı kolaylaştıran eğitim amaçlı bir analiz uygulaması. İki kontrollü demo sayfası doğrudan taranabiliyor. Gerçek web sitelerini taramak üzere Playwright + axe-core backend ve frontend API bağlantısı geliştirildi; canlı dış URL taraması ise backend güvenli şekilde yayınlanıp bağlandıktan sonra kullanılabilecek.”

**2. Benim sorumluluğum ve tasarım kararı (40–50 saniye)**  
“Ben K1 olarak React arayüzünün temel düzeninden, sidebar'dan, bulgu filtrelerinden, erişilebilir detay panelinden, tarama raporundan ve son görsel tasarımdan sorumluydum. React + TypeScript, Tailwind ve shadcn/Base UI kullandım. Öncelikle okunabilir bir bilgi hiyerarşisi kurmaya odaklandım: tarama, özet, bulgular, çözüm önerileri ve rapor.”

**3. Canlı demo (60–90 saniye)**  
- Sorunlu Demo Sayfası'nı seç; **Analiz Et** ile taramayı başlat.
- Analiz Özeti'nden bulgu türü/etkilenen öğe ayrımını açıkla.
- Bulgularda önem derecesini değiştir, bir sorunun **Detayları aç** panelini göster.
- Çözüm önerisinin “Statik açıklama” olarak etiketlendiğini belirt.
- Raporlar'a geç; **Tekrar Tara** ve **JSON İndir** özelliklerini göster.
- Düzeltilmiş Demo Sayfası'na geç; “0 otomatik ihlal = yüzde 100 WCAG uyumu değildir” uyarısını açıkla.

**4. Erişilebilirlik, güvenlik, AI ve sınırlar (50–60 saniye)**  
“Detay panelinde HTML'i çalıştırmıyoruz, güvenli metin olarak gösteriyoruz. Klavye odağı, Escape ile kapanma, odak dönüşü ve yüklenme/hata duyuruları için otomatik kontrollerimiz var. AI araçlarından geliştirme ve testlerde destek aldık; üç gerçek hata ve düzeltme kaydettik. Ancak canlı LLM değil, statik çözüm açıklamaları varsayılan. Manuel ekran okuyucu testi ve AI kullanılmadan hazırlanacak T02 testi tamamlandığında teslim dosyasına ayrı kanıt eklenecek.”

**5. Kapanış (15 saniye)**  
“Ölçülebilir bir demo, açıklanabilir bulgular ve sınırlarını dürüstçe sunan bir arayüz üretmeyi başardık.”

## Ekranda göstereceğin kodlar

| Dosya | Söyleyeceğin ana fikir |
| --- | --- |
| `src/App.tsx` | Ana yerleşim, analiz formu ve sayfa akışı |
| `src/components/layout/app-sidebar.tsx` | Mobil ve masaüstü navigasyonu |
| `src/components/findings/findings-panel.tsx` | Önem derecesi filtresi, bulgu detayı, WCAG |
| `src/components/reports/scan-report.tsx` | Son başarılı rapor, tekrar tarama ve JSON |
| `src/components/scan/scan-results.tsx` | Yüklenme/hata/başarı durumu ve açıklama eşlemesi |
| `src/index.css` | Tema token'ları, kontrast/focus stilleri, responsive görsel sistem |
| `src/App.test.tsx` | Entegrasyon ve erişilebilirlik kontrolleri; AI ile yazılan testleri T02 olarak sunma |

## Öğretmen sorabilir: Kısa cevaplar

**Harici siteleri tarama özelliği hangi aşamada?**  
Playwright + axe-core backend kodu ve React API bağlantısı `main` içinde. Backend henüz güvenli ağ izolasyonuyla yayınlanmadığından canlı GitHub Pages sürümünde dış URL analizi tamamlanmış değildir. K4 dağıtım ve güvenlik denetimini koordine ediyor; K2/K3 tarama ve açıklamaları doğrulayacak.

**Axe-core erişilebilirliği tamamen ölçer mi?**  
Hayır. Otomatik kuralların yanı sıra anlamlı alt metin, odak sırası, ekran okuyucu ve bağlam kontrolü manuel yapılmalıdır.

**AI gerçekten çalışıyor mu?**  
Bilinen kurallar için statik/offline açıklamalar çalışır. Uzak API için güvenli adaptör hazırlanmış olsa da canlı LLM servisi yayınlanmıyor.

**Kimin kodu ne?**  
K1 frontend/UX; K2 tarama/WCAG; K3 açıklama/prompt; K4 entegrasyon/CI/yayın.

**Gerçek hata örneği?**  
Node.js 20 ile CI hatası oluştu; proje ve CI Node.js 24'e alınarak düzeltildi. Diğer iki hata `docs/ai-corrections.md` içinde.

**Test sayısı kaç?**  
Anlık rakamı tahmin etme. Sunumdan hemen önce GitHub Actions'taki güncel test raporunu kullan.

**AI kullanılmadan test hazır mı?**  
`docs/test-plan.md` içindeki T02'nin gerçek durumunu söyle; AI ile yazılmış testi bağımsız test gibi gösterme.

## K1 teslim kontrolü

- [x] Frontend dashboard, sidebar, filtre, detay ve rapor özellikleri repo içinde mevcut
- [x] Son görsel yenileme `main` içine merge edildi (PR #25)
- [x] Bu sunum notları ve final rapor taslağı hazırlandı (bu PR)
- [ ] T02 testi AI kullanılmadan bağımsız hazırlanıp belgelenmeli
- [ ] Gerçek ekran okuyucu, klavye ve kontrast kontrolleri belgelenmeli
- [ ] Canlı sitede demo prova akışı tamamlanmalı; gerçek URL kabul testi güvenli backend yayınından sonra yapılmalı
- [ ] İki sayfalık rapor taslağı ekipçe onaylanıp teslim biçimine dönüştürülmeli
- [ ] Güvenlik değerlendirmesi ve canlı URL, ekip teslim belgelerine işlenmeli

> Bu belge ChatGPT yardımıyla hazırlanmış konuşma ve prova taslağıdır; gerçek kullanıcı testlerinin sonucu değildir.
