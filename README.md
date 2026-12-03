# 🔍 access-lab

WCAG Accessibility Scanner — Grup Projesi

## 👥 Ekip

| Rol | Kullanıcı | Sorumluluk |
|-----|-----------|------------|
| K1 | aazra369 | UI/UX ve React |
| K2 | Atakan1910 | Tarama ve WCAG |
| K3 | isranurdorma | AI ve açıklamalar |
| K4 | mstcmrozk | Entegrasyon, test ve yayın |

## 🚀 Kurulum

Node.js 24 kullanın. CI da Node.js 24 ile çalışır; test bağımlılıkları Node.js 20 ile uyumlu değildir.

```bash
git clone https://github.com/mstcmrozk/access-lab.git
cd access-lab
npm install
npm run dev
```

## 📜 Komutlar

| Komut | Açıklama |
|-------|----------|
| `npm run dev` | Geliştirme sunucusu |
| `npm run build` | Üretim build'i |
| `npm test` | Testleri çalıştır |
| `npm run lint` | Kod kalite kontrolü |

## 🌿 Branch Kuralları

- `main` üzerinde **doğrudan geliştirme yapılmaz**
- Her iş için `main`'den yeni branch aç: `git checkout -b feature/isim`
- PR açmadan önce `npm run build` ve `npm test` geçmeli
- En az **1 ekip üyesi** PR'ı onaylamalı

## 📁 Klasör Yapısı

```
src/
├── App.tsx         ← Ana bileşen
├── main.tsx        ← Giriş noktası
└── ...
```
