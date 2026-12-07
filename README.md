# 🔍 access-lab

WCAG 2.2 Erişilebilirlik Tarayıcısı ve Eğitim Aracı — Grup Projesi

## 👥 Ekip

| Rol | Kullanıcı | Sorumluluk |
|-----|-----------|------------|
| K1 | azraa369 | UI/UX ve React |
| K2 | Atakan1910 | Tarama ve WCAG |
| K3 | isranurdorma | AI ve açıklamalar |
| K4 | mstcmrozk | Entegrasyon, test ve yayın |

## 🚀 Kurulum

**Gereksinim:** Node.js **24** kullanın. GitHub Actions CI da Node.js 24 ile çalışır; test bağımlılıkları Node.js 20 ile uyumlu değildir.

```bash
git clone https://github.com/mstcmrozk/access-lab.git
cd access-lab
npm ci
npm run dev
```

Uygulama geliştirme modunda `http://localhost:5173/` adresinde açılır.

## 📜 Çalışan Komutlar

| Komut | Açıklama |
|-------|----------|
| `npm run dev` | Yerel geliştirme sunucusunu başlatır (`/`) |
| `npm test` | Vitest birim ve uçtan uca akış testlerini çalıştırır |
| `npm run lint` | `oxlint` ile statik kod kalite kontrolü yapar |
| `npm run build` | TypeScript derlemesi (`tsc -b`) ve GitHub Pages uyumlu (`/access-lab/`) üretim build'i üretir |
| `npm run preview` | Üretilen `dist/` paketini yerelde (`/access-lab/`) önizler |

## 🔒 Kapsam ve Güvenlik İlkeleri

- **Aynı kökenli demo taraması:** Üçüncü parti URL taraması güvenlik gereği kapalıdır. Yalnızca kontrollü demo sayfaları (`/demos/demo-inaccessible.html` ve `/demos/demo-accessible.html`) `axe-core` ile taranır.
- **WCAG yüzdesi hesaplanmaz:** Otomatik araçlar yalnızca teknik bulguları yakalar; manuel kontrol listesi her raporda gösterilir.
- **Statik MVP ve gizli anahtar sınırı:** Varsayılan olarak ücretsiz offline/statik açıklama katmanı çalışır. İstemci bundle'ında (`VITE_*`) API anahtarı tutulmaz.
- **JSON dışa aktarma:** Rapor bölümündeki **JSON İndir** düğmesiyle son başarılı `ScanResult` çıktısı indirilebilir.

## 🌿 Branch Kuralları

- `main` üzerinde **doğrudan geliştirme yapılmaz**
- Her iş için `main`'den yeni branch aç: `git checkout -b feature/isim`
- PR açmadan önce `npm run lint`, `npm run build` ve `npm test` geçmeli
- En az **1 ekip üyesi** PR'ı onaylamalı

## 📁 Klasör Yapısı

```
access-lab/
├── .github/workflows/   ← CI ve GitHub Pages yayın akışları
├── docs/                ← Test planı, şema, maliyet/güvenlik ve AI kayıtları
├── public/demos/        ← Kontrollü sorunlu ve düzeltilmiş demo HTML sayfaları
└── src/
    ├── components/      ← Dashboard, bulgu paneli ve rapor bileşenleri
    ├── data/            ← Statik açıklamalar ve örnek veri
    ├── fixtures/        ← Boş/hata/örnek tarama fixture'ları
    ├── hooks/           ← Tarama durum makinesi (useScan)
    ├── lib/             ← Format yardımcıları ve JSON export
    ├── services/        ← axe-core tarayıcısı, hedef doğrulama ve AI adaptörü
    └── types/           ← ScanResult, ScanState ve Explanation sözleşmeleri
```
