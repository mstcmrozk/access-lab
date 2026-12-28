import { useState } from "react"
import {
  AlertCircle,
  Download,
  ExternalLink,
  History,
  Loader2,
  LogIn,
  RefreshCw,
  ScanSearch,
  Trash2,
} from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { useAuth } from "@/lib/auth-context"
import { downloadScanResultJson } from "@/lib/export-json"
import { formatScanTime } from "@/lib/scan-display"
import { useUi } from "@/lib/ui-preferences"
import type { ScanResult } from "@/types/scan"

export function ReportHistory({
  onOpenReport,
  onOpenAccount,
  onNewScan,
  headingRef,
}: {
  onOpenReport: (result: ScanResult) => void
  onOpenAccount: () => void
  onNewScan: () => void
  headingRef?: React.RefObject<HTMLHeadingElement | null>
}) {
  const {
    user,
    reports,
    isLoadingReports,
    reportsError,
    refreshReports,
    loadReport,
    deleteReport,
  } = useAuth()
  const { t } = useUi()

  const [busyId, setBusyId] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)

  const handleOpen = async (id: string) => {
    setActionError(null)
    setBusyId(id)
    try {
      const detail = await loadReport(id)
      onOpenReport(detail.result)
    } catch (error) {
      setActionError(error instanceof Error ? error.message : t("Rapor yüklenemedi."))
    } finally {
      setBusyId(null)
    }
  }

  const handleDownload = async (id: string) => {
    setActionError(null)
    setBusyId(id)
    try {
      const detail = await loadReport(id)
      downloadScanResultJson(detail.result)
    } catch (error) {
      setActionError(error instanceof Error ? error.message : t("Rapor indirilemedi."))
    } finally {
      setBusyId(null)
    }
  }

  const handleDelete = async (id: string) => {
    setActionError(null)
    setBusyId(id)
    try {
      await deleteReport(id)
    } catch (error) {
      setActionError(error instanceof Error ? error.message : t("Rapor silinemedi."))
    } finally {
      setBusyId(null)
    }
  }

  return (
    <section id="history" aria-labelledby="history-heading" className="mx-auto w-full max-w-5xl space-y-6 py-4">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">
            ACCESSLAB / {t("Raporlama")}
          </p>
          <h1
            ref={headingRef}
            id="history-heading"
            tabIndex={-1}
            className="flex items-center gap-2.5 text-3xl font-semibold tracking-tight outline-none sm:text-4xl"
          >
            <History className="size-7 text-primary" aria-hidden="true" />
            {t("Geçmiş Raporlar")}
          </h1>
          <p className="text-sm text-muted-foreground">
            {t("Hesabınızla yaptığınız tüm tarama raporlarına buradan ulaşabilirsiniz.")}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {user && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isLoadingReports}
              onClick={() => void refreshReports()}
            >
              <RefreshCw className={isLoadingReports ? "mr-1.5 size-4 animate-spin" : "mr-1.5 size-4"} aria-hidden="true" />
              {t("Yenile")}
            </Button>
          )}
          <Button type="button" variant="outline" size="sm" onClick={onNewScan}>
            <ScanSearch className="mr-1.5 size-4" aria-hidden="true" />
            {t("Yeni analiz")}
          </Button>
        </div>
      </div>

      {!user ? (
        <Card className="border-border bg-card">
          <CardHeader>
            <CardTitle className="text-xl">{t("Geçmiş raporlar için giriş yapın")}</CardTitle>
            <CardDescription className="text-sm text-muted-foreground">
              {t("E-posta ve şifrenizle giriş yaptığınızda tamamlanan her tarama raporu otomatik olarak hesabınıza kaydedilir.")}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button type="button" onClick={onOpenAccount}>
              <LogIn className="mr-2 size-4" aria-hidden="true" />
              {t("Giriş Yap / Kayıt Ol")}
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {(reportsError || actionError) && (
            <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-destructive/40 bg-destructive/10 p-3.5 text-sm text-destructive">
              <span className="flex items-center gap-2">
                <AlertCircle className="size-4 shrink-0" aria-hidden="true" />
                {actionError ?? reportsError}
              </span>
              {reportsError && (
                <Button type="button" variant="outline" size="sm" onClick={() => void refreshReports()}>
                  {t("Tekrar Dene")}
                </Button>
              )}
            </div>
          )}

          {isLoadingReports && reports.length === 0 ? (
            <Card className="border-border bg-card">
              <CardContent className="flex items-center gap-3 py-10 text-sm text-muted-foreground" role="status">
                <Loader2 className="size-4 animate-spin text-primary" aria-hidden="true" />
                <span>{t("Geçmiş raporlar yükleniyor...")}</span>
              </CardContent>
            </Card>
          ) : reports.length === 0 ? (
            <Card className="border-border bg-card">
              <CardHeader>
                <CardTitle className="text-lg">{t("Henüz kayıtlı rapor yok")}</CardTitle>
                <CardDescription className="text-sm text-muted-foreground">
                  {t("Bir web sayfasını veya demo hedefini taradığınızda sonuç otomatik olarak burada listelenir.")}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button type="button" onClick={onNewScan}>
                  <ScanSearch className="mr-2 size-4" aria-hidden="true" />
                  {t("Yeni analiz")}
                </Button>
              </CardContent>
            </Card>
          ) : (
            <ul className="space-y-3" aria-label={t("Kayıtlı tarama raporları")}>
              {reports.map((report) => {
                const isBusy = busyId === report.id
                return (
                  <li key={report.id}>
                    <Card className="border-border bg-card">
                      <CardContent className="flex flex-col gap-4 py-4 sm:flex-row sm:items-center sm:justify-between">
                        <div className="min-w-0 space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="truncate font-semibold">{report.targetTitle}</p>
                            <Badge variant={report.summary.violationRuleCount > 0 ? "destructive" : "secondary"}>
                              {report.summary.violationRuleCount} {t("bulgu türü")}
                            </Badge>
                          </div>
                          <p className="break-all text-xs text-muted-foreground">{report.targetUrl}</p>
                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                            <time dateTime={report.scannedAt}>{formatScanTime(report.scannedAt)}</time>
                            <span>
                              {report.summary.affectedNodeCount} {t("etkilenen öğe")}
                            </span>
                            <span>
                              {report.summary.passedRuleCount} {t("geçen kural")}
                            </span>
                          </div>
                        </div>

                        <div className="flex shrink-0 flex-wrap items-center gap-2">
                          <Button
                            type="button"
                            size="sm"
                            disabled={isBusy}
                            onClick={() => void handleOpen(report.id)}
                          >
                            {isBusy ? (
                              <Loader2 className="mr-1.5 size-3.5 animate-spin" aria-hidden="true" />
                            ) : (
                              <ExternalLink className="mr-1.5 size-3.5" aria-hidden="true" />
                            )}
                            {t("Raporu Aç")}
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={isBusy}
                            onClick={() => void handleDownload(report.id)}
                          >
                            <Download className="mr-1.5 size-3.5" aria-hidden="true" />
                            {t("JSON İndir")}
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            disabled={isBusy}
                            onClick={() => void handleDelete(report.id)}
                            aria-label={`${report.targetTitle} ${t("raporunu sil")}`}
                            className="text-muted-foreground hover:text-destructive"
                          >
                            <Trash2 className="mr-1.5 size-3.5" aria-hidden="true" />
                            {t("Sil")}
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      )}
    </section>
  )
}
