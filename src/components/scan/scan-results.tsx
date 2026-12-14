import { useEffect, useMemo, useRef, useState } from "react"
import { createPortal } from "react-dom"
import { useUi } from "@/lib/ui-preferences"
import {
  AlertCircle,
  ClipboardCheck,
  RefreshCw,
  CheckCircle2,
  ClipboardList,
  Layers3,
  ShieldAlert,
  ArrowUpRight,
  Terminal,
  Activity,
  Check,
  ScanSearch,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { FindingsPanel } from "@/components/findings/findings-panel"
import { formatScanTime, impactLabels } from "@/lib/scan-display"
import {
  getDefaultExplanationAdapter,
  resolveAllExplanations,
  type ExplanationAdapter,
} from "@/services/ai-adapter"
import { buildExplanationMap } from "@/services/explanation"
import type { Explanation } from "@/types/explanation"
import type { ImpactLevel, ScanResult } from "@/types/scan"
import type { ScanState } from "@/types/scan-state"

function LoadingSkeleton({ targetUrl }: { targetUrl: string }) {
  const { t } = useUi()
  const [seconds, setSeconds] = useState(0)
  const workspaceRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const timer = window.setInterval(() => setSeconds((value) => value + 1), 1000)
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const appRoot = document.getElementById("root")
    // Render the workspace outside #root so the underlying app can be made inert.
    appRoot?.setAttribute("inert", "")
    workspaceRef.current?.focus()
    return () => {
      window.clearInterval(timer)
      appRoot?.removeAttribute("inert")
      previousFocus?.focus()
    }
  }, [])

  const minutes = String(Math.floor(seconds / 60)).padStart(2, "0")
  const remainingSeconds = String(seconds % 60).padStart(2, "0")

  return (
    <section id="findings" aria-label={t("Analiz özeti yükleniyor")}>
      {createPortal(
        <div
          ref={workspaceRef}
          tabIndex={-1}
          role="dialog"
          aria-modal="true"
          aria-labelledby="scan-workspace-title"
          aria-describedby="scan-workspace-description"
          className="accesslab-scan-workspace"
        >
          <div className="accesslab-scan-workspace-grid" aria-hidden="true" />
          <header className="accesslab-scan-workspace-header relative z-10 flex items-center justify-between gap-3 border-b px-5 py-5 sm:px-10 lg:px-16">
            <div className="flex items-center gap-3">
              <span className="accesslab-scan-workspace-label flex size-10 items-center justify-center rounded-full border">
                <Terminal className="size-5 text-primary" aria-hidden="true" />
              </span>
              <div>
                <p className="font-mono text-xs tracking-[0.17em] text-muted-foreground">ACCESSLAB / LIVE ANALYSIS</p>
                <h2 id="scan-workspace-title" className="text-sm font-semibold text-foreground">{t("Tarama çalışma alanı")}</h2>
              </div>
            </div>
            <span className="flex items-center gap-2 font-mono text-xs text-primary">
              <span className="accesslab-live-dot size-2 rounded-full bg-primary" aria-hidden="true" />
              {t("İŞLENİYOR")}
            </span>
          </header>

          <div className="accesslab-scan-workspace-body relative z-10 mx-auto grid w-full max-w-[1600px] flex-1 items-center gap-8 px-5 py-9 sm:px-10 lg:grid-cols-[minmax(0,1fr)_minmax(260px,0.7fr)] lg:gap-16 lg:px-20">
            <div className="min-w-0 space-y-8">
              <div className="space-y-4">
                <p className="font-mono text-xs font-semibold tracking-[0.2em] text-primary">SCAN SESSION / RUNNING</p>
                <h3 className="max-w-2xl text-4xl font-semibold leading-tight tracking-tight text-foreground sm:text-6xl">
                  {t("Erişilebilirlik")}<br/><span className="text-primary">{t("analizi sürüyor.")}</span>
                </h3>
                <p id="scan-workspace-description" className="max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base">
                  {t("Sonuçlar hazırlanırken tarama devam ediyor. İşlem tamamlandığında rapor otomatik açılacak.")}
                </p>
              </div>

              <div className="max-w-2xl space-y-5 border-l border-border pl-5 font-mono sm:pl-7">
                <p className="break-all text-xs text-muted-foreground"><span className="text-primary">$</span> scan --target "{targetUrl}"</p>
                <div role="group" aria-label={t("Tarama durum ekranı")} className="space-y-5">
                  <div className="flex items-start gap-3 text-sm text-primary">
                    <Check className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                    <span>{t("Tarama isteği başlatıldı.")}</span>
                  </div>
                  <div className="flex items-start gap-3 text-sm text-foreground">
                    <Activity className="mt-0.5 size-4 shrink-0 animate-pulse motion-reduce:animate-none text-primary" aria-hidden="true" />
                    <span>{t("Hedef işleniyor; tarama sonucunu bekliyoruz")}<span className="accesslab-console-cursor" aria-hidden="true">_</span></span>
                  </div>
                  <div className="flex items-start gap-3 text-sm text-muted-foreground/70">
                    <span className="mt-0.5 size-4 shrink-0 rounded-full border border-border" aria-hidden="true" />
                    <span>{t("Sonuçlar alındığında bulgular gösterilecek.")}</span>
                  </div>
                </div>
                <p className="max-w-xl text-xs leading-relaxed text-muted-foreground">
                  {t("Sunucu henüz doğrulama, sayfa yükleme ve axe analizi aşamalarını ayrı ayrı bildirmiyor.")}{" "}
                  {t("Bu panel yalnızca bilinen işlem durumunu gösterir.")}
                </p>
              </div>
            </div>

            <div className="accesslab-scan-workspace-visual flex flex-col items-center justify-center gap-6" aria-hidden="true">
              <div className="accesslab-scan-radar accesslab-scan-radar-large">
                <div className="accesslab-scan-radar-line" />
                <ScanSearch className="size-14 text-primary" strokeWidth={1.2} />
              </div>
              <div className="text-center">
                <p className="font-mono text-5xl font-semibold tabular-nums tracking-tight text-foreground sm:text-6xl">{minutes}:{remainingSeconds}</p>
                <p className="mt-2 font-mono text-xs tracking-[0.2em] text-muted-foreground">{t("GEÇEN SÜRE")}</p>
              </div>
            </div>
          </div>
          <div className="relative z-10 h-1 w-full bg-muted" aria-hidden="true">
            <div className="accesslab-scan-indeterminate h-full w-1/3 bg-primary" />
          </div>
          <p role="status" className="sr-only">{t("Tarama devam ediyor. Bulgular yükleniyor.")}</p>
        </div>,
        document.body,
      )}
    </section>
  )
}

const severityLevels = ["critical", "serious", "moderate", "minor", "unknown"] as const
const severityColors: Record<ImpactLevel, string> = {
  critical: "#e17170",
  serious: "#efa66e",
  moderate: "#d7be74",
  minor: "#63b8a9",
  unknown: "#99a6b6",
}

/** Counts distinct violated axe rules, never computes a WCAG conformity score. */
function SeverityDistribution({ result }: { result: ScanResult }) {
  const { t } = useUi()
  const total = result.violations.length
  const counts = severityLevels.map((level) => ({
    level,
    count: result.violations.filter((violation) => violation.impact === level).length,
  }))
  const segments = counts.reduce<{ level: ImpactLevel; count: number; start: number }[]>((acc, item) => {
    const start = acc.length ? acc[acc.length - 1].start + acc[acc.length - 1].count : 0
    acc.push({ ...item, start })
    return acc
  }, [])

  return (
    <section aria-labelledby="severity-chart-title" className="grid gap-4 lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)]">
      <Card className="accesslab-panel">
        <CardHeader>
          <h3 id="severity-chart-title" className="text-base font-semibold">{t("Bulguların önem dağılımı")}</h3>
          <p className="text-xs text-muted-foreground">{t("İhlal kuralı türleri")}</p>
        </CardHeader>
        <CardContent className="flex flex-col items-center gap-4">
          <div className="relative aspect-square w-full max-w-56" role="img" aria-label={total === 0 ? (t("Otomatik bulgu yok")) : (t("Halka grafik: toplam") + ` ${total} ` + t("ihlal kuralı"))}>
            <svg viewBox="0 0 180 180" className="size-full" aria-hidden="true" focusable="false">
              <circle cx="90" cy="90" r="68" fill="none" stroke="currentColor" strokeOpacity="0.09" strokeWidth="19" />
              {total > 0 && segments.filter((item) => item.count > 0).map(({ level, count, start }) => (
                <circle
                  key={level}
                  cx="90"
                  cy="90"
                  r="68"
                  fill="none"
                  stroke={severityColors[level]}
                  strokeWidth="19"
                  pathLength={100}
                  strokeDasharray={`${(count / total) * 100} ${100 - (count / total) * 100}`}
                  strokeDashoffset={-((start / total) * 100)}
                  transform="rotate(-90 90 90)"
                />
              ))}
              <text x="90" y="88" fill="currentColor" textAnchor="middle" fontSize="33" fontWeight="700">{total}</text>
              <text x="90" y="109" fill="currentColor" opacity=".7" textAnchor="middle" fontSize="11">{t("bulgu türü")}</text>
            </svg>
          </div>
          <div className="flex flex-wrap justify-center gap-x-4 gap-y-2">
            {counts.filter((item) => item.count > 0).map(({ level, count }) => (
              <span key={level} className="inline-flex items-center gap-2 text-xs text-muted-foreground">
                <span className="size-2.5 rounded-full" style={{ backgroundColor: severityColors[level] }} aria-hidden="true" />
                {t(impactLabels[level])} <strong className="text-foreground">{count}</strong>
              </span>
            ))}
            {total === 0 && <span className="text-xs text-muted-foreground">{t("Otomatik bulgu yok")}</span>}
          </div>
        </CardContent>
      </Card>
      <Card className="accesslab-panel">
        <CardHeader>
          <h3 className="text-base font-semibold">{t("Önem derecelerine göre")}</h3>
          <p className="text-xs text-muted-foreground">{t("Her çubuk toplam bulgu türüne göre oranlanır.")}</p>
        </CardHeader>
        <CardContent>
          <ul aria-label={t("Önem derecelerine göre")} className="space-y-5">
            {counts.map(({ level, count }) => {
              const share = total ? (count / total) * 100 : 0
              return (
                <li key={level} className="space-y-2">
                  <div className="flex items-center justify-between gap-3 text-sm">
                    <span className="inline-flex items-center gap-2">
                      <span className="size-2.5 rounded-full" style={{ backgroundColor: severityColors[level] }} aria-hidden="true" />
                      {t(impactLabels[level])}
                    </span>
                    <span className="tabular-nums text-muted-foreground" aria-label={t(impactLabels[level]) + `: ${count} ${t("bulgu türü")}`}>{count} <span aria-hidden="true">/ {total}</span></span>
                  </div>
                  <div className="h-2.5 overflow-hidden rounded-full bg-muted" aria-hidden="true">
                    <div className="h-full rounded-full" style={{ width: `${share}%`, backgroundColor: severityColors[level] }} />
                  </div>
                </li>
              )
            })}
          </ul>
          <p className="mt-6 text-xs text-muted-foreground">{t("Bu grafik bir WCAG uyumluluk puanı değildir. Manuel doğrulama gerekir.")}</p>
        </CardContent>
      </Card>
    </section>
  )
}

function PriorityFindings({ result }: { result: ScanResult }) {
  const { t } = useUi()
  const ranks: Record<ImpactLevel, number> = { critical: 0, serious: 1, moderate: 2, minor: 3, unknown: 4 }
  const top = [...result.violations]
    .sort((a, b) => ranks[a.impact] - ranks[b.impact] || b.nodeCount - a.nodeCount)
    .slice(0, 3)
  return (
    <section aria-labelledby="priority-title" className="accesslab-priority">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h3 id="priority-title" className="text-base font-semibold">{t("Öncelikli bulgular")}</h3>
        <a href="#findings" className="inline-flex items-center gap-1 text-xs text-primary hover:underline">
          {t("Tüm bulguları gör")} <ArrowUpRight className="size-3.5" aria-hidden="true" />
        </a>
      </div>
      {top.length === 0 ? (
        <div className="flex items-start gap-3 rounded-xl border border-border bg-card p-4">
          <CheckCircle2 className="mt-0.5 size-5 text-primary" aria-hidden="true" />
          <p className="text-sm text-muted-foreground">{t("Otomatik ihlal bulunmadı. Manuel erişilebilirlik kontrolleri yine de gerekli.")}</p>
        </div>
      ) : (
        <ol className="grid gap-3 md:grid-cols-3">
          {top.map((violation, index) => (
            <li key={violation.ruleId} className="accesslab-priority-card">
              <div className="mb-3 flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-muted-foreground">{t("ÖNCELİK")} {index + 1}</span>
                <span className="rounded-full border px-2 py-1 text-xs font-medium" style={{ borderColor: severityColors[violation.impact], color: severityColors[violation.impact] }}>{t(impactLabels[violation.impact])}</span>
              </div>
              <h4 className="line-clamp-2 font-semibold leading-snug">{violation.description}</h4>
              <p className="mt-2 text-xs text-muted-foreground">{violation.nodeCount} {t("etkilenen öğe")} · {violation.ruleId}</p>
            </li>
          ))}
        </ol>
      )}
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
  const { t } = useUi()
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
    <div className="accesslab-results-layout space-y-10" aria-live="polite">
      <section aria-labelledby="summary-title" className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="min-w-0">
            <h2 id="summary-title" className="text-2xl font-semibold tracking-tight">{t("Analiz sonuçları")}</h2>
            <p className="mt-1 break-all text-xs text-muted-foreground">{result.targetTitle} · {formatScanTime(result.scannedAt)}</p>
          </div>
          <span className="rounded-full border border-border bg-card px-3 py-1 text-xs text-muted-foreground">{t("Otomatik tarama")}</span>
        </div>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {([
            { title: "İhlal Kuralı Sayısı", value: result.summary.violationRuleCount, icon: ShieldAlert, accent: "text-rose-300" },
            { title: "Etkilenen Öğe Sayısı", value: result.summary.affectedNodeCount, icon: Layers3, accent: "text-amber-300" },
            { title: "Geçen Otomatik Kurallar", value: result.summary.passedRuleCount, icon: CheckCircle2, accent: "text-primary" },
            { title: "İncelenmesi Gereken", value: result.summary.incompleteCount, icon: ClipboardList, accent: "text-emerald-200" },
          ]).map(({ title, value, icon: Icon, accent }) => (
            <Card key={title} className="accesslab-metric">
              <CardHeader className="flex flex-row items-center justify-between gap-2">
                <CardTitle className="text-xs font-medium text-muted-foreground">{t(title)}</CardTitle>
                <Icon className={`size-5 shrink-0 ${accent}`} aria-hidden="true" />
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-semibold tabular-nums">{value}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      <SeverityDistribution result={result} />
      <PriorityFindings result={result} />

      <section id="findings" className="scroll-mt-20">
        <FindingsPanel
          key={result.scannedAt + result.targetUrl}
          scan={result}
          explanations={explanations}
        />
      </section>

      <section aria-labelledby="manual-checks-title">
        <details className="rounded-xl border border-border bg-card p-4">
          <summary id="manual-checks-title" className="flex cursor-pointer items-center gap-2 font-semibold">
            <ClipboardCheck className="size-5 text-primary" aria-hidden="true" />
            {t("Manuel Kontrol Gerektiren WCAG 2.2 Alanları")}
            <span className="ml-auto text-xs font-normal text-muted-foreground">{result.manualChecksRequired.length} kontrol</span>
          </summary>
          <ul className="mt-4 list-disc space-y-2 pl-5 text-sm text-muted-foreground">
            {result.manualChecksRequired.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </details>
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
  const { t } = useUi()
  if (state.status === "idle") {
    return (
      <section id="findings" aria-live="polite" className="accesslab-idle-hint">
        <ScanSearch className="size-4 shrink-0 text-primary" aria-hidden="true" />
        <p className="text-sm text-muted-foreground">
          {t("Başlamak için yukarıdan bir demo sayfası seçip")}{" "}
          <strong className="font-medium text-foreground">{t("Analiz Et")}</strong>{" "}
          {t("düğmesine tıklayın.")}
        </p>
      </section>
    )
  }

  if (state.status === "loading") {
    return <LoadingSkeleton targetUrl={state.targetUrl} />
  }

  if (state.status === "error") {
    return (
      <section id="findings" role="alert" aria-live="assertive">
        <Card className="border-destructive/50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-destructive">
              <AlertCircle className="size-5" aria-hidden="true" />
              {t("Tarama Başarısız Oldu")}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-foreground">{state.message}</p>
            <p className="text-xs text-muted-foreground">
              {t("Hedef:")} <code>{state.targetUrl || "(boş)"}</code>
            </p>
            <Button type="button" variant="outline" size="sm" onClick={onRetry}>
              <RefreshCw className="mr-2 size-4" aria-hidden="true" />
              {t("Tekrar Dene")}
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
