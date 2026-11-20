# 🔍 access-lab

WCAG Accessibility Scanner — Grup Projesi

## 👥 Ekip

| Rol | Kullanıcı | Sorumluluk |
|-----|-----------|------------|
| K1 | isranurdorma | UI/UX ve React |
| K2 | aazra369 | Tarama ve WCAG |
| K3 | Atakan1910 | AI ve açıklamalar |
| K4 | mstcmrozk | Entegrasyon, test ve yayın |

## 🚀 Kurulum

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
