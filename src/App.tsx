import { useState, type FormEvent } from "react"
import { Loader2, ScanSearch } from "lucide-react"

import { AppSidebar } from "@/components/layout/app-sidebar"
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

export interface AppProps {
  scanExecutor?: ScanExecutor
  explanationAdapter?: ExplanationAdapter
}

function App({ scanExecutor, explanationAdapter }: AppProps) {
  const [targetUrl, setTargetUrl] = useState<string>(DEFAULT_DEMO_URL)
  const { state, lastSuccessfulResult, isLoading, runScan } = useScan(scanExecutor)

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
      <SidebarProvider>
        <AppSidebar />

        <SidebarInset>
          <header className="sticky top-0 z-10 flex h-16 items-center gap-3 border-b bg-background px-6">
            <SidebarTrigger />
            <span className="font-semibold">AccessLab</span>
            <Badge variant="secondary" className="ml-auto">
              Demo sürüm
            </Badge>
          </header>

          <main
            id="overview"
            className="mx-auto w-full max-w-6xl flex-1 space-y-8 p-6"
          >
            <section className="space-y-3">
              <h1 className="text-3xl font-bold tracking-tight">
                Web Erişilebilirlik Analizi
              </h1>

              <p className="text-muted-foreground">
                Kontrollü demo sayfalarındaki erişilebilirlik sorunlarını
                axe-core ile tarayın, bulguları ve manuel kontrol alanlarını
                inceleyin.
              </p>
            </section>

            <section id="new-scan">
              <Card>
                <CardHeader>
                  <CardTitle>Yeni Analiz</CardTitle>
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
                      aria-label="Analiz edilecek demo sayfası adresi"
                      placeholder="/demos/demo-inaccessible.html"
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
                    Güvenlik kapsamı gereği bu sürümde yalnızca aynı kökendeki
                    kontrollü demo sayfaları (<code>/demos/demo-inaccessible.html</code>{" "}
                    ve <code>/demos/demo-accessible.html</code>) taranabilir.
                  </p>
                </CardContent>
              </Card>
            </section>

            <ScanResults
              state={state}
              onRetry={handleRetry}
              explanationAdapter={explanationAdapter}
            />

            <ScanReport result={lastSuccessfulResult} status={state.status} onRescan={handleRescan} />

            <section id="about">
              <Card>
                <CardHeader>
                  <CardTitle>AccessLab Hakkında</CardTitle>
                </CardHeader>

                <CardContent>
                  <p className="text-sm text-muted-foreground">
                    AccessLab, geliştiricilerin web sayfalarındaki erişilebilirlik
                    sorunlarını incelemesine ve çözüm yöntemlerini öğrenmesine
                    yardımcı olmak amacıyla geliştirilen bir öğrenci projesidir.
                  </p>
                </CardContent>
              </Card>
            </section>
          </main>
        </SidebarInset>
      </SidebarProvider>
    </TooltipProvider>
  )
}

export default App
