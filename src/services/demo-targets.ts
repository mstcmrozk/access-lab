export interface DemoTarget {
  id: "inaccessible" | "accessible"
  label: string
  url: string
  description: string
}

/**
 * Ilk surum kapsamindaki kontrollu same-origin demo sayfalari.
 */
export const DEMO_TARGETS: readonly DemoTarget[] = [
  {
    id: "inaccessible",
    label: "Sorunlu Demo Sayfası",
    url: "/demos/demo-inaccessible.html",
    description:
      "Kasıtlı image-alt, label ve color-contrast ihlalleri içeren örnek sayfa.",
  },
  {
    id: "accessible",
    label: "Düzeltilmiş Demo Sayfası",
    url: "/demos/demo-accessible.html",
    description:
      "Temel otomatik WCAG kontrollerini geçen erişilebilir örnek sayfa.",
  },
] as const

export const DEFAULT_DEMO_URL = DEMO_TARGETS[0].url

/**
 * Otomatik tarayicinin yakalayamadigi, manuel kontrol gerektiren WCAG 2.2 alanlari.
 * Kaynak: docs/wcag-auto-vs-manual.md
 */
export const DEFAULT_MANUAL_CHECKS: readonly string[] = [
  "Klavye kullanımı ve odak sırası (WCAG 2.1.1, 2.4.3, 2.1.2)",
  "Odak görünürlüğü ve sabit çubuklar altında kalmama (WCAG 2.4.7, 2.4.11)",
  "Sürükleme hareketleri ve hedef boyutu bağlamı (WCAG 2.5.7, 2.5.8)",
  "Anlamsal başlık hiyerarşisi ve okuma sırası (WCAG 1.3.2, 2.4.6)",
  "Form hata mesajlarının ve yardım metinlerinin anlaşılırlığı (WCAG 3.3.1, 3.3.3)",
  "Görsel alt metinlerinin bağlamsal doğruluğu ve medya altyazıları (WCAG 1.1.1, 1.2.x)",
]

export type TargetValidationResult =
  | { valid: true; normalizedUrl: string }
  | { valid: false; error: string }

const ALLOWED_DEMO_PATHS = new Set(DEMO_TARGETS.map((target) => target.url))

function stripBasePath(pathname: string, basePath?: string): string {
  if (!basePath || basePath === "/") {
    return pathname
  }
  const cleanBase = basePath.endsWith("/") ? basePath.slice(0, -1) : basePath
  if (cleanBase && pathname.startsWith(`${cleanBase}/`)) {
    return pathname.slice(cleanBase.length)
  }
  return pathname
}

/**
 * Yalnizca ayni kokendeki izin verilen demo HTML yollarini kabul eder.
 * Ucuncu parti URL'ler ve guvenli olmayan protokoller reddedilir.
 */
export function validateScanTarget(
  rawUrl: string,
  currentOrigin?: string,
  basePath: string = import.meta.env.BASE_URL ?? "/"
): TargetValidationResult {
  const trimmed = rawUrl.trim()

  if (!trimmed) {
    return {
      valid: false,
      error: "Lütfen taranacak bir demo sayfası seçin veya yolunu girin.",
    }
  }

  if (trimmed.startsWith("//")) {
    return {
      valid: false,
      error:
        "Üçüncü parti URL taraması kapalıdır. Yalnızca kontrollü demo sayfaları taranabilir.",
    }
  }

  let pathname = trimmed

  if (/^[a-zA-Z][a-zA-Z\d+\-.]*:/.test(trimmed)) {
    try {
      const parsed = new URL(trimmed)
      if (!currentOrigin || parsed.origin !== currentOrigin) {
        return {
          valid: false,
          error:
            "Üçüncü parti URL taraması kapalıdır. Yalnızca aynı kökendeki demo sayfaları taranabilir.",
        }
      }
      pathname = parsed.pathname
    } catch {
      return {
        valid: false,
        error: "Geçersiz adres biçimi. Lütfen listeden bir demo sayfası seçin.",
      }
    }
  } else {
    pathname = trimmed.split(/[?#]/)[0]
  }

  const normalizedPath = stripBasePath(pathname, basePath)

  if (!ALLOWED_DEMO_PATHS.has(normalizedPath)) {
    return {
      valid: false,
      error:
        "Bu sürümde yalnızca izin verilen demo sayfaları (/demos/demo-inaccessible.html ve /demos/demo-accessible.html) taranabilir.",
    }
  }

  return { valid: true, normalizedUrl: normalizedPath }
}
