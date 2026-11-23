
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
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
  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b">
        <div className="mx-auto flex max-w-6xl items-center justify-between p-5">
          <h1 className="text-xl font-bold">AccessLab</h1>
          <Badge variant="secondary">Demo sürüm</Badge>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-8 p-6">
        <section className="space-y-3">
          <h2 className="text-3xl font-bold">
            Web Erişilebilirlik Analizi
          </h2>
          <p className="text-muted-foreground">
            Web sitelerindeki erişilebilirlik sorunlarını
            tespit edin ve çözüm önerilerini inceleyin.
          </p>
        </section>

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
              <Button disabled>Analiz Et</Button>
            </div>
            <p className="mt-3 text-sm text-muted-foreground">
              Tarama motoru henüz bağlanmadı.
              Aşağıda örnek sonuçlar gösteriliyor.
            </p>
          </CardContent>
        </Card>

        <section aria-labelledby="summary-title">
          <h2 id="summary-title" className="mb-4 text-xl font-semibold">
            Analiz Özeti
          </h2>

          <div className="grid gap-4 md:grid-cols-3">
            <Card>
              <CardHeader>
                <CardTitle>Toplam Bulgu Türü</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-bold">3</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Etkilenen Öğeler</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-bold">9</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Kritik / Ciddi</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-bold">2</p>
              </CardContent>
            </Card>
          </div>
        </section>

        <Card>
          <CardHeader>
            <CardTitle>Erişilebilirlik Bulguları</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Kural</TableHead>
                  <TableHead>Sorun</TableHead>
                  <TableHead>Önem</TableHead>
                  <TableHead>Etkilenen öğe</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {issues.map((issue) => (
                  <TableRow key={issue.id}>
                    <TableCell>{issue.id}</TableCell>
                    <TableCell>{issue.title}</TableCell>
                    <TableCell>
                      <Badge variant="outline">
                        {issue.severity}
                      </Badge>
                    </TableCell>
                    <TableCell>{issue.elements}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </main>
    </div>
  )
}

export default App
