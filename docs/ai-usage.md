# AI Kullanim Kaydi

Bu dosya AI destekli geliþtirmede kullanýlan araçlarý kaydeder.

## Format
| Tarih | Araç | Görev | Çýktý | Doðrulama |
|-------|------|-------|-------|-----------|

| 20.11.2026 | Antigravity (Claude) | Hafta 1 - wcag-rule-explanations.md olusturma | image-alt, label, color-contrast icin statik aciklama ve fixExample verileri | WCAG 2.1 resmi dokumanasyonu ile capraz kontrol edildi; axe-core kural listesiyle esiyor |
| 20.11.2026 | Antigravity (Claude) | Hafta 1 - explanation-schema.md olusturma | Explanation TypeScript tipi ve AI JSON ciktisi semasi | K2/K4 ile sozlesme taslagi; dogrulama kurallari manuel incelendi |
| 20.11.2026 | Antigravity (Claude) | Hafta 1 - ai-corrections.md sablonu olusturma | AI hata kayit sablonu (bos, gercek hatalar eklenecek) | Sablon yapisi plan belgesiyle uyumlu |
| 20.11.2026 | Gemini | Asama 0 - K2 kurulum dogrulama notu ve PR provasi | docs/k2-setup-check.md ve PR #3 sablonu | npm run build, npm test ve GitHub PR onayi ile dogrulandi |
| 26.11.2026 | Gemini | Hafta 1 - WCAG 2.2 ve axe-core otomatik/manuel fark belgesi | docs/wcag-auto-vs-manual.md | K3 wcag-rule-explanations.md kural kimlikleri ve kapsam sinirlari ile kontrol edildi |
| 26.11.2026 | Gemini | Hafta 1 - Hatali ve duzeltilmis kontrollu demo HTML sayfalari | public/demos/demo-inaccessible.html ve public/demos/demo-accessible.html | image-alt, label ve color-contrast ornekleri ile same-origin kapsam kontrolu yapildi |
| 26.11.2026 | Gemini | Hafta 1 - Ortak ScanResult TypeScript veri sozlesmesi | src/types/scan.ts (ScanResult, Violation, AffectedNode, ScanSummary) | K3 explanation-schema.md ruleId eslesmesi ve WCAG yuzdesi yasagi ile dogrulandi |

| 03.12.2026 | ChatGPT / Codex | K1 - bulgu filtreleme ve detay paneli | ScanResult tipli Ã¶rnek veri, Ã¶nem filtreleri, eriÅŸilebilir detay paneli, statik Ã§Ã¶zÃ¼m Ã¶nerileri ve davranÄ±ÅŸ testleri | npm run build baÅŸarÄ±lÄ±; npm test 12/12; npm run lint hata yok (mevcut 4 uyarÄ±); tarayÄ±cÄ± ve ekran okuyucu kontrolleri bekliyor |