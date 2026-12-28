import { useEffect, useRef, useState, type FormEvent } from "react"
import {
  ArrowUpRight,
  CheckCircle2,
  ChevronDown,
  ClipboardCheck,
  Code2,
  Download,
  History,
  Loader2,
  LogIn,
  Moon,
  Pause,
  Play,
  Presentation,
  ScanSearch,
  ShieldCheck,
  Sparkles,
  Sun,
  User,
  UserPlus,
} from "lucide-react"

import { AuthPanel } from "@/components/auth/auth-panel"
import { AppSidebar, type SidebarDestination } from "@/components/layout/app-sidebar"
import { ElasticGrid } from "@/components/layout/elastic-grid"
import { ReportHistory } from "@/components/reports/report-history"
import { ScanReport } from "@/components/reports/scan-report"
import { ScanResults } from "@/components/scan/scan-results"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar"
import { TooltipProvider } from "@/components/ui/tooltip"
import { useScan, type ScanExecutor } from "@/hooks/use-scan"
import { AuthProvider, useAuth } from "@/lib/auth-context"
import { downloadScanResultJson } from "@/lib/export-json"
import { UiProvider, useUi } from "@/lib/ui-preferences"
import type { ExplanationAdapter } from "@/services/ai-adapter"
import type { AuthApiClient } from "@/services/auth-api"
import {
  DEFAULT_DEMO_URL,
  DEMO_TARGETS,
} from "@/services/demo-targets"
import { hasRemoteScanApi } from "@/services/scan-target"
import type { ScanResult } from "@/types/scan"

export interface AppProps {
  scanExecutor?: ScanExecutor
  explanationAdapter?: ExplanationAdapter
  authClient?: AuthApiClient
}

type AppView = "home" | "report" | "history" | "account"

function AppContent({ scanExecutor, explanationAdapter }: Omit<AppProps, "authClient">) {
  const { locale, setLocale, theme, setTheme, motionOn, setMotionOn, t } = useUi()
  const { user, saveReport } = useAuth()
  const [targetUrl, setTargetUrl] = useState<string>(DEFAULT_DEMO_URL)
  const [activeFeature, setActiveFeature] = useState(0)
  const { state, lastSuccessfulResult, isLoading, runScan, loadSavedResult } = useScan(scanExecutor)
  const remoteScanEnabled = hasRemoteScanApi()
  const [view, setView] = useState<AppView>("home")
  const [authMode, setAuthMode] = useState<"login" | "register">("login")
  const [saveNotice, setSaveNotice] = useState<"idle" | "saving" | "saved" | "error">("idle")
  const showingResults = view === "report" && lastSuccessfulResult !== null
  const reportHeadingRef = useRef<HTMLHeadingElement>(null)
  const historyHeadingRef = useRef<HTMLHeadingElement>(null)
  const accountHeadingRef = useRef<HTMLHeadingElement>(null)
  const openedFromHistoryRef = useRef(false)
  const lastSavedKeyRef = useRef<string | null>(null)

  useEffect(() => {
    if (showingResults && state.status === "success") {
      reportHeadingRef.current?.focus()
    }
  }, [showingResults, state.status])

  useEffect(() => {
    if (view === "history") historyHeadingRef.current?.focus()
    if (view === "account") accountHeadingRef.current?.focus()
  }, [view])

  useEffect(() => {
    if (state.status === "success") {
      setView("report")
    }
  }, [state])

  useEffect(() => {
    if (state.status !== "success" || !user || openedFromHistoryRef.current) return
    const saveKey = `${state.result.targetUrl}|${state.result.scannedAt}`
    if (lastSavedKeyRef.current === saveKey) return
    lastSavedKeyRef.current = saveKey
    let cancelled = false
    setSaveNotice("saving")
    void saveReport(state.result)
      .then((saved) => {
        if (!cancelled) setSaveNotice(saved ? "saved" : "idle")
      })
      .catch(() => {
        if (!cancelled) setSaveNotice("error")
      })
    return () => {
      cancelled = true
    }
  }, [saveReport, state, user])

  const handleNavigation = (destination: SidebarDestination) => {
    if (destination === "history") {
      setView("history")
      window.setTimeout(() => window.scrollTo?.({ top: 0 }), 0)
      return
    }
    if (destination === "login") {
      setAuthMode("login")
      setView("account")
      window.setTimeout(() => window.scrollTo?.({ top: 0 }), 0)
      return
    }
    if (destination === "register") {
      setAuthMode("register")
      setView("account")
      window.setTimeout(() => window.scrollTo?.({ top: 0 }), 0)
      return
    }
    if (destination === "account") {
      setView("account")
      window.setTimeout(() => window.scrollTo?.({ top: 0 }), 0)
      return
    }
    const shouldShowReport = (destination === "findings" || destination === "reports") && lastSuccessfulResult !== null
    setView(shouldShowReport ? "report" : "home")
    const targetId = destination === "home" ? "overview" : destination === "scan" ? "new-scan" : destination === "about" ? "about" : destination
    window.setTimeout(() => {
      const targetElement = document.getElementById(shouldShowReport ? targetId : destination === "findings" || destination === "reports" ? "overview" : targetId)
      targetElement?.scrollIntoView?.({ block: "start" })
    }, 0)
  }

  const startFreshScan = (url: string) => {
    openedFromHistoryRef.current = false
    setSaveNotice("idle")
    void runScan(url)
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    startFreshScan(targetUrl)
  }

  const handleSelectDemo = (url: string) => {
    setTargetUrl(url)
    startFreshScan(url)
  }

  const handleRescan = () => {
    if (!lastSuccessfulResult || isLoading) return
    setTargetUrl(lastSuccessfulResult.targetUrl)
    startFreshScan(lastSuccessfulResult.targetUrl)
  }

  const handleRetry = () => {
    if (isLoading) return
    const retryTarget = state.status === "error" ? state.targetUrl : targetUrl
    setTargetUrl(retryTarget)
    startFreshScan(retryTarget)
  }

  const handleOpenSavedReport = (result: ScanResult) => {
    openedFromHistoryRef.current = true
    lastSavedKeyRef.current = `${result.targetUrl}|${result.scannedAt}`
    setSaveNotice("saved")
    setTargetUrl(result.targetUrl)
    loadSavedResult(result)
    setView("report")
    window.setTimeout(() => window.scrollTo?.({ top: 0 }), 0)
  }

  return (
    <TooltipProvider>
      <SidebarProvider defaultOpen={false}>
        <AppSidebar onNavigate={handleNavigation} />

        <SidebarInset id="main-content" tabIndex={-1} className="accesslab-shell">
          <div className="accesslab-ambient" aria-hidden="true"><ElasticGrid motionOn={motionOn} /></div>
          <header className="accesslab-topbar sticky top-0 z-10 flex h-16 items-center gap-3 border-b px-4 sm:px-8">
            <SidebarTrigger />
            <button
              type="button"
              onClick={() => handleNavigation("home")}
              className="rounded-sm font-semibold tracking-tight hover:opacity-85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              Access<span className="text-primary">Lab</span>
            </button>
            <div className="ml-auto flex items-center gap-1.5">
              <button type="button" className="accesslab-pref-button" onClick={() => setMotionOn(!motionOn)} aria-label={t(motionOn ? "Arka plan hareketini durdur" : "Arka plan hareketini başlat")} title={t(motionOn ? "Arka plan hareketini durdur" : "Arka plan hareketini başlat")} aria-pressed={!motionOn}>
                {motionOn ? <Pause className="size-4" aria-hidden="true" /> : <Play className="size-4" aria-hidden="true" />}
              </button>
              <button type="button" className="accesslab-pref-button" onClick={() => setTheme(theme === "dark" ? "light" : "dark")} aria-label={t(theme === "dark" ? "Açık tema" : "Koyu tema")} title={t(theme === "dark" ? "Açık tema" : "Koyu tema")}>
                {theme === "dark" ? <Sun className="size-4" aria-hidden="true" /> : <Moon className="size-4" aria-hidden="true" />}
              </button>
              <button type="button" className="accesslab-pref-button accesslab-lang-button" onClick={() => setLocale(locale === "tr" ? "en" : "tr")} aria-label={t(locale === "tr" ? "Dil: Türkçe" : "Dil: İngilizce")} title={t(locale === "tr" ? "Dil: Türkçe" : "Dil: İngilizce")}>{locale.toUpperCase()}</button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => handleNavigation(user ? "account" : "login")}
                className="max-w-[10rem]"
              >
                {user ? <User className="size-3.5 shrink-0" aria-hidden="true" /> : <LogIn className="size-3.5 shrink-0" aria-hidden="true" />}
                <span className="truncate">{user ? (user.name || user.email) : t("Giriş Yap")}</span>
              </Button>
              <Badge variant="secondary" className="hidden sm:inline-flex">
                {t(remoteScanEnabled ? "Canlı tarama" : "Demo sürüm")}
              </Badge>
            </div>
          </header>

          <div
            id="overview"
            className={`accesslab-page-layout mx-auto w-full max-w-[1680px] flex-1 px-4 py-6 sm:px-8 lg:px-12 lg:py-10 ${showingResults ? "accesslab-report-page space-y-9" : view === "home" ? "accesslab-home-page" : "space-y-8"}`}
          >
            {view === "history" && (
              <ReportHistory
                headingRef={historyHeadingRef}
                onOpenReport={handleOpenSavedReport}
                onOpenAccount={() => handleNavigation("account")}
                onNewScan={() => handleNavigation("scan")}
              />
            )}

            {view === "account" && (
              <AuthPanel
                headingRef={accountHeadingRef}
                initialMode={authMode}
                onOpenHistory={() => handleNavigation("history")}
                onNewScan={() => handleNavigation("scan")}
                onBackHome={() => handleNavigation("home")}
                hasGuestReport={lastSuccessfulResult !== null}
                onBackToReport={() => setView("report")}
              />
            )}

            {view === "home" && !showingResults && (
              <>
                <section className="accesslab-hero">
                  <div className="relative z-10 max-w-2xl space-y-4">
                    <span className="accesslab-kicker">
                      <Sparkles className="size-3.5" aria-hidden="true" />
                      WEB ACCESSIBILITY / ANALYSIS
                    </span>
                    <div className="space-y-3">
                      <h1 className="max-w-xl text-3xl font-semibold leading-tight tracking-tight sm:text-[2.75rem]">
                        {t("Erişilebilirliği ölç,")}
                        <span className="block text-primary">{t("sorunları görünür kıl.")}</span>
                      </h1>
                      <p className="max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base">
                        {remoteScanEnabled
                          ? t("Herkese açık bir web sitesini tarayın; sorunları, önem derecelerini ve çözüm önerilerini tek ekranda görün.")
                          : t("Demo sayfalarını tarayın; erişilebilirlik sorunlarını ve nasıl düzeltileceğini görün.")}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-5 gap-y-3 text-xs text-foreground/80 sm:text-sm">
                      <span className="inline-flex items-center gap-2"><ShieldCheck className="size-4 text-primary" aria-hidden="true" /> {t("WCAG odaklı inceleme")}</span>
                      <span className="inline-flex items-center gap-2"><ArrowUpRight className="size-4 text-primary" aria-hidden="true" /> {t("Açıklanabilir bulgular")}</span>
                    </div>
                  </div>
                  <div className="accesslab-hero-preview" aria-hidden="true">
                    <div className="accesslab-preview-browser">
                      <div className="accesslab-preview-dots"><i/><i/><i/></div>
                      <div className="accesslab-preview-url"><ScanSearch className="size-4" /> accesslab / inspect</div>
                      <div className="accesslab-preview-content">
                        <div className="accesslab-preview-line is-wide" />
                        <div className="accesslab-preview-line is-medium" />
                        <div className="accesslab-preview-line is-short" />
                        <div className="accesslab-preview-check"><ShieldCheck className="size-6" /></div>
                      </div>
                      <div className="accesslab-preview-sweep" />
                    </div>
                  </div>
                </section>

                <section id="new-scan" aria-labelledby="new-scan-title" className="accesslab-scan-composer scroll-mt-20">
                  <div className="accesslab-scan-intro">
                    <span className="accesslab-scan-mark" aria-hidden="true"><ScanSearch /></span>
                    <h2 id="new-scan-title">{t("Yeni Analiz")}</h2>
                    <p>{t("Adresini gir, sorunları keşfet, neyi düzelteceğini öğren.")}</p>
                  </div>
                  <div className="accesslab-scan-controls space-y-4">
                    <div
                      className="flex flex-wrap gap-2"
                      role="group"
                      aria-label={t("Hızlı demo sayfası seçimi")}
                    >
                      {DEMO_TARGETS.map((demo) => {
                        const isSelected = targetUrl === demo.url
                        return (
                          <Button
                            key={demo.id}
                            type="button"
                            variant={isSelected ? "default" : "outline"}
                            size="sm"
                            disabled={isLoading}
                            onClick={() => handleSelectDemo(demo.url)}
                          >
                            {t(demo.label)}
                          </Button>
                        )
                      })}
                    </div>

                    <form
                      onSubmit={handleSubmit}
                      className="flex flex-col gap-3 sm:flex-row"
                    >
                      <Input
                        aria-label={t("Analiz edilecek web sitesi adresi")}
                        className="accesslab-input"
                        placeholder="https://www.anadolu.edu.tr"
                        value={targetUrl}
                        onChange={(event) => setTargetUrl(event.target.value)}
                        disabled={isLoading}
                      />

                      <Button type="submit" disabled={isLoading}>
                        {isLoading ? (
                          <>
                            <Loader2
                              className="mr-2 size-4 animate-spin"
                              aria-hidden="true"
                            />
                            {t("Taranıyor...")}
                          </>
                        ) : (
                          <>
                            <ScanSearch
                              className="mr-2 size-4"
                              aria-hidden="true"
                            />
                            {t("Analiz Et")}
                          </>
                        )}
                      </Button>
                    </form>

                    <p className="text-sm text-muted-foreground">
                      {remoteScanEnabled ? (
                        <>
                          {t("Canlı HTTPS taraması aktif. Örnek:")} <code>https://www.anadolu.edu.tr</code>.
                        </>
                      ) : (
                        <>
                          {t("Demo taraması hazır. Harici URL taraması için sunucu bağlantısı gerekir.")}
                        </>
                      )}
                    </p>
                    {state.status === "idle" && <ScanResults state={state} onRetry={handleRetry} />}
                  </div>
                </section>
              </>
            )}

            {showingResults && (
              <div className="accesslab-results-navigation flex flex-wrap items-center justify-between gap-5">
                <div>
                  <p className="text-xs font-semibold tracking-[0.2em] text-primary">ACCESSLAB / REPORT</p>
                  <h1 ref={reportHeadingRef} tabIndex={-1} className="mt-2 text-4xl font-semibold tracking-tight outline-none sm:text-6xl">{t("Tarama tamamlandı.")}</h1>
                  <p className="mt-3 text-sm text-muted-foreground">{t("Analiz özeti, grafikler ve bulgular aşağıda.")}</p>
                  {user && saveNotice !== "idle" && (
                    <div className="mt-3 flex flex-wrap items-center gap-2 text-xs" role="status">
                      {saveNotice === "saving" && (
                        <Badge variant="secondary">
                          <Loader2 className="mr-1 size-3 animate-spin" aria-hidden="true" />
                          {t("Geçmişe kaydediliyor...")}
                        </Badge>
                      )}
                      {saveNotice === "saved" && (
                        <>
                          <Badge variant="secondary">
                            <CheckCircle2 className="mr-1 size-3 text-primary" aria-hidden="true" />
                            {t("Geçmişe kaydedildi")}
                          </Badge>
                          <Button type="button" variant="link" size="xs" onClick={() => handleNavigation("history")}>
                            <History className="mr-1 size-3" aria-hidden="true" />
                            {t("Geçmiş Raporları Gör")}
                          </Button>
                        </>
                      )}
                      {saveNotice === "error" && (
                        <Badge variant="destructive">{t("Geçmişe kaydedilemedi")}</Badge>
                      )}
                    </div>
                  )}
                </div>
                <Button variant="outline" type="button" onClick={() => handleNavigation("home")}>
                  <ScanSearch className="mr-2 size-4" aria-hidden="true" /> {t("Yeni analiz")}
                </Button>
              </div>
            )}

            {showingResults && !user && lastSuccessfulResult && (
              <div
                role="region"
                aria-label={t("Rapor kaydetme bilgisi")}
                className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-primary/30 bg-card/80 px-5 py-4"
              >
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-foreground">
                    {t("Bu raporu geçmişinize kaydetmek için giriş yapın.")}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {t("Giriş yapmadan da raporu JSON olarak indirebilirsiniz.")}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Button type="button" size="sm" onClick={() => handleNavigation("login")}>
                    <LogIn className="mr-1.5 size-4" aria-hidden="true" />
                    {t("Giriş Yap")}
                  </Button>
                  <Button type="button" variant="outline" size="sm" onClick={() => handleNavigation("register")}>
                    <UserPlus className="mr-1.5 size-4" aria-hidden="true" />
                    {t("Kayıt Ol")}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => downloadScanResultJson(lastSuccessfulResult)}
                    disabled={isLoading}
                  >
                    <Download className="mr-1.5 size-4" aria-hidden="true" />
                    {t("JSON İndir")}
                  </Button>
                </div>
              </div>
            )}

            {(view === "home" || view === "report") && state.status !== "idle" && (showingResults || state.status !== "success") && (
              <div className={showingResults ? "accesslab-report-story" : undefined}>
                <ScanResults state={state} onRetry={handleRetry} explanationAdapter={explanationAdapter} />
              </div>
            )}

            {showingResults && (
              <div className="accesslab-story-section accesslab-story-delay-4">
                <ScanReport result={lastSuccessfulResult} status={state.status} onRescan={handleRescan} />
              </div>
            )}

            {view === "home" && !showingResults && (
              <section aria-labelledby="workflow-title" className="accesslab-workflow scroll-mt-20">
                <div className="accesslab-workflow-heading">
                  <div>
                    <p className="accesslab-eyebrow">01 / {locale === "en" ? "HOW IT WORKS" : "NASIL ÇALIŞIR?"}</p>
                    <h2 id="workflow-title" className="text-3xl font-semibold tracking-tight sm:text-4xl">{t("Karmaşık kontroller,")} <span className="text-primary">{t("anlaşılır sonuçlar.")}</span></h2>
                  </div>
                  <p className="max-w-xs text-sm leading-relaxed text-muted-foreground">
                    {t("Adresini gir, sorunları keşfet, neyi düzelteceğini öğren.")}
                  </p>
                </div>
                <div className="accesslab-workflow-body">
                  <div role="group" aria-label={t("Analiz süreci")} className="accesslab-workflow-steps">
                    {[
                      { title: "Tara", icon: ScanSearch, short: "Canlı adres veya demo sayfası" },
                      { title: "Önceliklendir", icon: ClipboardCheck, short: "Önem derecesi ve etkilenen öğeler" },
                      { title: "Düzelt", icon: Code2, short: "WCAG referansları ve kod örnekleri" },
                    ].map((step, index) => (
                      <button
                        key={step.title}
                        type="button"
                        className={`accesslab-workflow-step ${activeFeature === index ? "is-active" : ""}`}
                        aria-pressed={activeFeature === index}
                        onClick={() => setActiveFeature(index)}
                      >
                        <span className="accesslab-step-index">0{index + 1}</span>
                        <span className="accesslab-workflow-step-copy">
                          <span className="font-semibold">{t(step.title)}</span>
                          <span className="text-xs text-muted-foreground">{t(step.short)}</span>
                        </span>
                        <step.icon className="size-5 shrink-0" aria-hidden="true" />
                      </button>
                    ))}
                  </div>
                  <div key={activeFeature} className="accesslab-workflow-stage" aria-live="off">
                    {activeFeature === 0 ? (
                      <>
                        <span className="accesslab-stage-tag">SCAN / INPUT</span>
                        <ScanSearch className="accesslab-stage-icon" aria-hidden="true" />
                        <p className="accesslab-stage-title">{t("Bir URL. Tek başlangıç noktası.")}</p>
                        <p className="accesslab-stage-desc">{t("Herkese açık bir adresi veya örnek sayfaları analiz etmek için seçebilirsin.")}</p>
                      </>
                    ) : activeFeature === 1 ? (
                      <>
                        <span className="accesslab-stage-tag">SCAN / RESULTS</span>
                        <div className="accesslab-stage-visual" aria-hidden="true"><i/><i/><i/></div>
                        <p className="accesslab-stage-title">{t("Önemli sorunları önce gör.")}</p>
                        <p className="accesslab-stage-desc">{t("Gerçek tarama sonuçları, önem derecesi ve etkilenen öğelere göre düzenlenir.")}</p>
                      </>
                    ) : (
                      <>
                        <span className="accesslab-stage-tag">SCAN / INSPECT</span>
                        <Code2 className="accesslab-stage-icon" aria-hidden="true" />
                        <p className="accesslab-stage-title">{t("Sorunu anlamaktan çözüme.")}</p>
                        <p className="accesslab-stage-desc">{t("Kod örneklerini ve kaynak bağlantılarını aynı inceleme alanında karşılaştır.")}</p>
                      </>
                    )}
                    <span className="accesslab-stage-count">0{activeFeature + 1} / 03</span>
                  </div>
                </div>
              </section>
            )}

            {view === "home" && !showingResults && (
              <section id="about" aria-labelledby="about-title" className="accesslab-about scroll-mt-20">
                <div className="accesslab-about-intro">
                  <p className="accesslab-eyebrow">02 / {locale === "en" ? "ABOUT" : "HAKKIMIZDA"}</p>
                  <h2 id="about-title" className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">{t("Erişilebilir bir web için")} <span className="text-primary">{t("birlikte üretiyoruz.")}</span></h2>
                  <p className="mt-5 max-w-md text-sm leading-relaxed text-muted-foreground">
                    {t("AccessLab, web sayfalarındaki erişilebilirlik sorunlarını görünür kılmak ve geliştiricilere çözüm yollarını göstermek için geliştirilmiş bir öğrenci projesidir.")}
                  </p>
                  <p className="mt-5 inline-flex items-center gap-2 text-xs text-muted-foreground">
                    <ShieldCheck className="size-4 text-primary" aria-hidden="true" />
                    {t("Otomatik analiz, manuel erişilebilirlik değerlendirmesinin yerini tutmaz.")}
                  </p>
                  <div className="mt-6">
                    <a
                      href="https://docs.google.com/gview?url=https%3A%2F%2Fmstcmrozk.github.io%2Faccess-lab%2Fsunum%2Faccesslab-sunum.pptx"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 rounded-lg border border-border bg-background/70 px-3.5 py-2 text-sm font-medium text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <Presentation className="size-4 text-primary" aria-hidden="true" />
                      <span>{t("Proje Sunumu")}</span>
                      <ArrowUpRight className="size-3.5 text-muted-foreground" aria-hidden="true" />
                    </a>
                  </div>
                </div>
                <details className="accesslab-about-team" open>
                  <summary className="accesslab-about-toggle">
                    <span className="flex flex-col gap-1">
                      <span className="text-lg font-semibold">{t("Proje ekibi")}</span>
                      <span className="text-xs text-muted-foreground">{t("Dört geliştirici · Ön-Yüz Yazılım Geliştirme")}</span>
                    </span>
                    <ChevronDown className="size-5 shrink-0" aria-hidden="true" />
                  </summary>
                  <ul className="accesslab-team-list">
                    {[
                      { name: "Azra Meryem Akgün", role: "UI/UX ve frontend" },
                      { name: "Atakan Albayrak", role: "Tarama motoru ve WCAG" },
                      { name: "İsra Nur Dörma", role: "AI açıklamaları ve değerlendirme" },
                      { name: "Mustafa Cumhur Özkaya", role: "Backend ve yayın" },
                    ].map((member, index) => (
                      <li key={member.name} className="accesslab-team-member">
                        <span className="accesslab-team-index">0{index + 1}</span>
                        <span className="flex min-w-0 flex-col gap-1">
                          <span className="font-medium">{member.name}</span>
                          <span className="text-xs text-muted-foreground">{t("Ön-Yüz Yazılım Geliştirme")} · {t(member.role)}</span>
                        </span>
                      </li>
                    ))}
                  </ul>
                </details>
              </section>
            )}

          </div>
        </SidebarInset>
      </SidebarProvider>
    </TooltipProvider>
  )
}

function App({ authClient, ...props }: AppProps) {
  return (
    <UiProvider>
      <AuthProvider client={authClient}>
        <AppContent {...props} />
      </AuthProvider>
    </UiProvider>
  )
}

export default App
