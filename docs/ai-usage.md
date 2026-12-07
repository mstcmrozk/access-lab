# AI Kullanim Kaydi

Bu dosya AI destekli geli�tirmede kullan�lan ara�lar� kaydeder.

## Format
| Tarih | Ara� | G�rev | ��kt� | Do�rulama |
|-------|------|-------|-------|-----------|

| 20.11.2026 | Antigravity (Claude) | Hafta 1 - wcag-rule-explanations.md olusturma | image-alt, label, color-contrast icin statik aciklama ve fixExample verileri | WCAG 2.1 resmi dokumanasyonu ile capraz kontrol edildi; axe-core kural listesiyle esiyor |
| 20.11.2026 | Antigravity (Claude) | Hafta 1 - explanation-schema.md olusturma | Explanation TypeScript tipi ve AI JSON ciktisi semasi | K2/K4 ile sozlesme taslagi; dogrulama kurallari manuel incelendi |
| 20.11.2026 | Antigravity (Claude) | Hafta 1 - ai-corrections.md sablonu olusturma | AI hata kayit sablonu (bos, gercek hatalar eklenecek) | Sablon yapisi plan belgesiyle uyumlu |
| 20.11.2026 | Gemini | Asama 0 - K2 kurulum dogrulama notu ve PR provasi | docs/k2-setup-check.md ve PR #3 sablonu | npm run build, npm test ve GitHub PR onayi ile dogrulandi |
| 26.11.2026 | Gemini | Hafta 1 - WCAG 2.2 ve axe-core otomatik/manuel fark belgesi | docs/wcag-auto-vs-manual.md | K3 wcag-rule-explanations.md kural kimlikleri ve kapsam sinirlari ile kontrol edildi |
| 26.11.2026 | Gemini | Hafta 1 - Hatali ve duzeltilmis kontrollu demo HTML sayfalari | public/demos/demo-inaccessible.html ve public/demos/demo-accessible.html | image-alt, label ve color-contrast ornekleri ile same-origin kapsam kontrolu yapildi |
| 26.11.2026 | Gemini | Hafta 1 - Ortak ScanResult TypeScript veri sozlesmesi | src/types/scan.ts (ScanResult, Violation, AffectedNode, ScanSummary) | K3 explanation-schema.md ruleId eslesmesi ve WCAG yuzdesi yasagi ile dogrulandi |

| 03.12.2026 | ChatGPT / Codex | K1 - bulgu filtreleme ve detay paneli | ScanResult tipli örnek veri, önem filtreleri, erişilebilir detay paneli, statik çözüm önerileri ve davranış testleri | npm run build başarılı; npm test 12/12; npm run lint hata yok (mevcut 4 uyarı); tarayıcı ve ekran okuyucu kontrolleri bekliyor |
| 03.12.2026 | Antigravity (Gemini 4 Hydrogen) | Hafta 2 - K1 dashboard ve K2 axe-core tarama servisi entegrasyonu | src/services/demo-targets.ts, src/services/scanner.ts, src/types/scan-state.ts, src/hooks/use-scan.ts, src/components/scan/scan-results.tsx, src/App.tsx ve birim/entegrasyon testleri | npm run lint, npm run build, npm test (9/9) ve canli tarayici E2E dogrulamasi (sorunlu demo: 2 kural/3 oge, duzeltilmis demo: 0 ihlal, 3. parti URL engellendi) |

| 03.12.2026 | ChatGPT / Codex | K1 - gerçek tarama sonuçlarıyla bulgu ekranının birleştirilmesi ve CI düzeltmesi | Ekip tarama servisinin filtre/detay ekranına bağlanması, yeni taramada sıfırlama, mobil panel düzeltmesi, Node.js 24 ve npm ci | 20 test başarılı; Edge üzerinde gerçek sorunlu/düzeltilmiş demo, hata, filtre, detay ve 320/390px görünüm doğrulandı; ekran okuyucu kontrolü bekliyor |

| 03.12.2026 | ChatGPT / Codex | K1 - rapor görünümü ve tekrar tarama | Son başarılı tarama raporu, tüm bulgular/önem dağılımı, doğru hedefte tekrar tarama, yüklenme/hata sırasında rapor koruma ve mobil rapor navigasyonu | 27 test başarılı; son App kontrolleri 5/5; build başarılı; lint hata yok (mevcut 4 uyarı); gerçek Edge ve 320/390px mobil kontrolleri başarılı |
| 03.12.2026 | Antigravity | Hafta 3 - K2 T01/T04/T05 otomatik testleri, incomplete manuel kontrol isaretlemesi ve demo label duzeltmesi | public/demos/demo-inaccessible.html, src/services/scanner.ts (buildManualChecksRequired), src/services/scanner-week3.test.ts (12 test) ve docs/ai-corrections.md (#2, #3) | npm run lint (0 hata), npm run build ve npm test (44/44) ile dogrulandi |
| 03.12.2026 | Antigravity (Gemini 4 Hydrogen) | Hafta 2 - K3 kural tabanli offline aciklama katmani, AI yuk sinirlama, prompt/JSON semasi ve 10 bulguluk degerlendirme seti | src/types/explanation.ts, src/data/static-explanations.ts, src/services/explanation.ts, src/services/ai-payload.ts, src/components/scan/scan-results.tsx, src/services/explanation.test.ts, docs/ai-prompt-and-schema.md, docs/eval-set-10.md | npm run lint (0 hata), npm run build, npm test (6 dosya, 35 test basarili) |
| 03.12.2026 | Antigravity | Hafta 3 - K4 guvenli AI adaptoru, timeout/fallback testleri ve maliyet/guvenlik karari | src/services/ai-adapter.ts, src/services/ai-adapter.test.ts, src/components/scan/scan-results.tsx, src/App.tsx, src/App.test.tsx, docs/ai-cost-and-security-decision.md | npm run lint (0 hata), npm run build, npm test (7 dosya, 52/52 test basarili) |
| 07.12.2026 | Antigravity | Hafta 4 - T03/T07 E2E testleri, JSON export, GitHub Pages base path/deploy ve kontrol listesi | vite.config.ts, index.html, src/services/demo-targets.ts, src/lib/export-json.ts, src/components/reports/scan-report.tsx, src/services/e2e-flows.test.tsx, .github/workflows/deploy.yml, docs/test-plan.md, docs/release-checklist.md, README.md | npm run lint (0 hata), npm test, npm run build ve npm run preview (/access-lab/) canli tarayici provasi |
| 07.12.2026 | Antigravity | Hafta 5 - Bagimlilik guvenlik taramasi (npm audit fix), XSS/gizli anahtar denetimi ve canli URL dokumantasyonu | package-lock.json, docs/security-review.md, docs/release-checklist.md, README.md | npm audit (0 acik), npm run lint (0 hata), npm run build, npm test (70/70) ve canli GitHub Pages kontrolu |
