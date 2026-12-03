import { Fragment, useState } from "react"
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  ExternalLink,
  RefreshCw,
} from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { getFallbackExplanation } from "@/services/explanation"
import type { ImpactLevel, ScanResult, Violation } from "@/types/scan"
import type { ScanState } from "@/types/scan-state"

const IMPACT_META: Record<
  ImpactLevel,
  { label: string; variant: "destructive" | "secondary" | "outline" }
> = {
  critical: { label: "Kritik", variant: "destructive" },
  serious: { label: "Ciddi", variant: "destructive" },
  moderate: { label: "Orta", variant: "secondary" },
  minor: { label: "Düşük", variant: "outline" },
  unknown: { label: "Belirsiz", variant: "outline" },
}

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

function ViolationDetails({ violation }: { violation: Violation }) {
  const explanation = getFallbackExplanation(violation)

  return (
    <div className="space-y-3 rounded-md border bg-muted/30 p-4 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-muted-foreground">{violation.description}</p>
        {violation.helpUrl && (
          <a
            href={violation.helpUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-medium text-primary underline underline-offset-4"
          >
            WCAG / axe Kural Dokümanı
            <ExternalLink className="size-3.5" aria-hidden="true" />
          </a>
        )}
      </div>

      <div className="space-y-2 rounded border bg-background p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="font-medium text-foreground">{explanation.summary}</p>
          <Badge variant="secondary">
            {explanation.source === "ai" ? "AI Önerisi" : "Kural Tabanlı (Offline)"}
          </Badge>
        </div>
        <p className="text-xs text-muted-foreground">{explanation.detail}</p>
        <p className="text-xs font-medium text-muted-foreground">
          Referans: <span className="text-foreground">{explanation.wcagRef}</span>
        </p>
        {/* Guvenlik: Ornek cozum kodu daima duz metin olarak gosterilir, calistirilmaz. */}
        <pre className="overflow-x-auto rounded bg-muted p-2 text-xs text-foreground">
          <code>{explanation.fixExample}</code>
        </pre>
      </div>

      {violation.wcagTags.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {violation.wcagTags.map((tag) => (
            <Badge key={tag} variant="outline">
              {tag}
            </Badge>
          ))}
        </div>
      )}

      <div className="space-y-2">
        <p className="font-medium">
          Etkilenen DOM Öğeleri ({violation.nodes.length})
        </p>

        {violation.nodes.map((node, index) => (
          <div
            key={`${violation.ruleId}-node-${index}`}
            className="space-y-1.5 rounded border bg-background p-3"
          >
            <p className="text-xs font-medium text-muted-foreground">
              Seçici:{" "}
              <code className="rounded bg-muted px-1 py-0.5 text-foreground">
                {node.target.join(" > ") || "(belirtilmedi)"}
              </code>
            </p>

            {/* Guvenlik: Ham HTML asla innerHTML ile render edilmez; duz metin olarak gosterilir. */}
            <pre className="overflow-x-auto rounded bg-muted p-2 text-xs text-foreground">
              <code>{node.html}</code>
            </pre>

            {node.failureSummary && (
              <p className="whitespace-pre-line text-xs text-muted-foreground">
                {node.failureSummary}
              </p>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}

function SuccessView({ result }: { result: ScanResult }) {
  const [expandedRuleId, setExpandedRuleId] = useState<string | null>(null)

  const toggleRule = (ruleId: string) => {
    setExpandedRuleId((prev) => (prev === ruleId ? null : ruleId))
  }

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

      <section id="findings">
        <Card>
          <CardHeader>
            <CardTitle>Erişilebilirlik Bulguları</CardTitle>
          </CardHeader>

          <CardContent className="space-y-4">
            {result.violations.length === 0 ? (
              <div className="flex items-start gap-3 rounded-md border bg-muted/40 p-4">
                <CheckCircle2
                  className="mt-0.5 size-5 shrink-0 text-primary"
                  aria-hidden="true"
                />
                <div className="space-y-1 text-sm">
                  <p className="font-medium">
                    Otomatik taramada WCAG ihlali tespit edilmedi.
                  </p>
                  <p className="text-muted-foreground">
                    0 otomatik bulgu, sayfanın tamamen WCAG 2.2 uyumlu olduğu anlamına gelmez.
                    Aşağıdaki manuel kontrol alanları ayrıca doğrulanmalıdır.
                  </p>
                </div>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Kural</TableHead>
                    <TableHead>Sorun</TableHead>
                    <TableHead>Önem</TableHead>
                    <TableHead>Etkilenen Öğe</TableHead>
                    <TableHead className="text-right">Detay</TableHead>
                  </TableRow>
                </TableHeader>

                <TableBody>
                  {result.violations.map((violation) => {
                    const impactMeta = IMPACT_META[violation.impact]
                    const isExpanded = expandedRuleId === violation.ruleId

                    return (
                      <Fragment key={violation.ruleId}>
                        <TableRow>
                          <TableCell className="font-mono text-xs">
                            {violation.ruleId}
                          </TableCell>
                          <TableCell>{violation.help}</TableCell>
                          <TableCell>
                            <Badge variant={impactMeta.variant}>
                              {impactMeta.label}
                            </Badge>
                          </TableCell>
                          <TableCell>{violation.nodeCount}</TableCell>
                          <TableCell className="text-right">
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              aria-expanded={isExpanded}
                              onClick={() => toggleRule(violation.ruleId)}
                            >
                              {isExpanded ? (
                                <>
                                  Gizle
                                  <ChevronUp className="ml-1 size-4" aria-hidden="true" />
                                </>
                              ) : (
                                <>
                                  İncele
                                  <ChevronDown className="ml-1 size-4" aria-hidden="true" />
                                </>
                              )}
                            </Button>
                          </TableCell>
                        </TableRow>

                        {isExpanded && (
                          <TableRow>
                            <TableCell colSpan={5}>
                              <ViolationDetails violation={violation} />
                            </TableCell>
                          </TableRow>
                        )}
                      </Fragment>
                    )
                  })}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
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
