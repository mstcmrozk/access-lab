# AccessLab — Yayın ve Teslim Kontrol Listesi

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

- [ ] **GitHub Pages aktif mi?** Repo `private`. Depo sahibi GitHub Settings → Pages bölümünden plan/yayın uygunluğunu ve dağıtım kaynağını doğrulamalı. Buradan Pages ayarlarına doğrudan erişim sağlanamadı; `main`'de deploy workflow'u da yok. **Aktif yayın doğrulanmadı.**
- [ ] **GitHub Pages deploy yöntemi:** K4, Actions ile `dist` çıktısının yayınlanmasını planlamalı; CI workflow'u tek başına deploy etmez. Özel repo/plan koşulları doğrulanmadan Pages'in çalışacağı varsayılmamalı.
- [ ] **Vite alt yol (base path):** Proje `https://<user>.github.io/access-lab/` altında yayınlanacaksa `vite.config.ts` `base` ayarı ve tarayıcıdaki demo hedefleri alt yola göre test edilmeli. `src/services/scanner.ts` `import.meta.env.BASE_URL` kullanıyor; `src/services/demo-targets.ts` hedefleri kök-yol (`/demos/...`) olarak tutuyor. Yayında form ve URL doğrulaması ayrıca test edilmeli.
- [ ] **Canlı tarayıcı kabul testi:** Başarılı deploy sonrası sorunlu/düzeltilmiş demo, filtre, detay, tekrar tarama, yenileme ve 404 davranışları doğrulanmalı.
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
5. PDF/JSON dışa aktarma, kalıcı rapor geçmişi ve canlı LLM API'si **mevcut MVP kapsamında yoktur**; demo sırasında varmış gibi anlatılmamalı.

## Referanslar

- [README](../README.md)
- [Frontend tarama entegrasyonu](frontend-scan-integration.md)
- [Frontend raporları](frontend-reports.md)
- [AI kullanım günlüğü](ai-usage.md)
- [AI hata ve düzeltmeleri](ai-corrections.md)
- [Güvenli AI adaptörü kararı](ai-cost-and-security-decision.md)

> Bu kontrol listesi AI yardımıyla hazırlanmıştır. Açık maddeler gerçek kullanıcı testi, yayın kurulumu veya AI'sız test yapılmış gibi işaretlenmemiştir.
