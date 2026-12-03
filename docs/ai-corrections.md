# AI Hata Düzeltme Kayıtları

Bu dosya, AI tarafından üretilen hatalı çıktıları ve ekip tarafından yapılan düzeltmeleri kayıt altına alır.  
**Önemli:** Uydurma örnek yazmayın — yalnızca gerçek, test edilmiş hatalar eklensin.

## Format

| # | Tarih | AI Önerisi (hatalı) | Neden Yanlış | Bizim Düzeltmemiz | Test Sonucu | Commit ID |
|---|-------|---------------------|--------------|-------------------|-------------|-----------|
| 1 | 03.12.2026 | AI yardımıyla jsdom tabanlı testler eklenirken CI Node.js 20 ortamının korunması | Yerelde Node.js 24 ile geçen testler GitHub Node.js 20 ortamında jsdom/undici worker başlatılırken hata verdi; test bağımlılıklarının Node gereksinimleri kontrol edilmemişti | CI Node.js 24 ve npm ci kullanacak şekilde düzeltildi; README gereksinimi güncellendi | Hata: Actions 47058499449; düzeltme sonrası yerelde 20 test geçti, gerçek demo ve mobil kontroller doğrulandı | ecaea71 |
| 2 | 03.12.2026 | Hafta 1'de AI ile hazırlanan `public/demos/demo-inaccessible.html` e-posta `<input>` alanına `placeholder="ornek@mail.com"` konulup `label` ihlali üreteceğinin varsayılması | `axe-core` `label` kuralı boş olmayan `placeholder` özniteliğini `non-empty-placeholder` kontrolüyle erişilebilir ad olarak kabul ettiğinden gerçek taramada `label` ihlali atlandı (Edge doğrulamasında 3 yerine 2 kategori bulundu) | `<input type="email" name="email" />` öğesinden `placeholder` kaldırıldı; `T04` gerçek `axe-core` testi eklendi | `T04` ve `T05` gerçek `axe-core` testleri geçti (`demo-inaccessible.html` üzerinde `image-alt` + `label` yakalandı, `demo-accessible.html` üzerinde 0 ihlal) | dad169b |
| 3 | 03.12.2026 | Hafta 3'te `src/services/scanner-week3.test.ts` ilk sürümünde `node:fs`/`node:path`/`process` kullanılması ve `jsdom` `iframe.src` yüklemesinde `contentDocument` değerinin dolu varsayılması | `tsconfig.app.json` yalnızca `vite/client` tiplerini içerdiği için `tsc -b` TS2591 hatası verdi; `jsdom` harici `iframe.src` yüklemediği için `contentDocument` `null` kaldı ve 2 sınır durum testi başarısız oldu | Demo HTML dosyaları Vite `?raw` import'u ile yüklendi; `iframe` testlerine `contentDocument === null` kontrolü ve `document.implementation.createHTMLDocument` bağlaması eklendi | `npm run lint` (0 hata), `npm run build` (`tsc -b && vite build` başarılı) ve `npm test` (6 dosya, 44/44 test yeşil) | dad169b |

## Nasıl Doldurulur?

1. **AI Önerisi:** AI'ın ürettiği kodu/metni olduğu gibi yaz.
2. **Neden Yanlış:** Teknik gerekçeyi açıkla (WCAG kuralı, hatalı HTML, yanlış erişilebilirlik önerisi vb.).
3. **Bizim Düzeltmemiz:** Ekibin onayladığı doğru çözüm.
4. **Test Sonucu:** axe / manuel test / yeniden tarama sonucu.
5. **Commit ID:** Düzeltmenin repodaki commit hash'i.

---

> Minimum 3 gerçek kayıt gereklidir (Hafta 5 teslimi).
