# AccessLab — Genel Test Planı (8 Senaryo)

**Sorumlu Koordinasyon:** K4 (`mstcmrozk`) — K1, K2, K3 katkılarıyla  
**Tarih:** 7 Aralık 2026  

| ID | Senaryo Adı | Kapsam ve Beklenen Sonuç | Sorumlu | Durum / Dosya |
|----|-------------|--------------------------|---------|---------------|
| **T01** | `axe-core` normalizasyonu ve manuel kontrol işaretlemesi | Ham `axe-core` çıktısı `ScanResult` sözleşmesine dönüştürülür; kural/öğe sayıları ayrılır; `incomplete` kurallar `manualChecksRequired` listesine eklenir; uyumluluk yüzdesi üretilmez. | K2 (`Atakan1910`) | ✅ [scanner-week3.test.ts](src/services/scanner-week3.test.ts) |
| **T02** | Arayüz bileşen davranışı (AI kullanılmadan yazılan senaryo) | K1 tarafından AI yardımı olmadan yazılacak arayüz/erişilebilirlik davranış testi. | K1 (`azraa369`) | ⏳ K1 tarafından AI kullanılmadan eklenecek |
| **T03** | Hedef doğrulama ve üçüncü parti URL engelleme | Yalnızca `/demos/` altındaki kontrollü same-origin demo sayfaları (ve `/access-lab/` base path önekli yollar) kabul edilir; üçüncü parti URL'ler, `javascript:`, `data:` ve `..` traversal girişimleri ağ isteği atılmadan reddedilir. | K4 (`mstcmrozk`) | ✅ [e2e-flows.test.tsx](src/services/e2e-flows.test.tsx) |
| **T04** | Sorunlu demo sayfası gerçek taraması | `public/demos/demo-inaccessible.html` üzerinde `image-alt`, `label` ve (tarayıcıda) `color-contrast` ihlalleri yakalanır; K3 açıklamalarıyla eşleşir. | K2 (`Atakan1910`) | ✅ [scanner-week3.test.ts](src/services/scanner-week3.test.ts) |
| **T05** | Düzeltilmiş demo ve hata/zaman aşımı sınırları | `public/demos/demo-accessible.html` 0 otomatik ihlal döner; HTTP hatası, non-HTML yanıt ve timeout durumlarında kontrollü hata üretilir. | K2 (`Atakan1910`) | ✅ [scanner-week3.test.ts](src/services/scanner-week3.test.ts) |
| **T06** | AI payload temizleme, şema doğrulama ve fallback | Tam sayfa HTML gönderilmez (`<script>`, `on*=`, e-posta ayıklanır); `VITE_` gizli anahtar kullanılmaz; timeout, 429/500 veya bozuk JSON'da `source: "static"` fallback çalışır. | K3 + K4 | ✅ [explanation.test.ts](src/services/explanation.test.ts), [ai-adapter.test.ts](src/services/ai-adapter.test.ts) |
| **T07** | Uçtan uca kullanıcı akışı (E2E) | Demo seçimi → tarama → önem filtresi → detay çekmecesi (`Escape` dönüşü) → JSON dışa aktarma → düzeltilmiş demoya geçip yeniden tarama akışı uçtan uca çalışır. | K4 (`mstcmrozk`) | ✅ [e2e-flows.test.tsx](src/services/e2e-flows.test.tsx) |
| **T08** | Rapor görünümü, tekrar tarama ve XSS koruması | Önceki rapor yüklenirken/hatada korunur; ham HTML ve `javascript:` bağlantıları çalıştırılmadan düz metin olarak gösterilir. | K1 (`azraa369`) | ✅ [findings-panel.test.tsx](src/components/findings/findings-panel.test.tsx), [scan-report.test.tsx](src/components/reports/scan-report.test.tsx), [App.test.tsx](src/App.test.tsx) |
