import { createContext, useContext, useEffect, useLayoutEffect, useMemo, useState, type ReactNode } from "react"

export type Locale = "tr" | "en"
export type Theme = "dark" | "light"
type Preferences = {
  locale: Locale
  setLocale: (locale: Locale) => void
  theme: Theme
  setTheme: (theme: Theme) => void
  motionOn: boolean
  setMotionOn: (value: boolean) => void
  t: (text: string) => string
}

const translations: Record<string, string> = {
  "Ana Sayfa": "Home", "Yeni Analiz": "New Scan", "Bulgular": "Findings",
  "Proje Hakkında": "About", "Raporlar": "Reports", "Navigasyon": "Navigation",
  "Raporlama": "Reporting", "Canlı tarama": "Live scanning", "Demo sürüm": "Demo version",
  "Erişilebilirliği ölç,": "Measure accessibility,", "sorunları görünür kıl.": "make issues visible.",
  "Herkese açık bir web sitesini tarayın; sorunları, önem derecelerini ve çözüm önerilerini tek ekranda görün.": "Scan any public website and explore issues, severity levels and fixes in one place.",
  "Demo sayfalarını tarayın; erişilebilirlik sorunlarını ve nasıl düzeltileceğini görün.": "Scan the demo pages to explore accessibility issues and ways to fix them.",
  "WCAG odaklı inceleme": "WCAG-focused checks", "Açıklanabilir bulgular": "Explainable findings",
  "Sorunlu Demo Sayfası": "Inaccessible demo", "Düzeltilmiş Demo Sayfası": "Accessible demo",
  "Analiz Et": "Run scan", "Taranıyor...": "Scanning...",
  "Analiz edilecek web sitesi adresi": "Website URL to scan",
  "Canlı HTTPS taraması aktif. Örnek:": "Live HTTPS scanning is available. Example:",
  "Demo taraması hazır. Harici URL taraması için sunucu bağlantısı gerekir.": "Demo scanning is ready. External URLs require a scanner server.",
  "Hızlı demo sayfası seçimi": "Demo page shortcuts",
  "Nasıl çalışır?": "How it works?", "Karmaşık kontroller,": "Complex checks,",
  "anlaşılır sonuçlar.": "clear results.",
  "Adresini gir, sorunları keşfet, neyi düzelteceğini öğren.": "Enter a URL, identify issues and learn how to fix them.",
  "Tara": "Scan", "Önceliklendir": "Prioritize", "Düzelt": "Fix",
  "Canlı adres veya demo sayfası": "Public URL or demo page",
  "Önem derecesi ve etkilenen öğeler": "Severity and affected elements",
  "WCAG referansları ve kod örnekleri": "WCAG references and code examples",
  "Analiz süreci": "Analysis workflow",
  "Bir URL. Tek başlangıç noktası.": "One URL. One starting point.",
  "Herkese açık bir adresi veya örnek sayfaları analiz etmek için seçebilirsin.": "Choose a public address or sample page to start an analysis.",
  "Önemli sorunları önce gör.": "See important issues first.",
  "Gerçek tarama sonuçları, önem derecesi ve etkilenen öğelere göre düzenlenir.": "Real scan results are grouped by severity and affected elements.",
  "Sorunu anlamaktan çözüme.": "From insight to a fix.",
  "Kod örneklerini ve kaynak bağlantılarını aynı inceleme alanında karşılaştır.": "Compare code examples and references in one inspection view.",
  "Erişilebilir bir web için": "Building a more accessible web",
  "birlikte üretiyoruz.": "together.",
  "AccessLab, web sayfalarındaki erişilebilirlik sorunlarını görünür kılmak ve geliştiricilere çözüm yollarını göstermek için geliştirilmiş bir öğrenci projesidir.": "AccessLab is a student project that helps developers identify web accessibility issues and explore solutions.",
  "Otomatik analiz, manuel erişilebilirlik değerlendirmesinin yerini tutmaz.": "Automated checks do not replace manual accessibility testing.",
  "Proje ekibi": "Project team", "Dört geliştirici · Ön-Yüz Yazılım Geliştirme": "Four developers · Frontend Development",
  "Ön-Yüz Yazılım Geliştirme": "Frontend Development",
  "UI/UX ve frontend": "UI/UX and frontend", "Tarama motoru ve WCAG": "Scan engine and WCAG",
  "AI açıklamaları ve değerlendirme": "AI explanations and evaluation", "Backend ve yayın": "Backend and deployment",
  "Tarama tamamlandı.": "Scan complete.", "Analiz özeti, grafikler ve bulgular aşağıda.": "Review your scan summary, charts and findings below.",
  "Yeni analiz": "New scan", "Analiz sonuçları": "Scan results",
  "İhlal Kuralı Sayısı": "Violated rules", "Etkilenen Öğe Sayısı": "Affected elements",
  "Geçen Otomatik Kurallar": "Passed checks", "İncelenmesi Gereken": "Needs review",
  "Otomatik tarama": "Automated scan",
  "Bulguların önem dağılımı": "Finding severity distribution",
  "İhlal kuralı türleri": "Violated rule types", "Önem derecelerine göre": "By severity",
  "Her çubuk toplam bulgu türüne göre oranlanır.": "Bars represent the share of violated rule types.",
  "Kritik": "Critical", "Ciddi": "Serious", "Orta": "Moderate", "Düşük": "Minor", "Bilinmeyen": "Unknown",
  "Otomatik bulgu yok": "No automated findings", "Öncelikli bulgular": "Priority findings",
  "Tüm bulguları gör": "View all findings",
  "Bulguları incele": "Inspect findings",
  "Bir sorunu seçin; çözümü yanındaki inceleme alanında görüntüleyin.": "Select an issue to review its fix in the inspection area.",
  "Önem derecesi": "Severity", "Tümü": "All",
  "Seçilen önem derecesinde bulgu bulunamadı.": "No findings at the selected severity.",
  "Bir bulgu seçin": "Choose a finding",
  "Soldaki listeden bir sorun seçtiğinizde açıklama, WCAG referansı ve düzeltme örneği burada görüntülenecek.": "Select an issue on the left to review its explanation, WCAG references and fix example.",
  "SEÇİLİ BULGU": "SELECTED FINDING", "Bulgulara dön": "Back to findings",
  "Kural bilgileri": "Rule details", "Kural:": "Rule:",
  "WCAG etiketleri:": "WCAG tags:", "Belirtilmemiş": "Not specified",
  "Kuralın kaynak belgesi (yeni sekme)": "Rule documentation (new tab)",
  "Çözüm önerisi": "Suggested fix", "Statik açıklama": "Reference explanation",
  "AI açıklaması": "AI explanation", "Düzeltme örneği": "Code example",
  "Bu kural için henüz açıklama bulunmuyor. Kuralın kaynak belgesini inceleyebilirsiniz.": "No explanation available for this rule yet. Refer to its documentation.",
  "Etkilenen öğeler": "Affected elements", "Öğe ayrıntısı bulunmuyor.": "No element details available.",
  "Seçici:": "Selector:", "Otomatik bulgu olmaması WCAG uyumluluğu garantisi değildir.": "No automated findings does not guarantee WCAG conformance.",
  "Manuel Kontrol Gerektiren WCAG 2.2 Alanları": "WCAG 2.2 checks requiring manual review",
  "Tarama Raporu": "Scan report",
  "Halka grafik: toplam": "Donut chart: total", "ihlal kuralı": "violated rules",
  "Bulgu türü": "Finding types", "bulgu türü": "finding types", "etkilenen öğe": "affected elements", "öğe": "elements", "Öğe": "Element", "Seçici belirtilmemiş": "Selector not specified",
  "Analiz özeti yükleniyor": "Loading scan summary", "Tarama durum ekranı": "Scan activity",
  "İlk tarama sürüyor. Tamamlandığında rapor burada gösterilecek.": "First scan in progress. The report will appear here when ready.",
  "Henüz rapor yok. Bir web sayfasını başarıyla taradıktan sonra rapor burada gösterilecek.": "No report yet. Scan a web page to generate a report.",
  "Bu sonuçta manuel kontrol maddesi belirtilmemiş. Otomatik tarama tek başına WCAG uyumluluğunu doğrulamaz.": "No manual checks are listed. Automated scanning alone cannot confirm WCAG conformance.",
  "Rapor bu oturumdaki son başarılı taramaya aittir. Sayfa yenilenirse yeniden tarama gerekir.": "This report shows the latest successful scan in this session. Reloading requires a new scan.", "JSON İndir": "Download JSON", "Tekrar Tara": "Scan again",
  "Tarama sürüyor": "Scanning", "Etkilenen öğe": "Affected elements",
  "Geçen otomatik kural": "Passed rules", "İncelenmesi gereken": "Needs review",
  "Son başarılı tarama:": "Last successful scan:",
  "Rapor özeti": "Report summary", "Önem derecesine göre bulgu türleri": "Findings by severity",
  "Rapor bulguları": "Report findings", "Manuel kontrol listesi": "Manual review checklist",
  "Tüm bulgular rapora dahildir; bulgular tablosundaki filtre raporu değiştirmez.": "The report includes all findings; filters do not change its contents.",
  "Otomatik bulgu bulunmadı. Bu sonuç tam WCAG uyumluluğu anlamına gelmez.": "No automated issues found. This does not establish full WCAG conformance.",
  "Tarama Başarısız Oldu": "Scan failed", "Tekrar Dene": "Try again",
  "Tarama çalışma alanı": "Scan workspace", "İŞLENİYOR": "PROCESSING",
  "Erişilebilirlik": "Accessibility", "analizi sürüyor.": "analysis in progress.",
  "Sonuçlar hazırlanırken tarama devam ediyor. İşlem tamamlandığında rapor otomatik açılacak.": "Your scan is running. The report will open automatically when results arrive.",
  "Tarama isteği başlatıldı.": "Scan request started.",
  "Hedef işleniyor; tarama sonucunu bekliyoruz": "Processing the target; waiting for results",
  "Sonuçlar alındığında bulgular gösterilecek.": "Findings will appear when results arrive.",
  "Sunucu henüz doğrulama, sayfa yükleme ve axe analizi aşamalarını ayrı ayrı bildirmiyor.": "The server does not yet report validation, loading and axe stages individually.",
  "Bu panel yalnızca bilinen işlem durumunu gösterir.": "This panel shows verified request status only.",
  "GEÇEN SÜRE": "ELAPSED TIME", "Tarama devam ediyor. Bulgular yükleniyor.": "Scanning in progress. Results are loading.",
  "Başlamak için yukarıdan bir demo sayfası seçip": "Choose a demo page above, then click",
  "düğmesine tıklayın.": "to get started.",
  "ÖNCELİK": "PRIORITY", "Hedef:": "Target:",
  "Bu grafik bir WCAG uyumluluk puanı değildir. Manuel doğrulama gerekir.": "This chart is not a WCAG compliance score. Manual review is required.",
  "Otomatik ihlal bulunmadı. Manuel erişilebilirlik kontrolleri yine de gerekli.": "No automated violations found. Manual checks are still necessary.",
  "Bu sonuçta otomatik bulgu bulunmuyor. Manuel kontroller yine de gereklidir.": "No automated findings in this scan. Manual review is still necessary.",
  "Yeni tarama sürüyor; bu rapor son başarılı taramanın sonuçlarını gösteriyor.": "A new scan is running; this report shows the most recent successful results.",
  "Son tarama başarısız oldu; önceki başarılı rapor korunuyor.": "The latest scan failed; the last successful report remains available.",
  "Açık tema": "Light theme", "Koyu tema": "Dark theme", "Arka plan hareketini durdur": "Pause background motion",
  "Arka plan hareketini başlat": "Resume background motion", "Dil: Türkçe": "Language: Turkish",
  "Dil: İngilizce": "Language: English",
  "Proje Sunumu": "Project Presentation",
  "Geçmiş Raporlar": "Report History",
  "Hesap": "Account",
  "Giriş Yap": "Sign In",
  "Giriş Yap / Kayıt Ol": "Sign In / Register",
  "Kayıt Ol": "Register",
  "Hesap Oluştur": "Create Account",
  "Çıkış Yap": "Sign Out",
  "Menüyü kapat": "Close menu",
  "E-posta": "Email",
  "Şifre": "Password",
  "Ad Soyad (isteğe bağlı)": "Full Name (optional)",
  "En az 8 karakter.": "At least 8 characters.",
  "Şifreyi göster": "Show password",
  "Şifreyi gizle": "Hide password",
  "İşleniyor...": "Submitting...",
  "Hesap işlemi seçimi": "Account action",
  "Geçerli bir e-posta adresi girin.": "Enter a valid email address.",
  "Şifre en az 8 karakter olmalıdır.": "Password must be at least 8 characters.",
  "İşlem tamamlanamadı.": "Could not complete request.",
  "Oturum kontrol ediliyor...": "Checking session...",
  "Hesap sistemi için sunucu bağlantısı (VITE_SCAN_API_URL) gereklidir.": "Account features require a backend connection (VITE_SCAN_API_URL).",
  "E-posta ve şifrenizle giriş yaparak tüm tarama raporlarınızı hesabınızda saklayın.": "Sign in with your email and password to save your scan reports.",
  "Giriş yapmış durumdasınız. Tamamladığınız her tarama raporu otomatik olarak hesabınızın geçmiş raporlarına kaydedilir.": "You are signed in. Every completed scan report is automatically saved to your report history.",
  "kayıtlı rapor": "saved reports",
  "Geçmiş Raporları Gör": "View Report History",
  "Hesabınızla yaptığınız tüm tarama raporlarına buradan ulaşabilirsiniz.": "Access all scan reports saved to your account here.",
  "Yenile": "Refresh",
  "Geçmiş raporlar için giriş yapın": "Sign in to view report history",
  "E-posta ve şifrenizle giriş yaptığınızda tamamlanan her tarama raporu otomatik olarak hesabınıza kaydedilir.": "When you sign in with email and password, each completed scan report is automatically saved to your account.",
  "Geçmiş raporlar yükleniyor...": "Loading report history...",
  "Henüz kayıtlı rapor yok": "No saved reports yet",
  "Bir web sayfasını veya demo hedefini taradığınızda sonuç otomatik olarak burada listelenir.": "When you scan a website or demo target, it will automatically appear here.",
  "Kayıtlı tarama raporları": "Saved scan reports",
  "geçen kural": "passed rules",
  "Raporu Aç": "Open Report",
  "Sil": "Delete",
  "raporunu sil": "delete report",
  "Rapor yüklenemedi.": "Could not load report.",
  "Rapor indirilemedi.": "Could not download report.",
  "Rapor silinemedi.": "Could not delete report.",
  "Geçmişe kaydediliyor...": "Saving to history...",
  "Geçmişe kaydedildi": "Saved to history",
  "Geçmişe kaydedilemedi": "Could not save to history",
  "Bu raporu geçmişinize kaydetmek için giriş yapın.": "Sign in to save this report to your history.",
  "Giriş yapmadan da raporu JSON olarak indirebilirsiniz.": "You can still download the report as JSON without signing in.",
  "Rapor kaydetme bilgisi": "Report saving notice",
  "Ana Sayfaya Dön": "Back to Home",
  "Rapora Dön": "Back to Report",
}

const UiContext = createContext<Preferences | null>(null)
const getSaved = (key: string): string | null => {
  try { return localStorage.getItem(key) } catch { return null }
}
const save = (key: string, value: string) => {
  try { localStorage.setItem(key, value) } catch { /* storage may be unavailable */ }
}

export function UiProvider({ children }: { children: ReactNode }) {
  const [locale, setLocale] = useState<Locale>(() => getSaved("accesslab:locale") === "en" ? "en" : "tr")
  const [theme, setTheme] = useState<Theme>(() => getSaved("accesslab:theme") === "light" ? "light" : "dark")
  const [motionOn, setMotionOn] = useState(() => getSaved("accesslab:motion") !== "off")
  useLayoutEffect(() => {
    document.documentElement.lang = locale
    save("accesslab:locale", locale)
  }, [locale])
  useLayoutEffect(() => {
    document.documentElement.classList.toggle("light", theme === "light")
    document.documentElement.classList.toggle("dark", theme === "dark")
    save("accesslab:theme", theme)
  }, [theme])
  useEffect(() => {
    document.documentElement.dataset.ambientMotion = motionOn ? "on" : "off"
    save("accesslab:motion", motionOn ? "on" : "off")
  }, [motionOn])
  const value = useMemo<Preferences>(() => ({
    locale, setLocale, theme, setTheme, motionOn, setMotionOn,
    t: (str) => locale === "en" ? (translations[str] ?? str) : str,
  }), [locale, theme, motionOn])
  return <UiContext.Provider value={value}>{children}</UiContext.Provider>
}

const defaultPreferences: Preferences = {
  locale: "tr", setLocale: () => {},
  theme: "dark", setTheme: () => {},
  motionOn: true, setMotionOn: () => {},
  t: (str) => str,
}

export function useUi() {
  const value = useContext(UiContext)
  return value ?? defaultPreferences
}
