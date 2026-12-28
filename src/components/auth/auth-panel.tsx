import { useEffect, useState, type FormEvent } from "react"
import {
  AlertCircle,
  Eye,
  EyeOff,
  History,
  Loader2,
  Lock,
  LogIn,
  LogOut,
  Mail,
  ScanSearch,
  UserCheck,
  UserPlus,
} from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { useAuth } from "@/lib/auth-context"
import { useUi } from "@/lib/ui-preferences"

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function AuthPanel({
  onOpenHistory,
  onNewScan,
  headingRef,
  initialMode = "login",
  onBackHome,
  hasGuestReport = false,
  onBackToReport,
}: {
  onOpenHistory: () => void
  onNewScan: () => void
  headingRef?: React.RefObject<HTMLHeadingElement | null>
  initialMode?: "login" | "register"
  onBackHome?: () => void
  hasGuestReport?: boolean
  onBackToReport?: () => void
}) {
  const { apiAvailable, user, reports, isHydrating, login, register, logout } = useAuth()
  const { t } = useUi()

  const [mode, setMode] = useState<"login" | "register">(initialMode)
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    setMode(initialMode)
    setError(null)
  }, [initialMode])

  const switchMode = (next: "login" | "register") => {
    setMode(next)
    setError(null)
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!apiAvailable || submitting) return

    const trimmedEmail = email.trim().toLowerCase()
    if (!EMAIL_PATTERN.test(trimmedEmail)) {
      setError(t("Geçerli bir e-posta adresi girin."))
      return
    }
    if (password.length < 8) {
      setError(t("Şifre en az 8 karakter olmalıdır."))
      return
    }

    setError(null)
    setSubmitting(true)
    try {
      if (mode === "login") {
        await login(trimmedEmail, password)
      } else {
        await register(trimmedEmail, password, name.trim())
      }
      setPassword("")
      onOpenHistory()
    } catch (err) {
      setError(err instanceof Error ? err.message : t("İşlem tamamlanamadı."))
    } finally {
      setSubmitting(false)
    }
  }

  if (isHydrating) {
    return (
      <section id="account" aria-labelledby="account-heading" className="mx-auto w-full max-w-xl py-8">
        <Card className="border-border bg-card">
          <CardContent className="flex items-center gap-3 py-10 text-sm text-muted-foreground" role="status">
            <Loader2 className="size-4 animate-spin text-primary" aria-hidden="true" />
            <span>{t("Oturum kontrol ediliyor...")}</span>
          </CardContent>
        </Card>
      </section>
    )
  }

  if (user) {
    return (
      <section id="account" aria-labelledby="account-heading" className="mx-auto w-full max-w-2xl py-6">
        <Card className="border-border bg-card">
          <CardHeader className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-primary">
                <UserCheck className="size-4" aria-hidden="true" />
                {t("Hesap")}
              </div>
              <Badge variant="secondary">
                {reports.length} {t("kayıtlı rapor")}
              </Badge>
            </div>
            <CardTitle>
              <h1 ref={headingRef} id="account-heading" tabIndex={-1} className="text-2xl font-semibold tracking-tight outline-none sm:text-3xl">
                {user.name || user.email}
              </h1>
            </CardTitle>
            <CardDescription className="text-sm text-muted-foreground">
              {user.email}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <p className="rounded-lg border border-border bg-muted/30 p-4 text-sm text-muted-foreground">
              {t("Giriş yapmış durumdasınız. Tamamladığınız her tarama raporu otomatik olarak hesabınızın geçmiş raporlarına kaydedilir.")}
            </p>
            <div className="flex flex-wrap gap-3">
              <Button type="button" onClick={onOpenHistory}>
                <History className="mr-2 size-4" aria-hidden="true" />
                {t("Geçmiş Raporları Gör")}
              </Button>
              <Button type="button" variant="outline" onClick={onNewScan}>
                <ScanSearch className="mr-2 size-4" aria-hidden="true" />
                {t("Yeni analiz")}
              </Button>
              <Button type="button" variant="outline" onClick={logout} className="ml-auto">
                <LogOut className="mr-2 size-4" aria-hidden="true" />
                {t("Çıkış Yap")}
              </Button>
            </div>
          </CardContent>
        </Card>
      </section>
    )
  }

  return (
    <section id="account" aria-labelledby="account-heading" className="mx-auto w-full max-w-xl py-6">
      <Card className="border-border bg-card">
        <CardHeader className="space-y-3">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">
            ACCESSLAB / {t("Hesap")}
          </p>
          <CardTitle>
            <h1 ref={headingRef} id="account-heading" tabIndex={-1} className="text-2xl font-semibold tracking-tight outline-none sm:text-3xl">
              {mode === "login" ? t("Giriş Yap") : t("Kayıt Ol")}
            </h1>
          </CardTitle>
          <CardDescription className="text-sm text-muted-foreground">
            {t("E-posta ve şifrenizle giriş yaparak tüm tarama raporlarınızı hesabınızda saklayın.")}
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-5">
          <div className="grid grid-cols-2 gap-2 rounded-lg border border-border bg-muted/40 p-1" role="tablist" aria-label={t("Hesap işlemi seçimi")}>
            <Button
              type="button"
              role="tab"
              aria-selected={mode === "login"}
              variant={mode === "login" ? "default" : "ghost"}
              size="sm"
              onClick={() => switchMode("login")}
            >
              <LogIn className="mr-1.5 size-4" aria-hidden="true" />
              {t("Giriş Yap")}
            </Button>
            <Button
              type="button"
              role="tab"
              aria-selected={mode === "register"}
              variant={mode === "register" ? "default" : "ghost"}
              size="sm"
              onClick={() => switchMode("register")}
            >
              <UserPlus className="mr-1.5 size-4" aria-hidden="true" />
              {t("Kayıt Ol")}
            </Button>
          </div>

          {!apiAvailable && (
            <div role="status" className="flex items-start gap-2 rounded-lg border border-border bg-muted/40 p-3 text-sm text-muted-foreground">
              <AlertCircle className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
              <span>{t("Hesap sistemi için sunucu bağlantısı (VITE_SCAN_API_URL) gereklidir.")}</span>
            </div>
          )}

          {error && (
            <div role="alert" className="flex items-start gap-2 rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
              <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            {mode === "register" && (
              <div className="space-y-1.5">
                <label htmlFor="auth-name" className="text-sm font-medium">
                  {t("Ad Soyad (isteğe bağlı)")}
                </label>
                <Input
                  id="auth-name"
                  type="text"
                  autoComplete="name"
                  maxLength={80}
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="Örn. Ayşe Yılmaz"
                  disabled={!apiAvailable || submitting}
                />
              </div>
            )}

            <div className="space-y-1.5">
              <label htmlFor="auth-email" className="flex items-center gap-1.5 text-sm font-medium">
                <Mail className="size-3.5 text-muted-foreground" aria-hidden="true" />
                {t("E-posta")}
              </label>
              <Input
                id="auth-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="ornek@eposta.com"
                disabled={!apiAvailable || submitting}
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="auth-password" className="flex items-center gap-1.5 text-sm font-medium">
                <Lock className="size-3.5 text-muted-foreground" aria-hidden="true" />
                {t("Şifre")}
              </label>
              <div className="relative flex items-center">
                <Input
                  id="auth-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete={mode === "login" ? "current-password" : "new-password"}
                  minLength={8}
                  maxLength={128}
                  required
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="••••••••"
                  disabled={!apiAvailable || submitting}
                  className="pr-10"
                />
                <button
                  type="button"
                  className="absolute right-2 inline-flex size-7 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? t("Şifreyi gizle") : t("Şifreyi göster")}
                >
                  {showPassword ? <EyeOff className="size-4" aria-hidden="true" /> : <Eye className="size-4" aria-hidden="true" />}
                </button>
              </div>
              {mode === "register" && (
                <p className="text-xs text-muted-foreground">{t("En az 8 karakter.")}</p>
              )}
            </div>

            <Button type="submit" className="w-full" disabled={!apiAvailable || submitting}>
              {submitting ? (
                <>
                  <Loader2 className="mr-2 size-4 animate-spin" aria-hidden="true" />
                  {t("İşleniyor...")}
                </>
              ) : mode === "login" ? (
                <>
                  <LogIn className="mr-2 size-4" aria-hidden="true" />
                  {t("Giriş Yap")}
                </>
              ) : (
                <>
                  <UserPlus className="mr-2 size-4" aria-hidden="true" />
                  {t("Hesap Oluştur")}
                </>
              )}
            </Button>
          </form>

          {(onBackHome || (hasGuestReport && onBackToReport)) && (
            <div className="flex flex-wrap items-center justify-center gap-2 border-t border-border pt-4">
              {hasGuestReport && onBackToReport && (
                <Button type="button" variant="outline" size="sm" onClick={onBackToReport}>
                  {t("Rapora Dön")}
                </Button>
              )}
              {onBackHome && (
                <Button type="button" variant="ghost" size="sm" onClick={onBackHome}>
                  {t("Ana Sayfaya Dön")}
                </Button>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </section>
  )
}
