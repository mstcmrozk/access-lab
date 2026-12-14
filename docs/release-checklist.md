# AccessLab — Yayın ve Teslim Kontrol Listesi

> **14 Aralık güncellemesi:** Bu tarihsel kontrol listesi güncel teslim şartlarının tamamı değildir. Canlı backend ve AI artık doğrulandı; T02 son resmi yönergede zorunlu değil. [Güncel gereksinimler](current-requirements.md) ve [denetim](project-audit-2026-12-14.md) yeni öncelikleri belirler. Gerçek ekran okuyucu/klavye/kontrast ve ağ izolasyonu açık kalır; aşağıdaki eski LLM yokluğu ifadesi güncel değildir.

**Hazırlanma:** 7 Aralık 2026  
**Sorumlular:** K4 (yayın/CI), K1 (arayüz), K2 (tarama), K3 (açıklamalar)  
**Durum:** Bu belge bir doğrulama planıdır. Aşağıdaki maddeler yapılmadan tamamlandı işaretlenmez.

## GitHub deposunda doğrulananlar

- [x] `main` üzerinde React/Vite/TypeScript kaynakları, axe-core taraması ve kontrollü demo HTML sayfaları var.
- [x] Bulgu filtreleme, erişilebilir detay paneli ve son başarılı tarama raporu mevcut.
- [x] Statik/offline açıklama ve opsiyonel güvenli AI adaptörü mevcut.
- [x] `.github/workflows/ci.yml` lint, build ve test içeriyor.
- [x] 7 Aralık 2026 `main` (PR #19 merge commit `6d9462b`) CI sonucu başarılı.
- [x] `docs/ai-corrections.md` içinde üç **gerçek** hata ve düzeltme kaydı var.
- [x] `docs/ai-usage.md` içinde AI kullanım geçmişi var.

## Hâlâ doğrulanması gerekenler

- [x] **GitHub Pages aktif mi?** Repo **Public** yapıldı, GitHub Pages (`https://mstcmrozk.github.io/access-lab/`) etkinleştirildi ve `Deploy AccessLab to GitHub Pages` iş akışı başarıyla tamamlandı.
- [x] **GitHub Pages deploy yöntemi:** `.github/workflows/deploy-pages.yml` `main` push'unda lint, test, build ve `deploy-pages` adımlarını çalıştırır.
- [x] **Vite alt yol (base path) ve yerel staging provası:** `vite.config.ts` üretim (`build` ve `preview`) modunda `base: '/access-lab/'` kullanır; hem `npm run preview` hem canlı `https://mstcmrozk.github.io/access-lab/` üzerinde doğrulandı.
- [x] **Canlı tarayıcı kabul testi (masaüstü):** 7 Aralık 2026'da `https://mstcmrozk.github.io/access-lab/` üzerinde sorunlu/düzeltilmiş demo, `JSON İndir`, `Tekrar Tara` ve 3. parti URL engelleme 0 konsol/404 hatasıyla doğrulandı (ekip üyelerinin farklı cihaz/mobil testleri [security-review.md](security-review.md) içinde takip edilir).
- [ ] **Ekran okuyucu:** Gerçek NVDA veya Windows Narrator ile başlık/landmark, sidebar, tarama durumu, modal ve odak geri dönüşü gözlemlenmeli; test edilen cihaz/tarayıcı ve sonuç kayıt edilmeli. Kod incelemesi/CI bunun yerine geçmez.
- [ ] **Klavyeyle gezinme:** `Tab`, `Shift+Tab`, `Enter`, `Space`, `Escape` ve görünür odak testleri manuel doğrulanmalı.
- [ ] **AI olmadan yazılmış test:** Ekipten biri bağımsız şekilde en az bir otomatik test yazmalı, kendi PR'ında bunu ve kullandığı yöntemi açıklamalı. AI üretimi bir test bu ödevi karşılamaz.
- [ ] **Güvenlik incelemesi:** Dersin 42. bölüm prompt'u uygulanmalı; bulgu, risk, düzeltme ve test sonuçlarının tablosu hazırlanmalı. `docs/ai-cost-and-security-decision.md` güvenlik sınırlarını anlatıyor, ancak bu tek başına dersin güvenlik denetimi tamamlandı anlamına gelmez.
- [ ] **En az 10 anlamlı commit ve ekip katkısı:** Git geçmişi, katkıların açıklanabilirliği ve PR onayları teslim öncesi ekipçe kontrol edilmeli.
- [ ] **İki sayfalık rapor ve sözlü kod anlatımı:** Proje amacı, mimari, AI araçları, hata/düzeltme, test ve güvenlik sonuçları belgelensin; her üye kendi kodunu açıklayabilsin.

## Yayın öncesi teknik kontrol

1. Güncel `main` üzerinde `npm ci`, `npm run lint`, `npm run build` ve `npm test` başarılı olmalı.
2. K4 dağıtım branch'i / Actions yapısını kurmalı; `main`e doğrudan geliştirme yazmamalı.
3. URL kökleri (`BASE_URL`, demo HTML erişimi) gerçek yayın adresinde kontrol edilmeli.
4. Deploy sonrasında kamuya açık yayın linki ve doğrulama tarihi README'ye eklenmeli.
5. PDF dışa aktarma, kalıcı rapor geçmişi ve canlı LLM API'si **mevcut MVP kapsamında yoktur**; demo sırasında varmış gibi anlatılmamalı. Son başarılı taramanın JSON çıktısı rapor alanındaki **JSON İndir** ile alınabilir.

## Referanslar

- [README](../README.md)
- [Frontend tarama entegrasyonu](frontend-scan-integration.md)
- [Frontend raporları](frontend-reports.md)
- [AI kullanım günlüğü](ai-usage.md)
- [AI hata ve düzeltmeleri](ai-corrections.md)
- [Güvenli AI adaptörü kararı](ai-cost-and-security-decision.md)

> Bu kontrol listesi AI yardımıyla hazırlanmıştır. Açık maddeler gerçek kullanıcı testi, yayın kurulumu veya AI'sız test yapılmış gibi işaretlenmemiştir.
