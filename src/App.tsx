import { useEffect, useRef, useState, type FormEvent } from "react"
import { ArrowUpRight, Loader2, ScanSearch, ShieldCheck, Sparkles } from "lucide-react"

import { AppSidebar, type SidebarDestination } from "@/components/layout/app-sidebar"
import { ScanReport } from "@/components/reports/scan-report"
import { ScanResults } from "@/components/scan/scan-results"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar"
import { TooltipProvider } from "@/components/ui/tooltip"
import { useScan, type ScanExecutor } from "@/hooks/use-scan"
import type { ExplanationAdapter } from "@/services/ai-adapter"
import {
  DEFAULT_DEMO_URL,
  DEMO_TARGETS,
} from "@/services/demo-targets"
import { hasRemoteScanApi } from "@/services/scan-target"

export interface AppProps {
  scanExecutor?: ScanExecutor
  explanationAdapter?: ExplanationAdapter
}

function App({ scanExecutor, explanationAdapter }: AppProps) {
  const [targetUrl, setTargetUrl] = useState<string>(DEFAULT_DEMO_URL)
  const { state, lastSuccessfulResult, isLoading, runScan } = useScan(scanExecutor)
  const remoteScanEnabled = hasRemoteScanApi()
  const [view, setView] = useState<"home" | "report">("home")
  const showingResults = view === "report" && lastSuccessfulResult !== null
  const reportHeadingRef = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    if (showingResults && state.status === "success") {
      reportHeadingRef.current?.focus()
    }
  }, [showingResults, state.status])

  useEffect(() => {
    if (state.status === "success") setView("report")
  }, [state])

  const handleNavigation = (destination: SidebarDestination) => {
    const shouldShowReport = (destination === "findings" || destination === "reports") && lastSuccessfulResult !== null
    setView(shouldShowReport ? "report" : "home")
    const targetId = destination === "home" ? "overview" : destination === "scan" ? "new-scan" : destination === "about" ? "about" : destination
    window.setTimeout(() => {
      const targetElement = document.getElementById(shouldShowReport ? targetId : destination === "findings" || destination === "reports" ? "overview" : targetId)
      targetElement?.scrollIntoView?.({ block: "start" })
    }, 0)
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    void runScan(targetUrl)
  }

  const handleSelectDemo = (url: string) => {
    setTargetUrl(url)
    void runScan(url)
  }

  const handleRescan = () => {
    if (!lastSuccessfulResult || isLoading) return
    setTargetUrl(lastSuccessfulResult.targetUrl)
    void runScan(lastSuccessfulResult.targetUrl)
  }

  const handleRetry = () => {
    if (isLoading) return
    const retryTarget = state.status === "error" ? state.targetUrl : targetUrl
    setTargetUrl(retryTarget)
    void runScan(retryTarget)
  }

  return (
    <TooltipProvider>
      <SidebarProvider defaultOpen={false}>
        <AppSidebar onNavigate={handleNavigation} />

        <SidebarInset id="main-content" tabIndex={-1} className="accesslab-shell">
          <header className="accesslab-topbar sticky top-0 z-10 flex h-16 items-center gap-3 border-b px-4 sm:px-8">
            <SidebarTrigger />
            <span className="font-semibold tracking-tight">Access<span className="text-primary">Lab</span></span>
            <Badge variant="secondary" className="ml-auto">
              {remoteScanEnabled ? "Canlı tarama" : "Demo sürüm"}
            </Badge>
          </header>

          <div
            id="overview"
            className={`accesslab-page-layout mx-auto w-full max-w-[1680px] flex-1 space-y-9 px-4 py-6 sm:px-8 lg:px-12 lg:py-10 ${showingResults ? "accesslab-report-page" : "accesslab-home-page"}`}
          >
            {!showingResults && <section className="accesslab-hero">
              <div className="relative z-10 max-w-2xl space-y-4">
                <span className="accesslab-kicker">
                  <Sparkles className="size-3.5" aria-hidden="true" />
                  WEB ACCESSIBILITY / ANALYSIS
                </span>
                <div className="space-y-3">
                  <h1 className="max-w-xl text-3xl font-semibold leading-tight tracking-tight sm:text-[2.75rem]">
                    Erişilebilirliği ölç,
                    <span className="block text-primary">sorunları görünür kıl.</span>
                  </h1>
                  <p className="max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base">
                    {remoteScanEnabled
                      ? "Herkese açık bir web sitesini tarayın; sorunları, önem derecelerini ve çözüm önerilerini tek ekranda görün."
                      : "Demo sayfalarını tarayın; erişilebilirlik sorunlarını ve nasıl düzeltileceğini görün."}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-x-5 gap-y-3 text-xs text-foreground/80 sm:text-sm">
                  <span className="inline-flex items-center gap-2"><ShieldCheck className="size-4 text-primary" aria-hidden="true" /> WCAG odaklı inceleme</span>
                  <span className="inline-flex items-center gap-2"><ArrowUpRight className="size-4 text-primary" aria-hidden="true" /> Açıklanabilir bulgular</span>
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
            </section>}

            {showingResults && (
              <div className="accesslab-results-navigation flex flex-wrap items-center justify-between gap-5">
                <div>
                  <p className="text-xs font-semibold tracking-[0.2em] text-primary">ACCESSLAB / REPORT</p>
                  <h1 ref={reportHeadingRef} tabIndex={-1} className="mt-2 text-4xl font-semibold tracking-tight outline-none sm:text-6xl">Tarama tamamlandı.</h1>
                  <p className="mt-3 text-sm text-muted-foreground">Analiz özeti, grafikler ve bulgular aşağıda.</p>
                </div>
                <Button variant="outline" type="button" onClick={() => handleNavigation("home") }>
                  <ScanSearch className="mr-2 size-4" aria-hidden="true" /> Yeni analiz
                </Button>
              </div>
            )}

            {!showingResults && (
              <>
            <section id="new-scan" className="scroll-mt-20">
              <Card className="accesslab-panel">
                <CardHeader>
                  <CardTitle className="text-lg font-semibold">Yeni Analiz</CardTitle>
                </CardHeader>

                <CardContent className="space-y-4">
                  <div
                    className="flex flex-wrap gap-2"
                    role="group"
                    aria-label="Hızlı demo sayfası seçimi"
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
                          {demo.label}
                        </Button>
                      )
                    })}
                  </div>

                  <form
                    onSubmit={handleSubmit}
                    className="flex flex-col gap-3 sm:flex-row"
                  >
                    <Input
                      aria-label="Analiz edilecek web sitesi adresi"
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
                          Taranıyor...
                        </>
                      ) : (
                        <>
                          <ScanSearch
                            className="mr-2 size-4"
                            aria-hidden="true"
                          />
                          Analiz Et
                        </>
                      )}
                    </Button>
                  </form>

                  <p className="text-sm text-muted-foreground">
                    {remoteScanEnabled ? (
                      <>
                        Canlı HTTPS taraması aktif. Örnek: <code>https://www.anadolu.edu.tr</code>.
                      </>
                    ) : (
                      <>
                        Demo taraması hazır. Harici URL taraması için sunucu bağlantısı gerekir.
                      </>
                    )}
                  </p>
                </CardContent>
              </Card>
            </section>

              </>
            )}

            {(showingResults || state.status !== "success") && (
              <div className={showingResults ? "accesslab-report-story" : undefined}>
                <ScanResults state={state} onRetry={handleRetry} explanationAdapter={explanationAdapter} />
              </div>
            )}
            {showingResults && (
              <div className="accesslab-story-section accesslab-story-delay-4">
                <ScanReport result={lastSuccessfulResult} status={state.status} onRescan={handleRescan} />
              </div>
            )}

            {!showingResults && <section id="about" className="scroll-mt-20">
              <Card className="accesslab-panel">
                <CardHeader>
                  <CardTitle>AccessLab Hakkında</CardTitle>
                </CardHeader>

                <CardContent className="space-y-6">
                  <p className="text-sm text-muted-foreground">
                    AccessLab, geliştiricilerin web sayfalarındaki erişilebilirlik
                    sorunlarını incelemesine ve çözüm yöntemlerini öğrenmesine
                    yardımcı olmak amacıyla geliştirilen bir öğrenci projesidir.
                  </p>

                  <div className="space-y-3">
                    <h3 className="font-semibold">Proje Ekibi</h3>
                    <ul className="grid gap-3 sm:grid-cols-2">
                      {[
                        { name: "Azra Meryem Akgün", role: "Arayüz tasarımı ve frontend" },
                        { name: "Atakan Albayrak", role: "Tarama motoru ve WCAG" },
                        { name: "İsra Nur Dörma", role: "AI açıklamaları ve değerlendirme" },
                        { name: "Mustafa Cumhur Özkaya", role: "Backend, entegrasyon ve yayın" },
                      ].map((member) => (
                        <li key={member.name} className="rounded-xl border bg-muted/30 p-4">
                          <p className="font-medium">{member.name}</p>
                          <p className="mt-1 text-sm text-muted-foreground">Ön-Yüz Yazılım Geliştirme</p>
                          <p className="mt-1 text-sm text-muted-foreground">{member.role}</p>
                        </li>
                      ))}
                    </ul>
                  </div>
                </CardContent>
              </Card>
            </section>}
          </div>
        </SidebarInset>
      </SidebarProvider>
    </TooltipProvider>
  )
}

export default App
