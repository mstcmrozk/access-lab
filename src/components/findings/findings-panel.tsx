import { useState } from "react"
import { ChevronDown, Code2, ExternalLink, ListFilter, ShieldAlert } from "lucide-react"
import { impactLabels } from "@/lib/scan-display"
import type { Explanation } from "@/types/explanation"
import type { ImpactLevel, ScanResult, Violation } from "@/types/scan"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader } from "@/components/ui/card"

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
  return (
    <div id={id} className="space-y-5 border-t border-border px-4 py-5 sm:px-5">
      <section aria-label="Kural bilgileri" className="space-y-2">
        <h4 className="text-sm font-semibold">Kural bilgileri</h4>
        <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
          <span className="rounded-md bg-muted px-2 py-1">Kural: {violation.ruleId}</span>
          <span className="rounded-md bg-muted px-2 py-1">{impactLabels[violation.impact]}</span>
          <span className="rounded-md bg-muted px-2 py-1">{violation.nodeCount} etkilenen öğe</span>
        </div>
        <p className="break-words text-xs text-muted-foreground">WCAG etiketleri: {violation.wcagTags.join(", ") || "Belirtilmemiş"}</p>
        {violation.helpUrl.startsWith("https://") && (
          <a href={violation.helpUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 py-2 text-sm text-primary underline underline-offset-4">
            Kuralın kaynak belgesi (yeni sekme) <ExternalLink className="size-3.5" aria-hidden="true" />
          </a>
        )}
      </section>
      <section aria-label="Çözüm önerisi" className="space-y-3">
        <h4 className="text-sm font-semibold">Çözüm önerisi</h4>
        {explanation ? (
          <>
            <Badge variant="secondary">{explanation.source === "static" ? "Statik açıklama" : "AI açıklaması"}</Badge>
            <p className="text-sm font-medium">{explanation.summary}</p>
            <p className="text-sm text-muted-foreground">{explanation.detail}</p>
            <p className="text-xs text-muted-foreground">{explanation.wcagRef}</p>
            <p className="flex items-center gap-2 text-xs font-medium"><Code2 className="size-4" aria-hidden="true" /> Düzeltme örneği</p>
            <pre className="max-w-full overflow-x-auto rounded-lg border border-border bg-background p-3 text-xs"><code>{explanation.fixExample}</code></pre>
          </>
        ) : (
          <p className="text-sm text-muted-foreground">Bu kural için henüz açıklama bulunmuyor. Kuralın kaynak belgesini inceleyebilirsiniz.</p>
        )}
      </section>
      <section aria-label="Etkilenen öğeler" className="space-y-3">
        <h4 className="text-sm font-semibold">Etkilenen öğeler</h4>
        {violation.nodes.length === 0 && <p className="text-sm text-muted-foreground">Öğe ayrıntısı bulunmuyor.</p>}
        {violation.nodes.map((node, index) => (
          <article key={`${node.target.join(" ")}-${index}`} className="min-w-0 space-y-2 rounded-lg border border-border p-3">
            <h5 className="text-sm font-medium">Öğe {index + 1}</h5>
            <p className="break-all text-xs text-muted-foreground">Seçici: {node.target.join(" → ")}</p>
            <pre className="max-w-full overflow-x-auto rounded-lg bg-muted p-3 text-xs"><code>{node.html}</code></pre>
            <p className="whitespace-pre-line text-xs text-muted-foreground">{node.failureSummary}</p>
          </article>
        ))}
      </section>
    </div>
  )
}

export function FindingsPanel({ scan, explanations = {} }: Props) {
  const [impact, setImpact] = useState<ImpactLevel | "all">("all")
  const [expandedRuleId, setExpandedRuleId] = useState<string | null>(null)
  const visibleFindings = scan.violations.filter(
    (violation) => impact === "all" || violation.impact === impact,
  )

  const handleImpactChange = (next: ImpactLevel | "all") => {
    setImpact(next)
    setExpandedRuleId(null)
  }

  return (
    <Card className="accesslab-panel">
      <CardHeader className="space-y-1">
        <h3 className="flex items-center gap-2 text-lg font-semibold">
          <ShieldAlert className="size-5 text-primary" aria-hidden="true" />
          Erişilebilirlik Bulguları
        </h3>
        <p className="text-xs text-muted-foreground">Bir bulguyu seçerek açıklamasını ve düzeltme önerisini aynı sayfada inceleyin.</p>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="flex flex-col gap-2">
            <label htmlFor="finding-impact" className="flex items-center gap-2 text-sm font-medium">
              <ListFilter className="size-4" aria-hidden="true" /> Önem derecesi
            </label>
            <select
              id="finding-impact"
              value={impact}
              onChange={(event) => handleImpactChange(event.target.value as ImpactLevel | "all")}
              className="h-10 rounded-lg border bg-background px-3 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              <option value="all">Tümü</option>
              {Object.entries(impactLabels).map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </div>
          <p role="status" className="text-sm text-muted-foreground">
            {scan.violations.length} bulgu türünden {visibleFindings.length} gösteriliyor.
          </p>
        </div>

        <ul className="space-y-3" aria-label="Önem derecesine göre filtrelenmiş erişilebilirlik bulguları">
          {visibleFindings.map((violation) => {
            const expanded = expandedRuleId === violation.ruleId
            const id = `finding-detail-${violation.ruleId.replace(/[^a-z0-9_-]/gi, "-")}`
            return (
              <li key={violation.ruleId} className="min-w-0 overflow-hidden rounded-xl border border-border bg-background/40">
                <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
                  <div className="min-w-0 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: impactColors[violation.impact] }} aria-hidden="true" />
                      <Badge variant="outline">{impactLabels[violation.impact]}</Badge>
                      <span className="text-xs text-muted-foreground">{violation.nodeCount} etkilenen öğe</span>
                    </div>
                    <h4 className="font-semibold leading-snug">{violation.description}</h4>
                    <p className="break-all font-mono text-xs text-muted-foreground">{violation.ruleId}</p>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    className="min-h-10 shrink-0"
                    aria-label={`${violation.ruleId} bulgusunun detaylarını ${expanded ? "kapat" : "aç"}`}
                    aria-expanded={expanded}
                    aria-controls={id}
                    onClick={() => setExpandedRuleId(expanded ? null : violation.ruleId)}
                  >
                    {expanded ? "Detayları kapat" : "Detayları aç"}
                    <ChevronDown className={`ml-2 size-4 transition-transform ${expanded ? "rotate-180" : ""}`} aria-hidden="true" />
                  </Button>
                </div>
                {expanded && <FindingDetails violation={violation} explanation={explanations[violation.ruleId]} id={id} />}
              </li>
            )
          })}
        </ul>
        {visibleFindings.length === 0 && (
          <div className="rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
            {scan.violations.length === 0
              ? "Bu sonuçta otomatik bulgu bulunmuyor. Manuel kontroller yine de gereklidir."
              : "Seçilen önem derecesinde bulgu bulunamadı."}
          </div>
        )}
        <p className="text-xs text-muted-foreground">Otomatik bulgu olmaması, WCAG uyumluluğu garantisi değildir.</p>
      </CardContent>
    </Card>
  )
}
