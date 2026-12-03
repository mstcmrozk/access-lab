import axe from "axe-core"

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
 * axe-core ham sonucunu ekip sozlesmesindeki ScanResult tipine donusturur.
 * Bilincli olarak "WCAG uyumluluk yuzdesi" hesaplamaz.
 */
export function mapAxeResultsToScanResult(
  targetUrl: string,
  targetTitle: string,
  axeResults: Pick<axe.AxeResults, "violations" | "incomplete" | "passes">
): ScanResult {
  const violations: Violation[] = axeResults.violations.map((item) => ({
    ruleId: item.id,
    impact: normalizeImpact(item.impact),
    description: item.description,
    help: item.help,
    helpUrl: item.helpUrl,
    wcagTags: item.tags.filter(
      (tag) => tag.startsWith("wcag") || tag === "best-practice"
    ),
    nodes: item.nodes.map((node) => ({
      target: node.target.map((part) => String(part)),
      html: node.html,
      failureSummary: node.failureSummary ?? "",
    })),
    nodeCount: item.nodes.length,
  }))

  const affectedNodeCount = violations.reduce(
    (total, violation) => total + violation.nodeCount,
    0
  )

  return {
    targetUrl,
    targetTitle: targetTitle || targetUrl,
    scannedAt: new Date().toISOString(),
    violations,
    summary: {
      violationRuleCount: violations.length,
      affectedNodeCount,
      incompleteCount: axeResults.incomplete.length,
      passedRuleCount: axeResults.passes.length,
    },
    manualChecksRequired: [...DEFAULT_MANUAL_CHECKS],
  }
}

function buildDemoUrl(normalizedPath: string): string {
  const base = import.meta.env.BASE_URL ?? "/"
  const cleanBase = base.endsWith("/") ? base.slice(0, -1) : base
  return `${cleanBase}${normalizedPath}`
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

function defaultRunAxe(doc: Document): Promise<axe.AxeResults> {
  const win = doc.defaultView as AxeWindow | null
  if (!win) {
    throw new Error("Demo sayfası pencere bağlamına erişilemedi.")
  }

  if (!win.axe) {
    const script = doc.createElement("script")
    script.textContent = axe.source
    const container = doc.head ?? doc.documentElement
    container.appendChild(script)
  }

  if (!win.axe) {
    throw new Error("axe-core tarama motoru demo çerçevesinde başlatılamadı.")
  }

  return win.axe.run(doc.documentElement)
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
