
import { useUi } from "@/lib/ui-preferences"
import { Download, FileBarChart2, RefreshCw } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { downloadScanResultJson } from "@/lib/export-json"
import { impactLabels, formatScanTime } from "@/lib/scan-display"
import type { ImpactLevel, ScanResult } from "@/types/scan"
import type { ScanStatus } from "@/types/scan-state"

type Props = {
  result: ScanResult | null
  status: ScanStatus
  onRescan: () => void
  onExportJson?: (result: ScanResult) => void
}

export function ScanReport({
  result,
  status,
  onRescan,
  onExportJson,
}: Props) {
  const { t } = useUi()
  const isLoading = status === "loading"

  const handleExport = () => {
    if (!result) return

    if (onExportJson) {
      onExportJson(result)
      return
    }

    downloadScanResultJson(result)
  }

  const metrics = result
    ? ([
        ["Bulgu türü", result.summary.violationRuleCount],
        ["Etkilenen öğe", result.summary.affectedNodeCount],
        ["Geçen otomatik kural", result.summary.passedRuleCount],
        ["İncelenmesi gereken", result.summary.incompleteCount],
      ] as const)
    : []

  return (
    <section
      id="reports"
      aria-labelledby="report-title"
      className="scroll-mt-20"
    >
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2
              id="report-title"
              className="flex items-center gap-2 text-xl font-semibold"
            >
              <FileBarChart2
                className="size-5 shrink-0"
                aria-hidden="true"
              />
              {t("Tarama Raporu")}
            </h2>

            {result && (
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  disabled={isLoading}
                  onClick={handleExport}
                  className="min-h-10"
                >
                  <Download aria-hidden="true" />
                  {t("JSON İndir")}
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  disabled={isLoading}
                  onClick={onRescan}
                  className="min-h-10"
                >
                  <RefreshCw
                    className={isLoading ? "animate-spin" : undefined}
                    aria-hidden="true"
                  />
                  {t(isLoading ? "Tarama sürüyor" : "Tekrar Tara")}
                </Button>
              </div>
            )}
          </div>
        </CardHeader>

        <CardContent className="space-y-6">
          {!result ? (
            <p className="text-muted-foreground">
              {isLoading
                ? t("İlk tarama sürüyor. Tamamlandığında rapor burada gösterilecek.")
                : t("Henüz rapor yok. Bir web sayfasını başarıyla taradıktan sonra rapor burada gösterilecek.")}
            </p>
          ) : (
            <>
              <div className="space-y-2 rounded-lg border bg-muted/30 p-4">
                <p className="font-medium">{result.targetTitle}</p>

                <p className="break-all text-muted-foreground">
                  {result.targetUrl}
                </p>

                <p className="text-sm text-muted-foreground">
                  Son başarılı tarama:{" "}
                  <time dateTime={result.scannedAt}>
                    {formatScanTime(result.scannedAt)}
                  </time>
                </p>

                {isLoading && (
                  <p role="status" className="text-sm">
                    Yeni tarama sürüyor; bu rapor son başarılı
                    taramanın sonuçlarını gösteriyor.
                  </p>
                )}

                {status === "error" && (
                  <p role="status" className="text-sm">
                    Son tarama başarısız oldu; önceki başarılı
                    rapor korunuyor.
                  </p>
                )}
              </div>

              <dl
                aria-label={t("Rapor özeti")}
                className="grid grid-cols-2 gap-3 lg:grid-cols-4"
              >
                {metrics.map(([label, value]) => (
                  <div key={label} className="rounded-lg border p-3">
                    <dt className="text-sm text-muted-foreground">
                      {t(label)}
                    </dt>
                    <dd className="mt-2 text-2xl font-bold">
                      {value}
                    </dd>
                  </div>
                ))}
              </dl>

              <section
                aria-labelledby="report-impact-title"
                className="space-y-3"
              >
                <h3
                  id="report-impact-title"
                  className="font-semibold"
                >
                  {t("Önem derecesine göre bulgu türleri")}
                </h3>

                <dl className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                  {(
                    Object.entries(impactLabels) as [
                      ImpactLevel,
                      string,
                    ][]
                  ).map(([impact, label]) => (
                    <div
                      key={impact}
                      className="rounded-lg bg-muted p-3"
                    >
                      <dt className="text-sm text-muted-foreground">
                        {t(label)}
                      </dt>
                      <dd className="mt-1 text-xl font-semibold">
                        {
                          result.violations.filter(
                            (violation) =>
                              violation.impact === impact
                          ).length
                        }
                      </dd>
                    </div>
                  ))}
                </dl>
              </section>

              <section
                aria-labelledby="report-findings-title"
                className="space-y-3"
              >
                <h3
                  id="report-findings-title"
                  className="font-semibold"
                >
                  {t("Rapor bulguları")}
                </h3>

                <p className="text-sm text-muted-foreground">
                  Tüm bulgular rapora dahildir; bulgular
                  tablosundaki filtre raporu değiştirmez.
                </p>

                {result.violations.length === 0 && (
                  <p>
                    Otomatik bulgu bulunmadı. Bu sonuç tam WCAG
                    uyumluluğu anlamına gelmez.
                  </p>
                )}

                {result.violations.map((violation) => (
                  <details
                    key={violation.ruleId}
                    className="rounded-lg border p-3"
                  >
                    <summary className="cursor-pointer break-words rounded-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring">
                      {violation.ruleId} —{" "}
                      {t(impactLabels[violation.impact])} —{" "}
                      {violation.nodeCount} {t("etkilenen öğe")}
                    </summary>

                    <div className="mt-4 space-y-3">
                      <p>{violation.description}</p>

                      <p className="text-sm text-muted-foreground">
                        {violation.help}
                      </p>

                      <p className="break-words text-sm">
                        {t("WCAG etiketleri:")}{" "}
                        {violation.wcagTags.join(", ") ||
                          "Belirtilmemiş"}
                      </p>

                      {violation.nodes.map((node, index) => (
                        <div
                          key={index}
                          className="min-w-0 space-y-2 rounded-lg bg-muted p-3"
                        >
                          <p className="break-all text-xs">
                            {t("Öğe")} {index + 1}:{" "}
                            {node.target.join(" → ") ||
                              t("Seçici belirtilmemiş")}
                          </p>

                          <pre className="overflow-x-auto text-xs">
                            <code>{node.html}</code>
                          </pre>

                          <p className="whitespace-pre-line text-sm">
                            {node.failureSummary}
                          </p>
                        </div>
                      ))}
                    </div>
                  </details>
                ))}
              </section>

              <section
                aria-labelledby="report-manual-title"
                className="space-y-3"
              >
                <h3
                  id="report-manual-title"
                  className="font-semibold"
                >
                  {t("Manuel kontrol listesi")}
                </h3>

                {result.manualChecksRequired.length > 0 ? (
                  <ul className="list-disc space-y-2 pl-5 text-sm text-muted-foreground">
                    {result.manualChecksRequired.map((check) => (
                      <li key={check}>{check}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    Bu sonuçta manuel kontrol maddesi
                    belirtilmemiş. Otomatik tarama tek başına
                    WCAG uyumluluğunu doğrulamaz.
                  </p>
                )}
              </section>

              <p className="text-xs text-muted-foreground">
                Rapor bu oturumdaki son başarılı taramaya aittir.
                Sayfa yenilenirse yeniden tarama gerekir.
              </p>
            </>
          )}
        </CardContent>
      </Card>
    </section>
  )
}
