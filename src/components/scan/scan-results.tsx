import {
  AlertCircle,
  ClipboardCheck,
  RefreshCw,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { FindingsPanel } from "@/components/findings/findings-panel"
import { staticExplanations } from "@/data/static-explanations"
import type { ScanResult } from "@/types/scan"
import type { ScanState } from "@/types/scan-state"

function formatScanTime(isoString: string): string {
  const date = new Date(isoString)
  if (Number.isNaN(date.getTime())) {
    return isoString
  }
  return date.toLocaleString("tr-TR")
}

function LoadingSkeleton() {
  return (
    <div className="space-y-8" aria-busy="true" aria-live="polite">
      <section aria-label="Analiz özeti yükleniyor">
        <div className="grid gap-4 md:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <Card key={index}>
              <CardHeader>
                <Skeleton className="h-5 w-32" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-9 w-16" />
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      <section aria-label="Bulgular yükleniyor">
        <Card>
          <CardHeader>
            <Skeleton className="h-6 w-48" />
          </CardHeader>
          <CardContent className="space-y-3">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </CardContent>
        </Card>
      </section>
    </div>
  )
}

function SuccessView({ result }: { result: ScanResult }) {
  return (
    <div className="space-y-8" aria-live="polite">
      <section aria-labelledby="summary-title">
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 id="summary-title" className="text-xl font-semibold">
              Analiz Özeti
            </h2>
            <p className="text-sm text-muted-foreground">
              Hedef: <span className="font-medium text-foreground">{result.targetTitle}</span>{" "}
              (<code>{result.targetUrl}</code>) — {formatScanTime(result.scannedAt)}
            </p>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-medium text-muted-foreground">
                İhlal Kuralı Sayısı
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold">{result.summary.violationRuleCount}</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Etkilenen Öğe Sayısı
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold">{result.summary.affectedNodeCount}</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Geçen Otomatik Kurallar
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold">{result.summary.passedRuleCount}</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-medium text-muted-foreground">
                İncelenmesi Gereken
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold">{result.summary.incompleteCount}</p>
            </CardContent>
          </Card>
        </div>
      </section>

      <section id="findings" className="scroll-mt-20">
        <FindingsPanel key={result.scannedAt + result.targetUrl} scan={result} explanations={staticExplanations} />
      </section>

      <section aria-labelledby="manual-checks-title">
        <Card>
          <CardHeader>
            <CardTitle id="manual-checks-title" className="flex items-center gap-2">
              <ClipboardCheck className="size-5" aria-hidden="true" />
              Manuel Kontrol Gerektiren WCAG 2.2 Alanları
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="list-disc space-y-1.5 pl-5 text-sm text-muted-foreground">
              {result.manualChecksRequired.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </section>
    </div>
  )
}

export function ScanResults({
  state,
  onRetry,
}: {
  state: ScanState
  onRetry: () => void
}) {
  if (state.status === "idle") {
    return (
      <section id="findings" aria-live="polite">
        <Card>
          <CardHeader>
            <CardTitle>Analiz Sonuçları</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              Başlamak için yukarıdan bir demo sayfası seçip{" "}
              <strong className="font-medium text-foreground">Analiz Et</strong>{" "}
              düğmesine tıklayın.
            </p>
          </CardContent>
        </Card>
      </section>
    )
  }

  if (state.status === "loading") {
    return <LoadingSkeleton />
  }

  if (state.status === "error") {
    return (
      <section id="findings" role="alert" aria-live="assertive">
        <Card className="border-destructive/50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-destructive">
              <AlertCircle className="size-5" aria-hidden="true" />
              Tarama Başarısız Oldu
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-foreground">{state.message}</p>
            <p className="text-xs text-muted-foreground">
              Hedef: <code>{state.targetUrl || "(boş)"}</code>
            </p>
            <Button type="button" variant="outline" size="sm" onClick={onRetry}>
              <RefreshCw className="mr-2 size-4" aria-hidden="true" />
              Tekrar Dene
            </Button>
          </CardContent>
        </Card>
      </section>
    )
  }

  return <SuccessView result={state.result} />
}
