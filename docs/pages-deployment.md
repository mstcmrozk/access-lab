# K4 — GitHub Pages yayına alma talimatı

**Tarih:** 7 Aralık 2026  
**Durum:** Dağıtım iş akışı bu PR'da öneriliyor; Pages ayarı, hesap planı ve canlı URL henüz doğrulanmadı.

## Ön koşul: özel depo

`mstcmrozk/access-lab` deposu **private**. GitHub Free kişisel hesaplarda GitHub Pages yalnızca herkese açık depolar için kullanılabilir; özel depoda yayın için GitHub'ın uygun ücretli planlarından biri gerekir. Depoyu **public** yapmak ekip kararıdır; önce kaynaklarda gizli bilgi veya yayınlanmaması gereken veri olup olmadığını denetleyin. Ayrıca Pages ile yayınlanan sitelerin kaynak depo özel olsa dahi internette herkese açık olabileceğini unutmayın.

Depo sahibi veya yönetici, GitHub'da `Settings → Pages` bölümünde Pages kullanılabilirliğini kontrol etmelidir.

## İlk yayın (depo sahibi/K4)

1. Bu PR'ın **CI sonucu başarılı** olduğunda ekip incelemesi sonrası `main` ile birleştirin.
2. Repo `Settings → Pages → Build and deployment → Source` değerini **GitHub Actions** yapın. Bu işlem için admin/maintainer izni gerekir.
3. `Actions → Deploy AccessLab to GitHub Pages` bölümünden `Run workflow` ile `main` üzerinde bir kez başlatın. Sonraki `main` push'ları otomatik yayın dener.
4. İş akışında `Validate and build` ve `Publish site` adımlarının başarıyla tamamlanmasını kontrol edin.
5. GitHub Pages bölümünde gösterilen **gerçek yayın URL'sini** açın. Standart proje adresi muhtemelen `https://mstcmrozk.github.io/access-lab/` olacaktır, ancak yayına çıkana kadar bunu doğrulanmış canlı bağlantı olarak kullanmayın.
6. Çalıştığı doğrulandıktan sonra README'ye kesin yayın URL'sini ve tarihi ekleyin.

## İş akışının yaptığı işler

Dosya: `.github/workflows/deploy-pages.yml`

- Yalnızca `main` push'unda veya yetkili kişinin manuel başlatmasıyla çalışır.
- Node.js 24 ve `npm ci` ile tekrarlanabilir derleme yapar.
- Lint, tüm Vitest testleri ve TypeScript/Vite build'i geçmeden dağıtım aşamasına geçmez.
- `dist` klasörünü GitHub Pages artifact'i olarak yükler; resmi `actions/deploy-pages` ile yayınlar.
- Gizli API anahtarı istemez; yayın için yalnızca deployment job'unda `pages: write` ve `id-token: write` kullanır.
- Bu workflow `main` dışındaki PR'larda yayın yapmaz. Mevcut `CI` workflow'u PR kontrollerini sürdürür.

## Canlı kabul testi — sonuçlar henüz kaydedilmedi

- [ ] Site ana sayfası, CSS, Geist yazı tipi, ikonlar ve favicon yükleniyor.
- [ ] `/access-lab/demos/demo-inaccessible.html` ve `/access-lab/demos/demo-accessible.html` doğrudan açılıyor.
- [ ] Sorunlu demo tarandığında bulgular, detay paneli ve statik açıklamalar görünüyor.
- [ ] Düzeltilmiş demo taranıyor; sıfır ihlal tam WCAG uyumluluğu olarak sunulmuyor.
- [ ] Bulgu filtreleri, Raporlar ve Tekrar Tara aynı kökende çalışıyor.
- [ ] Üçüncü parti URL girilince tarama engelleniyor; sayfa çökmüyor.
- [ ] Mobil genişlik ve klavye akışı değerlendiriliyor.
- [ ] Gerçek NVDA/Narrator ekran okuyucu testi ayrıca yapılıyor.

## Sorun giderme

- **Pages planı/yayın izni hatası:** Özel depo için abonelik ve Pages etkinleştirme durumunu kontrol edin.
- **Pages source hatası:** `Settings → Pages` kaynağının `GitHub Actions` olduğundan emin olun.
- **404 / boş sayfa:** Repo adı `access-lab` olarak kaldığı sürece `vite.config.ts` üretim `base: "/access-lab/"` kullanır. Ad değişirse bu yol ve testler güncellenmeli.
- **Demo iframe yüklenmiyor:** Ağ sekmesinde `/access-lab/demos/...` isteğini ve `public/demos/` dosyalarının `dist` içine kopyalandığını kontrol edin.
- **CI başarısız:** Yayın aşaması engellenir. `lint`, `test` veya `build` hatasını ilgili PR'da düzeltin.

## Kaynaklar

- [GitHub Pages dağıtım kaynağını yapılandırma](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)
- [GitHub Pages hızlı başlangıç ve plan koşulları](https://docs.github.com/en/pages/quickstart)
- [Proje teslim kontrol listesi](release-checklist.md)

> Bu belge AI yardımıyla hazırlanmıştır. Yayın, tarayıcı ve ekran okuyucu testleri tamamlanmış sayılmamalıdır.
