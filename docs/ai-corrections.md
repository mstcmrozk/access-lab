# AI Hata Düzeltme Kayıtları

Bu dosya, AI tarafından üretilen hatalı çıktıları ve ekip tarafından yapılan düzeltmeleri kayıt altına alır.  
**Önemli:** Uydurma örnek yazmayın — yalnızca gerçek, test edilmiş hatalar eklensin.

## Format

| # | Tarih | AI Önerisi (hatalı) | Neden Yanlış | Bizim Düzeltmemiz | Test Sonucu | Commit ID |
|---|-------|---------------------|--------------|-------------------|-------------|-----------|
|   |       |                     |              |                   |             |           |

## Nasıl Doldurulur?

1. **AI Önerisi:** AI'ın ürettiği kodu/metni olduğu gibi yaz.
2. **Neden Yanlış:** Teknik gerekçeyi açıkla (WCAG kuralı, hatalı HTML, yanlış erişilebilirlik önerisi vb.).
3. **Bizim Düzeltmemiz:** Ekibin onayladığı doğru çözüm.
4. **Test Sonucu:** axe / manuel test / yeniden tarama sonucu.
5. **Commit ID:** Düzeltmenin repodaki commit hash'i.

---

> Minimum 3 gerçek kayıt gereklidir (Hafta 5 teslimi).
