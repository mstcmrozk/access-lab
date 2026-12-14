import { useLayoutEffect, useRef, useState } from "react"
import { useUi } from "@/lib/ui-preferences"
import { ArrowLeft, ArrowUpRight, Code2, ExternalLink, ListFilter, ShieldAlert } from "lucide-react"
import { impactLabels } from "@/lib/scan-display"
import { Badge } from "@/components/ui/badge"
import type { Explanation } from "@/types/explanation"
import type { ImpactLevel, ScanResult, Violation } from "@/types/scan"

type Props = {
  scan: ScanResult
  explanations?: Partial<Record<string, Explanation>>
}

const impactColors: Record<ImpactLevel, string> = {
  critical: "#e17170",
  serious: "#efa66e",
  moderate: "#d7be74",
  minor: "#63b8a9",
  unknown: "#99a6b6",
}

function FindingDetails({
  violation,
  explanation,
  id,
}: {
  violation: Violation
  explanation?: Explanation
  id: string
}) {
  const { t } = useUi()
  return (
    <div id={id} className="space-y-6 py-4">
      <section aria-label={t("Kural bilgileri")} className="space-y-2">
        <h4 className="text-sm font-semibold">{t("Kural bilgileri")}</h4>
        <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
          <span className="rounded-md bg-muted px-2 py-1">{t("Kural:")} {violation.ruleId}</span>
          <span className="rounded-md bg-muted px-2 py-1">{t(impactLabels[violation.impact])}</span>
          <span className="rounded-md bg-muted px-2 py-1">{violation.nodeCount} {t("etkilenen öğe")}</span>
        </div>
        <p className="break-words text-xs text-muted-foreground">{t("WCAG etiketleri:")} {violation.wcagTags.join(", ") || "Belirtilmemiş"}</p>
        {violation.helpUrl.startsWith("https://") && (
          <a href={violation.helpUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 py-2 text-sm text-primary underline underline-offset-4">
            {t("Kuralın kaynak belgesi (yeni sekme)")} <ExternalLink className="size-3.5" aria-hidden="true" />
          </a>
        )}
      </section>
      <section aria-label={t("Çözüm önerisi")} className="space-y-3">
        <h4 className="text-sm font-semibold">{t("Çözüm önerisi")}</h4>
        {explanation ? (
          <>
            <Badge variant="secondary">{t(explanation.source === "static" ? "Statik açıklama" : "AI açıklaması")}</Badge>
            <p className="text-sm font-medium">{explanation.summary}</p>
            <p className="text-sm text-muted-foreground">{explanation.detail}</p>
            <p className="text-xs text-muted-foreground">{explanation.wcagRef}</p>
            <p className="flex items-center gap-2 text-xs font-medium"><Code2 className="size-4" aria-hidden="true" /> {t("Düzeltme örneği")}</p>
            <pre className="max-w-full overflow-x-auto rounded-lg border border-border bg-background p-3 text-xs"><code>{explanation.fixExample}</code></pre>
          </>
        ) : (
          <p className="text-sm text-muted-foreground">{t("Bu kural için henüz açıklama bulunmuyor. Kuralın kaynak belgesini inceleyebilirsiniz.")}</p>
        )}
      </section>
      <section aria-label={t("Etkilenen öğeler")} className="space-y-3">
        <h4 className="text-sm font-semibold">{t("Etkilenen öğeler")}</h4>
        {violation.nodes.length === 0 && <p className="text-sm text-muted-foreground">{t("Öğe ayrıntısı bulunmuyor.")}</p>}
        {violation.nodes.map((node, index) => (
          <article key={`${node.target.join(" ")}-${index}`} className="min-w-0 space-y-2 rounded-lg border border-border p-3">
            <h5 className="text-sm font-medium">{t("Öğe")} {index + 1}</h5>
            <p className="break-all text-xs text-muted-foreground">{t("Seçici:")} {node.target.join(" → ")}</p>
            <pre className="max-w-full overflow-x-auto rounded-lg bg-muted p-3 text-xs"><code>{node.html}</code></pre>
            <p className="whitespace-pre-line text-xs text-muted-foreground">{node.failureSummary}</p>
          </article>
        ))}
      </section>
    </div>
  )
}

export function FindingsPanel({ scan, explanations = {} }: Props) {
  const { t, locale } = useUi()
  const [impact, setImpact] = useState<ImpactLevel | "all">("all")
  const [selectedRuleId, setSelectedRuleId] = useState<string | null>(null)
  const detailHeadingRef = useRef<HTMLHeadingElement>(null)
  const triggers = useRef(new Map<string, HTMLButtonElement>())
  const pendingFocus = useRef<"detail" | { ruleId: string } | null>(null)
  const visibleFindings = scan.violations.filter((v) => impact === "all" || v.impact === impact)
  const selected = visibleFindings.find((v) => v.ruleId === selectedRuleId) ?? null
  const selectedDetailId = selected ? `finding-detail-${selected.ruleId.replace(/[^a-z0-9_-]/gi, "-")}` : undefined

  useLayoutEffect(() => {
    const destination = pendingFocus.current
    pendingFocus.current = null
    if (destination === "detail") detailHeadingRef.current?.focus()
    else if (destination) triggers.current.get(destination.ruleId)?.focus()
  }, [selectedRuleId])

  const closeDetails = () => {
    if (selectedRuleId) pendingFocus.current = { ruleId: selectedRuleId }
    setSelectedRuleId(null)
  }

  const handleImpactChange = (next: ImpactLevel | "all") => {
    setImpact(next)
    setSelectedRuleId(null)
  }

  return (
    <section aria-labelledby="findings-title" className="accesslab-inspector-workspace">
      <header className="mb-7 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h3 id="findings-title" className="flex items-center gap-2 text-2xl font-semibold tracking-tight">
            <ShieldAlert className="size-6 text-primary" aria-hidden="true" /> {t("Bulguları incele")}
          </h3>
          <p className="mt-2 text-sm text-muted-foreground">{t("Bir sorunu seçin; çözümü yanındaki inceleme alanında görüntüleyin.")}</p>
        </div>
        <span className="text-sm text-muted-foreground">{visibleFindings.length} / {scan.violations.length} {t("Bulgu türü")}</span>
      </header>
      <div className="accesslab-inspector-grid grid gap-7 lg:grid-cols-[minmax(280px,0.85fr)_minmax(0,1.15fr)] lg:gap-12">
        <div className={`min-w-0 ${selected ? "max-lg:hidden" : ""}`}>
          <label htmlFor="finding-impact" className="mb-2 flex items-center gap-2 text-sm font-medium">
            <ListFilter className="size-4" aria-hidden="true" /> {t("Önem derecesi")}
          </label>
          <select
            id="finding-impact"
            value={impact}
            onChange={(e) => handleImpactChange(e.target.value as ImpactLevel | "all")}
            className="mb-5 h-10 min-w-36 rounded-lg bg-muted px-3 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <option value="all">{t("Tümü")}</option>
            {Object.entries(impactLabels).map(([value, label]) => (
              <option key={value} value={value}>{t(label)}</option>
            ))}
          </select>
          <p role="status" className="sr-only">{locale === "en" ? `${visibleFindings.length} of ${scan.violations.length} finding types shown` : `${scan.violations.length} bulgu türünden ${visibleFindings.length} gösteriliyor.`}</p>
          <ul className="space-y-2" aria-label={locale === "en" ? "Accessibility findings filtered by severity" : "Önem derecesine göre filtrelenmiş erişilebilirlik bulguları"}>
            {visibleFindings.map((violation, index) => {
              const active = selectedRuleId === violation.ruleId
              return (
                <li key={violation.ruleId}>
                  <button
                    ref={(element) => {
                      if (element) triggers.current.set(violation.ruleId, element)
                      else triggers.current.delete(violation.ruleId)
                    }}
                    type="button"
                    className={`accesslab-inspector-item group flex w-full items-center gap-4 rounded-xl px-4 py-4 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ${active ? "is-selected" : ""}`}
                    aria-label={locale === "en" ? `${violation.ruleId}: ${active ? "close" : "open"} details` : `${violation.ruleId} bulgusunun detaylarını ${active ? "kapat" : "aç"}`}
                    aria-expanded={active}
                    aria-controls={active ? selectedDetailId : undefined}
                    onClick={() => {
                      if (active) closeDetails()
                      else {
                        pendingFocus.current = "detail"
                        setSelectedRuleId(violation.ruleId)
                      }
                    }}
                  >
                    <span className="font-mono text-xs text-muted-foreground">{String(index + 1).padStart(2, "0")}</span>
                    <span className="min-w-0 flex-1">
                      <span className="mb-1 flex items-center gap-2 text-xs">
                        <span className="size-2 rounded-full" style={{ backgroundColor: impactColors[violation.impact] }} aria-hidden="true" />
                        <span className="text-muted-foreground">{t(impactLabels[violation.impact])} · {violation.nodeCount} {t("öğe")}</span>
                      </span>
                      <span className="block text-sm font-medium leading-snug">{violation.description}</span>
                    </span>
                    <ArrowUpRight className="size-4 shrink-0 text-primary opacity-75" aria-hidden="true" />
                  </button>
                </li>
              )
            })}
          </ul>
          {visibleFindings.length === 0 && (
            <div className="py-8 text-sm text-muted-foreground">
              {scan.violations.length === 0
                ? t("Bu sonuçta otomatik bulgu bulunmuyor. Manuel kontroller yine de gereklidir.")
                : t("Seçilen önem derecesinde bulgu bulunamadı.")}
            </div>
          )}
        </div>
        <div className={`accesslab-inspector-detail min-w-0 lg:sticky lg:top-24 lg:self-start ${selected ? "" : "max-lg:hidden"}`}>
          {selected ? (
            <section aria-label={locale === "en" ? `${selected.ruleId} issue inspection` : `${selected.ruleId} bulgu incelemesi`} id={selectedDetailId}>
              <button type="button" onClick={closeDetails} className="mb-5 inline-flex min-h-10 items-center gap-2 text-sm text-primary lg:hidden">
                <ArrowLeft className="size-4" aria-hidden="true" /> {t("Bulgulara dön")}
              </button>
              <div className="mb-4 flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary">{t("SEÇİLİ BULGU")}</span>
                <span className="text-xs text-muted-foreground">{selected.ruleId}</span>
              </div>
              <h4 ref={detailHeadingRef} tabIndex={-1} className="mb-2 rounded-sm text-2xl font-semibold leading-snug focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring">{selected.description}</h4>
              <p className="mb-6 text-sm text-muted-foreground">{selected.help}</p>
              <FindingDetails violation={selected} explanation={explanations[selected.ruleId]} id={`${selectedDetailId}-body`} />
            </section>
          ) : (
            <div className="flex min-h-64 flex-col justify-center gap-4 rounded-xl bg-muted/30 p-8">
              <ShieldAlert className="size-9 text-primary" aria-hidden="true" />
              <h4 className="text-xl font-semibold">{t("Bir bulgu seçin")}</h4>
              <p className="max-w-sm text-sm text-muted-foreground">{t("Soldaki listeden bir sorun seçtiğinizde açıklama, WCAG referansı ve düzeltme örneği burada görüntülenecek.")}</p>
            </div>
          )}
        </div>
      </div>
      <p className="mt-8 text-xs text-muted-foreground">{t("Otomatik bulgu olmaması WCAG uyumluluğu garantisi değildir.")}</p>
    </section>
  )
}
