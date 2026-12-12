import { useEffect, useMemo, useState } from "react"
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
import { formatScanTime, impactLabels } from "@/lib/scan-display"
import {
  getDefaultExplanationAdapter,
  resolveAllExplanations,
  type ExplanationAdapter,
} from "@/services/ai-adapter"
import { buildExplanationMap } from "@/services/explanation"
import type { Explanation } from "@/types/explanation"
import type { ScanResult } from "@/types/scan"
import type { ScanState } from "@/types/scan-state"

function LoadingSkeleton() {
  return (
    <section id="findings" className="scroll-mt-20 space-y-8">
      <p className="sr-only" role="status">Tarama devam ediyor. Bulgular yükleniyor.</p>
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
    </section>
  )
}

/**
 * This chart counts violated axe rules per impact level.
 * Bars represent proportions of violation RULES, not WCAG compliance.
 */
function SeverityDistribution({ result }: { result: ScanResult }) {
  const levels = ["critical", "serious", "moderate", "minor", "unknown"] as const
  const total = result.violations.length

  return (
    <section aria-labelledby="severity-chart-title">
      <Card className="accesslab-panel">
        <CardHeader>
          <h3 id="severity-chart-title" className="text-base font-semibold">Bulguların önem dağılımı</h3>
          <p className="text-sm text-muted-foreground">
            Etkilenen öğe değil, ihlal oluşturan kural sayıları gösterilir. Bu grafik bir WCAG uyumluluk puanı değildir.
          </p>
        </CardHeader>
        <CardContent>
          <ul aria-label="Önem derecesine göre ihlal kuralları" className="space-y-4">
            {levels.map((level) => {
              const count = result.violations.filter(v => v.impact === level).length
              const share = total ? Math.round((count / total) * 100) : 0
              return (
                <li key={level} className="grid grid-cols-[5.5rem_1fr_2rem] items-center gap-3 sm:grid-cols-[7rem_1fr_3rem]">
                  <span className="text-sm font-medium">{impactLabels[level]}</span>
                  <div className="h-2.5 overflow-hidden rounded-full bg-muted" aria-hidden="true">
                    <div className={`accesslab-severity-bar accesslab-severity-${level}`} style={{ width: `${share}%` }} />
                  </div>
                  <span className="text-right text-sm font-semibold tabular-nums" aria-label={`${impactLabels[level]}: ${count} bulgu türü`}>{count}</span>
                </li>
              )
            })}
          </ul>
          <p className="mt-4 text-xs text-muted-foreground">
            Toplam {total} ihlal kuralı · Geçen kurallar ve manuel kontroller bu dağılıma dahil değildir.
          </p>
        </CardContent>
      </Card>
    </section>
  )
}

function SuccessView({
  result,
  explanationAdapter,
}: {
  result: ScanResult
  explanationAdapter?: ExplanationAdapter
}) {
  const adapter = useMemo(
    () => explanationAdapter ?? getDefaultExplanationAdapter(),
    [explanationAdapter]
  )
  const scanKey = `${result.scannedAt}:${result.targetUrl}`
  const [remoteState, setRemoteState] = useState<{
    scanKey: string
    explanations: Partial<Record<string, Explanation>>
  } | null>(null)

  useEffect(() => {
    if (adapter.mode !== "remote" || result.violations.length === 0) {
      return
    }

    let cancelled = false
    void resolveAllExplanations(result.violations, adapter).then((resolved) => {
      if (!cancelled) {
        setRemoteState({ scanKey, explanations: resolved })
      }
    })

    return () => {
      cancelled = true
    }
  }, [adapter, result.violations, scanKey])

  const explanations =
    remoteState?.scanKey === scanKey
      ? remoteState.explanations
      : buildExplanationMap(result.violations)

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

      <SeverityDistribution result={result} />

      <section id="findings" className="scroll-mt-20">
        <FindingsPanel
          key={result.scannedAt + result.targetUrl}
          scan={result}
          explanations={explanations}
        />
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
  explanationAdapter,
}: {
  state: ScanState
  onRetry: () => void
  explanationAdapter?: ExplanationAdapter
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

  return (
    <SuccessView
      result={state.result}
      explanationAdapter={explanationAdapter}
    />
  )
}
