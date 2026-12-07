# Hafta 4 — Yayın ve Staging Kontrol Listesi

**Sorumlu:** K4 (`mstcmrozk`)  
**Hedef Ortam:** GitHub Pages (`https://mstcmrozk.github.io/access-lab/`)

---

## 1. Base Path, SPA ve Statik Dosya Doğrulaması
- [x] `vite.config.ts` içinde `build` komutu için `base: "/access-lab/"`, `dev` için `base: "/"` ayarlandı.
- [x] `index.html` favicon yolu göreceli (`./favicon.svg`) yapıldı.
- [x] `public/demos/demo-inaccessible.html` ve `public/demos/demo-accessible.html` build sonrası `dist/demos/` altına kopyalanıyor.
- [x] `src/services/scanner.ts` içinde `buildDemoUrl()` `import.meta.env.BASE_URL` ile URL oluşturuyor ve `validateScanTarget()` hem `/demos/...` hem `/access-lab/demos/...` yollarını kabul ediyor.
- [x] Hash tabanlı bölüm navigasyonu (`#overview`, `#new-scan`, `#findings`, `#reports`, `#about`) kullanıldığı için alt yol yenilemelerinde 404 oluşmaz; ek önlem olarak `deploy.yml` içinde `dist/404.html` kopyası oluşturulur.

## 2. Güvenlik ve Kapsam Kontrolleri
- [x] Üçüncü parti URL taraması kapalı (`T03` testleriyle doğrulandı).
- [x] `src/` altında `VITE_` gizli anahtarı / token yok (`ai-adapter.test.ts` ile doğrulandı).
- [x] Varsayılan AI modu Statik MVP (`source: "static"`); maliyet 0 TL.
- [x] Etkilenen öğe HTML'i ve `fixExample` metin olarak render ediliyor (`dangerouslySetInnerHTML` yok).

## 3. Staging / Önizleme Provası Komutları
```bash
npm ci
npm run lint
npm test
npm run build
npm run preview
```
`npm run preview` çalıştırıldığında uygulama `http://localhost:4173/access-lab/` altında açılır ve `/access-lab/demos/demo-inaccessible.html` taraması yerelde canlı doğrulanır.

## 4. Canlı GitHub Pages Yayını (Hafta 5 Öncesi / Sırası)
- [ ] Repo ayarlarından görünürlük **Public** yapılır (GitHub Free hesapta Pages yayını için).
- [ ] GitHub Repo → **Settings → Pages → Source: GitHub Actions** seçilir.
- [ ] `Deploy to GitHub Pages` workflow'u çalıştırılır ve canlı URL farklı cihazlarda test edilir.
