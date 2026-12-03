import {
  SidebarProvider,
  SidebarInset,
  SidebarTrigger,
} from "@/components/ui/sidebar"
import { TooltipProvider } from "@/components/ui/tooltip"
import { AppSidebar } from "@/components/layout/app-sidebar"

import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { FindingsPanel } from "@/components/findings/findings-panel"
import { demoScan } from "@/data/demo-scan"
import { staticExplanations } from "@/data/static-explanations"

function App() {
  const highSeverityCount = demoScan.violations.filter(
    (violation) => violation.impact === "critical" || violation.impact === "serious",
  ).length

  return (
    <TooltipProvider>
      <SidebarProvider>
        <AppSidebar />

        <SidebarInset>
          <header className="sticky top-0 z-10 flex h-16 items-center gap-3 border-b bg-background px-6">
            <SidebarTrigger />
            <span className="font-semibold">
              AccessLab
            </span>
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
                Web sitelerindeki erişilebilirlik
                sorunlarını tespit edin ve çözüm
                önerilerini inceleyin.
              </p>
            </section>

            <section id="new-scan">
              <Card>
                <CardHeader>
                  <CardTitle>Yeni Analiz</CardTitle>
                </CardHeader>

                <CardContent>
                  <div className="flex flex-col gap-3 sm:flex-row">
                    <Input
                      aria-label="Analiz edilecek web sitesi adresi"
                      placeholder="https://example.com"
                      disabled
                    />

                    <Button disabled>
                      Analiz Et
                    </Button>
                  </div>

                  <p className="mt-3 text-sm text-muted-foreground">
                    İlk sürüm kontrollü demo sayfalarını kapsar. Tarama motoru henüz bağlanmadı;
                    aşağıdaki veriler arayüz geliştirmesi için hazırlanmış örneklerdir.
                  </p>
                </CardContent>
              </Card>
            </section>

            <section aria-labelledby="summary-title">
              <h2
                id="summary-title"
                className="mb-4 text-xl font-semibold"
              >
                Analiz Özeti
              </h2>

              <div className="grid gap-4 md:grid-cols-3">
                <Card>
                  <CardHeader>
                    <CardTitle>
                      Toplam Bulgu Türü
                    </CardTitle>
                  </CardHeader>

                  <CardContent>
                    <p className="text-3xl font-bold">
                      {demoScan.summary.violationRuleCount}
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>
                      Etkilenen Öğeler
                    </CardTitle>
                  </CardHeader>

                  <CardContent>
                    <p className="text-3xl font-bold">
                      {demoScan.summary.affectedNodeCount}
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>
                      Kritik / Ciddi
                    </CardTitle>
                  </CardHeader>

                  <CardContent>
                    <p className="text-3xl font-bold">
                      {highSeverityCount}
                    </p>
                  </CardContent>
                </Card>
              </div>
            </section>

            <section id="findings" className="scroll-mt-20">
              <FindingsPanel scan={demoScan} explanations={staticExplanations} />
            </section>

            <section aria-labelledby="manual-checks-title" className="space-y-3">
              <h2 id="manual-checks-title" className="text-xl font-semibold">Manuel kontrol gerekenler</h2>
              <ul className="list-disc space-y-2 pl-5 text-sm text-muted-foreground">
                {demoScan.manualChecksRequired.map((check) => <li key={check}>{check}</li>)}
              </ul>
            </section>

            <section id="about">
              <Card>
                <CardHeader>
                  <CardTitle>
                    AccessLab Hakkında
                  </CardTitle>
                </CardHeader>

                <CardContent>
                  <p className="text-sm text-muted-foreground">
                    AccessLab, geliştiricilerin web
                    sayfalarındaki erişilebilirlik
                    sorunlarını incelemesine ve
                    çözüm yöntemlerini öğrenmesine
                    yardımcı olmak amacıyla
                    geliştirilen bir öğrenci projesidir.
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
