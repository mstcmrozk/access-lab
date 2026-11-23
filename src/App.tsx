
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"

const issues = [
  {
    id: "image-alt",
    title: "Görselde alternatif metin eksik",
    severity: "Ciddi",
    elements: 3,
  },
  {
    id: "label",
    title: "Form alanında erişilebilir etiket yok",
    severity: "Kritik",
    elements: 1,
  },
  {
    id: "color-contrast",
    title: "Yetersiz renk kontrastı",
    severity: "Orta",
    elements: 5,
  },
]

function App() {
  const totalElements = issues.reduce(
    (total, issue) => total + issue.elements,
    0
  )

  const highSeverityCount = issues.filter(
    (issue) =>
      issue.severity === "Kritik" ||
      issue.severity === "Ciddi"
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
                    Tarama motoru henüz bağlanmadı.
                    Aşağıda örnek sonuçlar gösteriliyor.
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
                      {issues.length}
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
                      {totalElements}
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

            <section id="findings">
              <Card>
                <CardHeader>
                  <CardTitle>
                    Erişilebilirlik Bulguları
                  </CardTitle>
                </CardHeader>

                <CardContent>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Kural</TableHead>
                        <TableHead>Sorun</TableHead>
                        <TableHead>Önem</TableHead>
                        <TableHead>
                          Etkilenen öğe
                        </TableHead>
                      </TableRow>
                    </TableHeader>

                    <TableBody>
                      {issues.map((issue) => (
                        <TableRow key={issue.id}>
                          <TableCell>
                            {issue.id}
                          </TableCell>

                          <TableCell>
                            {issue.title}
                          </TableCell>

                          <TableCell>
                            <Badge variant="outline">
                              {issue.severity}
                            </Badge>
                          </TableCell>

                          <TableCell>
                            {issue.elements}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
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
