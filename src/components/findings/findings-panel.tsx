import { useState } from "react"
import type { Explanation } from "@/types/explanation"
import type { ImpactLevel, ScanResult } from "@/types/scan"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Sheet, SheetClose, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger,
} from "@/components/ui/sheet"
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table"

const impactLabels: Record<ImpactLevel, string> = {
  critical: "Kritik",
  serious: "Ciddi",
  moderate: "Orta",
  minor: "Düşük",
  unknown: "Bilinmeyen",
}

type Props = {
  scan: ScanResult
  explanations?: Partial<Record<string, Explanation>>
}

export function FindingsPanel({ scan, explanations = {} }: Props) {
  const [impact, setImpact] = useState<ImpactLevel | "all">("all")
  const [selectedRuleId, setSelectedRuleId] = useState<string | null>(null)
  const visibleFindings = scan.violations.filter(
    (violation) => impact === "all" || violation.impact === impact,
  )
  const selected = scan.violations.find((violation) => violation.ruleId === selectedRuleId)
  const explanation = selected ? explanations[selected.ruleId] : undefined

  return (
    <Card>
      <CardHeader>
        <CardTitle>Erişilebilirlik Bulguları</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="flex flex-col gap-2">
            <label htmlFor="finding-impact" className="text-sm font-medium">Önem derecesi</label>
            <select
              id="finding-impact"
              value={impact}
              onChange={(event) => setImpact(event.target.value as ImpactLevel | "all")}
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

        <p className="text-xs text-muted-foreground sm:hidden">Tablonun diğer alanları için yatay kaydırın.</p>

        <Sheet>
          <Table>
            <caption className="sr-only">Önem derecesine göre filtrelenmiş erişilebilirlik bulguları</caption>
            <TableHeader>
              <TableRow>
                <TableHead>Kural</TableHead>
                <TableHead>Sorun</TableHead>
                <TableHead>Önem</TableHead>
                <TableHead>Etkilenen öğe</TableHead>
                <TableHead>İşlem</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {visibleFindings.map((violation) => (
                <TableRow key={violation.ruleId}>
                  <TableCell>{violation.ruleId}</TableCell>
                  <TableCell className="min-w-48 whitespace-normal">{violation.description}</TableCell>
                  <TableCell><Badge variant="outline">{impactLabels[violation.impact]}</Badge></TableCell>
                  <TableCell>{violation.nodeCount}</TableCell>
                  <TableCell>
                    <SheetTrigger
                      render={<Button variant="outline" className="min-h-10" />}
                      aria-label={`${violation.ruleId} bulgusunun detaylarını aç`}
                      onClick={() => setSelectedRuleId(violation.ruleId)}
                    >
                      Detayları aç
                    </SheetTrigger>
                  </TableCell>
                </TableRow>
              ))}
              {visibleFindings.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} className="py-8 text-center whitespace-normal">
                    {scan.violations.length === 0
                      ? "Bu sonuçta otomatik bulgu bulunmuyor. Manuel kontroller yine de gereklidir."
                      : "Seçilen önem derecesinde bulgu bulunamadı."}
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>

          <SheetContent showCloseButton={false} className="overflow-y-auto data-[side=right]:w-full data-[side=right]:sm:max-w-xl">
            <SheetHeader className="border-b">
              <SheetClose render={<Button variant="outline" className="mb-3 min-h-10 self-end" />}>
                Kapat
              </SheetClose>
              <SheetTitle>{selected?.description ?? "Bulgu detayı"}</SheetTitle>
              <SheetDescription>{selected?.help ?? "İncelenecek bulguyu seçin."}</SheetDescription>
            </SheetHeader>
            {selected && (
              <div className="space-y-6 px-4 pb-6">
                <section aria-label="Kural bilgileri" className="space-y-2">
                  <h3 className="font-semibold">Kural bilgileri</h3>
                  <p><strong>Kural:</strong> {selected.ruleId}</p>
                  <p><strong>Önem:</strong> {impactLabels[selected.impact]}</p>
                  <p><strong>Etkilenen öğe:</strong> {selected.nodeCount}</p>
                  <p className="break-words"><strong>WCAG etiketleri:</strong> {selected.wcagTags.join(", ") || "Belirtilmemiş"}</p>
                  {selected.helpUrl.startsWith("https://") && (
                    <a href={selected.helpUrl} target="_blank" rel="noopener noreferrer" className="inline-block py-2 underline underline-offset-4">
                      Kuralın kaynak belgesi (yeni sekme)
                    </a>
                  )}
                </section>
                <section aria-label="Çözüm önerisi" className="space-y-3">
                  <h3 className="font-semibold">Çözüm önerisi</h3>
                  {explanation ? (
                    <>
                      <Badge variant="secondary">{explanation.source === "static" ? "Statik açıklama" : "AI açıklaması"}</Badge>
                      <p>{explanation.summary}</p>
                      <p className="text-muted-foreground">{explanation.detail}</p>
                      <p className="text-sm">{explanation.wcagRef}</p>
                      <h4 className="font-medium">Düzeltme örneği</h4>
                      <pre className="overflow-x-auto rounded-lg bg-muted p-3 text-xs"><code>{explanation.fixExample}</code></pre>
                    </>
                  ) : <p>Bu kural için henüz açıklama bulunmuyor. Kuralın kaynak belgesini inceleyebilirsiniz.</p>}
                </section>
                <section aria-label="Etkilenen öğeler" className="space-y-4">
                  <h3 className="font-semibold">Etkilenen öğeler</h3>
                  {selected.nodes.length === 0 && <p>Öğe ayrıntısı bulunmuyor.</p>}
                  {selected.nodes.map((node, index) => (
                    <article key={`${node.target.join(" ")}-${index}`} className="space-y-2 rounded-lg border p-3">
                      <h4 className="font-medium">Öğe {index + 1}</h4>
                      <p className="break-all text-xs"><strong>Seçici:</strong> {node.target.join(" → ")}</p>
                      <pre className="overflow-x-auto rounded-lg bg-muted p-3 text-xs"><code>{node.html}</code></pre>
                      <p className="text-sm">{node.failureSummary}</p>
                    </article>
                  ))}
                </section>
              </div>
            )}
          </SheetContent>
        </Sheet>
        <p className="text-sm text-muted-foreground">Otomatik bulgu olmaması, WCAG uyumluluğu garantisi değildir.</p>
      </CardContent>
    </Card>
  )
}
