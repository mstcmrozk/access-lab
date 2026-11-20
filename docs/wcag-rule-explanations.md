# WCAG / axe Kural Açıklamaları — Statik Veri

**Sorumlu:** K3  
**Kaynak:** [axe-core rules](https://github.com/dequelabs/axe-core/blob/master/doc/rule-descriptions.md) | [WCAG 2.1](https://www.w3.org/TR/WCAG21/)  
**Durum:** Hafta 1 — Temel 3 kural

---

## 1. `image-alt` — Resim Alternatif Metni

**WCAG:** 1.1.1 Non-text Content (Seviye A)

**Nedir?**  
`<img>` elementlerinin `alt` özelliği olmadığında ya da boş bırakıldığında (dekoratif olmayan resimler için) ekran okuyucular resmi açıklayamaz.

**Kullanıcıya Gösterilen Açıklama:**  
> Bu görsel için alternatif metin eksik. Ekran okuyucu kullanıcıları görselin ne olduğunu anlayamaz.

**Düzeltme Örneği:**

```html
<!-- ❌ Hatalı -->
<img src="logo.png">
<img src="banner.jpg" alt="">

<!-- ✅ Doğru -->
<img src="logo.png" alt="Şirket logosu">
<!-- Dekoratif görseller için: -->
<img src="divider.png" alt="" role="presentation">
```

---

## 2. `label` — Form Eleman Etiketi

**WCAG:** 1.3.1 Info and Relationships (Seviye A) | 4.1.2 Name, Role, Value (Seviye A)

**Nedir?**  
Form elemanlarının (`<input>`, `<select>`, `<textarea>`) programatik bir etiketi yoksa ekran okuyucular alanın ne olduğunu okuyamaz.

**Kullanıcıya Gösterilen Açıklama:**  
> Bu form alanının etiketi eksik. Ekran okuyucu kullanıcıları alanın ne için olduğunu bilemez.

**Düzeltme Örneği:**

```html
<!-- ❌ Hatalı -->
<input type="email" placeholder="E-posta">

<!-- ✅ Doğru — for/id bağlantısı -->
<label for="email">E-posta adresi</label>
<input type="email" id="email" placeholder="ornek@mail.com">

<!-- ✅ Doğru — aria-label -->
<input type="search" aria-label="Site içi arama">
```

---

## 3. `color-contrast` — Renk Kontrastı

**WCAG:** 1.4.3 Contrast (Minimum) (Seviye AA)

**Nedir?**  
Normal metin için 4.5:1, büyük metin (18pt / 14pt kalın) için 3:1 kontrast oranı zorunludur. Yetersiz kontrast görme güçlüğü olan kullanıcıların metni okumasını zorlaştırır.

**Kullanıcıya Gösterilen Açıklama:**  
> Metin ve arka plan arasındaki renk kontrastı yeterli değil. WCAG AA standardı için en az 4.5:1 oranı gereklidir.

**Düzeltme Örneği:**

```css
/* ❌ Hatalı — kontrast oranı ~2.5:1 */
.button {
  color: #aaaaaa;
  background-color: #ffffff;
}

/* ✅ Doğru — kontrast oranı ~7:1 */
.button {
  color: #333333;
  background-color: #ffffff;
}
```

**Araç:** [WebAIM Contrast Checker](https://webaim.org/resources/contrastchecker/)

---

## Genişletilecek Kurallar (Sonraki Haftalar)

| Kural ID | WCAG | Öncelik |
|----------|------|---------|
| `button-name` | 4.1.2 | Yüksek |
| `link-name` | 4.1.2 | Yüksek |
| `html-has-lang` | 3.1.1 | Orta |
| `frame-title` | 4.1.2 | Orta |
| `aria-required-attr` | 4.1.2 | Yüksek |
