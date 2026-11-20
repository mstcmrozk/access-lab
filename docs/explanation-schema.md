# Explanation Veri Tipi ve AI Çıktısı Şeması

**Sorumlu:** K3  
**Sürüm:** 1.0  
**Tarih:** 20 Kasım 2026

---

## TypeScript Veri Tipi

```typescript
export interface Explanation {
  ruleId: string;          // axe kural kimliği (ör: "image-alt", "color-contrast")
  summary: string;         // Kısa, kullanıcıya yönelik açıklama (1-2 cümle)
  detail: string;          // Teknik açıklama (WCAG maddesiyle destekli)
  wcagRef: string;         // İlgili WCAG kriteri (ör: "WCAG 2.1 — 1.1.1 Non-text Content")
  fixExample: string;      // Düzeltilmiş HTML/JSX örneği
  source: "static" | "ai"; // Açıklamanın kaynağı
}
```

---

## AI JSON Çıktısı Şeması

AI servisinden beklenen yanıt formatı (Zod veya manuel doğrulama için):

```json
{
  "ruleId": "string",
  "summary": "string (max 150 karakter)",
  "detail": "string (max 500 karakter)",
  "wcagRef": "string",
  "fixExample": "string (geçerli HTML veya JSX)",
  "source": "ai"
}
```

### Doğrulama Kuralları

| Alan | Zorunlu | Kural |
|------|---------|-------|
| `ruleId` | ✅ | axe kural listesinde olmalı |
| `summary` | ✅ | Max 150 karakter, Türkçe olabilir |
| `detail` | ✅ | WCAG referansı içermeli |
| `wcagRef` | ✅ | "WCAG X.X — X.X.X ..." formatında |
| `fixExample` | ✅ | Geçerli HTML/JSX olmalı |
| `source` | ✅ | Sadece `"static"` veya `"ai"` |

---

## Fallback Davranışı

AI yanıtı geçersizse veya servis ulaşılamazsa → `source: "static"` olan sabit açıklama döndürülür.

---

## K2/K4 ile Koordinasyon

- `ruleId` değerleri K2'nin normalize ettiği kural kimlikleriyle eşleşmeli
- API entegrasyonu K4 üzerinden yürütülür; anahtar yalnızca sunucuda kalır
