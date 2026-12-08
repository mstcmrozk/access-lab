import type axe from "axe-core"
import axeScriptUrl from "axe-core/axe.min.js?url"

import type { ImpactLevel, ScanResult, Violation } from "@/types/scan"
import {
  DEFAULT_MANUAL_CHECKS,
  validateScanTarget,
} from "@/services/demo-targets"

export interface ScanOptions {
  timeoutMs?: number
}

export type AxeRunner = (doc: Document) => Promise<axe.AxeResults>

const DEFAULT_TIMEOUT_MS = 10_000

const VALID_IMPACTS = new Set<ImpactLevel>([
  "critical",
  "serious",
  "moderate",
  "minor",
  "unknown",
])

const IMPACT_PRIORITY: Record<ImpactLevel, number> = {
  critical: 0,
  serious: 1,
  moderate: 2,
  minor: 3,
  unknown: 4,
}

/**
 * axe-core etki degerini ortak ImpactLevel tipine normalize eder.
 */
export function normalizeImpact(impact?: axe.ImpactValue): ImpactLevel {
  if (impact && VALID_IMPACTS.has(impact)) {
    return impact
  }
  return "unknown"
}

/**
 * Yalnizca guvenli http/https yardim baglantilarini korur.
 * javascript:, data: veya gecersiz URL degerlerinde bos string dondurur.
 */
export function sanitizeHelpUrl(rawUrl?: string): string {
  const trimmed = rawUrl?.trim()
  if (!trimmed) {
    return ""
  }

  try {
    const parsed = new URL(trimmed)
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString()
    }
    return ""
  } catch {
    return ""
  }
}

/**
 * Ihlalleri onem derecesine (critical -> unknown) ve esitlikte kural kimligine gore siralar.
 */
export function sortViolationsByImpact(violations: readonly Violation[]): Violation[] {
  return [...violations].sort((left, right) => {
    const priorityDiff =
      IMPACT_PRIORITY[left.impact] - IMPACT_PRIORITY[right.impact]
    if (priorityDiff !== 0) {
      return priorityDiff
    }
    return left.ruleId.localeCompare(right.ruleId)
  })
}

/**
 * Basarisiz taramalar icin ortak ScanResult sozlesmesine uygun hata sonucu uretir.
 */
export function createErrorScanResult(
  targetUrl: string,
  errorMessage: string,
  targetTitle?: string
): ScanResult {
  const normalizedTarget = targetUrl.trim()
  const normalizedTitle = targetTitle?.trim() || normalizedTarget || "Tarama Hatası"
  const normalizedError =
    errorMessage.trim() || "Tarama sırasında beklenmeyen bir hata oluştu."

  return {
    targetUrl: normalizedTarget,
    targetTitle: normalizedTitle,
    scannedAt: new Date().toISOString(),
    violations: [],
    summary: {
      violationRuleCount: 0,
      affectedNodeCount: 0,
      incompleteCount: 0,
      passedRuleCount: 0,
    },
    manualChecksRequired: [...DEFAULT_MANUAL_CHECKS],
    error: normalizedError,
  }
}

/**
 * Otomatik taramanin kesin sonuc uretemedigi incomplete kurallari,
 * sabit WCAG 2.2 manuel kontrol listesine tekillestirerek ekler.
 */
export function buildManualChecksRequired(
  incompleteRules: readonly Pick<axe.Result, "id" | "help">[]
): string[] {
  const manualChecks = new Set<string>(DEFAULT_MANUAL_CHECKS)

  for (const rule of incompleteRules) {
    const ruleId = rule.id.trim()
    if (!ruleId) {
      continue
    }
    const helpText = rule.help.trim()
    const entry = helpText
      ? `Otomatik doğrulanamayan kural — manuel kontrol gerekli: ${ruleId} (${helpText})`
      : `Otomatik doğrulanamayan kural — manuel kontrol gerekli: ${ruleId}`
    manualChecks.add(entry)
  }

  return Array.from(manualChecks)
}

/**
 * axe-core ham sonucunu ekip sozlesmesindeki ScanResult tipine donusturur.
 * Bilincli olarak "WCAG uyumluluk yuzdesi" hesaplamaz.
 */
export function mapAxeResultsToScanResult(
  targetUrl: string,
  targetTitle: string,
  axeResults: Pick<axe.AxeResults, "violations" | "incomplete" | "passes">
): ScanResult {
  const normalizedViolations: Violation[] = axeResults.violations.map((item) => {
    const wcagTags = Array.from(
      new Set(
        (item.tags ?? [])
          .map((tag) => tag.trim())
          .filter((tag) => tag.startsWith("wcag") || tag === "best-practice")
      )
    )

    const nodes = (item.nodes ?? []).map((node) => ({
      target: (node.target ?? []).map((part) => String(part).trim()).filter(Boolean),
      html: node.html ?? "",
      failureSummary: (node.failureSummary ?? "").trim(),
    }))

    return {
      ruleId: item.id.trim(),
      impact: normalizeImpact(item.impact),
      description: item.description.trim(),
      help: item.help.trim(),
      helpUrl: sanitizeHelpUrl(item.helpUrl),
      wcagTags,
      nodes,
      nodeCount: nodes.length,
    }
  })

  const violations = sortViolationsByImpact(normalizedViolations)

  const affectedNodeCount = violations.reduce(
    (total, violation) => total + violation.nodeCount,
    0
  )

  return {
    targetUrl,
    targetTitle: targetTitle.trim() || targetUrl,
    scannedAt: new Date().toISOString(),
    violations,
    summary: {
      violationRuleCount: violations.length,
      affectedNodeCount,
      incompleteCount: axeResults.incomplete.length,
      passedRuleCount: axeResults.passes.length,
    },
    manualChecksRequired: buildManualChecksRequired(axeResults.incomplete),
  }
}

export function buildDemoUrl(
  normalizedPath: string,
  basePath: string = import.meta.env.BASE_URL ?? "/"
): string {
  const base = basePath.endsWith("/") ? basePath.slice(0, -1) : basePath
  return `${base}${normalizedPath}`
}

async function ensureReachableDemoHtml(url: string): Promise<void> {
  const response = await fetch(url, { method: "GET" })
  if (!response.ok) {
    throw new Error(
      `Demo sayfası yüklenemedi (HTTP ${response.status}). Lütfen sunucunun çalıştığından emin olun.`
    )
  }

  const contentType = response.headers.get("content-type") ?? ""
  if (contentType && !contentType.includes("text/html")) {
    throw new Error("Beklenen HTML içeriği alınamadı.")
  }
}

type AxeWindow = Window & { axe?: typeof axe }

function loadAxeIntoIframe(doc: Document, win: AxeWindow): Promise<typeof axe> {
  if (win.axe) {
    return Promise.resolve(win.axe)
  }

  return new Promise((resolve, reject) => {
    const script = doc.createElement("script")
    script.src = axeScriptUrl
    script.onload = () => {
      if (!win.axe) {
        reject(new Error("axe-core tarama motoru demo çerçevesinde başlatılamadı."))
        return
      }
      resolve(win.axe)
    }
    script.onerror = () => {
      reject(new Error("axe-core tarama betiği yüklenemedi."))
    }
    const container = doc.head ?? doc.documentElement
    container.appendChild(script)
  })
}

async function defaultRunAxe(doc: Document): Promise<axe.AxeResults> {
  const win = doc.defaultView as AxeWindow | null
  if (!win) {
    throw new Error("Demo sayfası pencere bağlamına erişilemedi.")
  }

  const iframeAxe = await loadAxeIntoIframe(doc, win)
  return iframeAxe.run(doc.documentElement)
}

/**
 * Kontrollu ayni kokendeki demo HTML sayfasini gorunmez iframe icinde yukleyip
 * axe-core ile tarar ve ScanResult formatinda dondurur.
 */
export async function scanDemoPage(
  rawTargetUrl: string,
  options: ScanOptions = {},
  runAxe: AxeRunner = defaultRunAxe
): Promise<ScanResult> {
  if (typeof window === "undefined" || typeof document === "undefined") {
    throw new Error("Tarama yalnızca tarayıcı ortamında çalıştırılabilir.")
  }

  const validation = validateScanTarget(rawTargetUrl, window.location.origin)
  if (!validation.valid) {
    throw new Error(validation.error)
  }

  const resolvedUrl = buildDemoUrl(validation.normalizedUrl)
  await ensureReachableDemoHtml(resolvedUrl)

  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS
  const iframe = document.createElement("iframe")
  iframe.setAttribute("aria-hidden", "true")
  iframe.tabIndex = -1
  iframe.title = "AccessLab tarama alanı"
  iframe.style.position = "fixed"
  iframe.style.left = "-9999px"
  iframe.style.top = "0"
  iframe.style.width = "1024px"
  iframe.style.height = "768px"
  iframe.style.border = "0"
  iframe.style.opacity = "0"
  iframe.style.pointerEvents = "none"

  try {
    const loadedDoc = await new Promise<Document>((resolve, reject) => {
      const timer = window.setTimeout(() => {
        reject(new Error("Tarama zaman aşımına uğradı. Lütfen tekrar deneyin."))
      }, timeoutMs)

      iframe.onload = () => {
        window.clearTimeout(timer)
        const doc = iframe.contentDocument
        if (!doc || !doc.documentElement) {
          reject(new Error("Demo sayfası belge içeriğine erişilemedi."))
          return
        }
        resolve(doc)
      }

      iframe.onerror = () => {
        window.clearTimeout(timer)
        reject(new Error("Demo sayfası tarama alanına yüklenemedi."))
      }

      iframe.src = resolvedUrl
      document.body.appendChild(iframe)
    })

    const axeResults = await runAxe(loadedDoc)
    return mapAxeResultsToScanResult(
      validation.normalizedUrl,
      loadedDoc.title.trim(),
      axeResults
    )
  } finally {
    iframe.remove()
  }
}
