import { chromium } from "playwright"
import AxeBuilder from "@axe-core/playwright"
import { assertPublicDns, isPermittedHost, normalizePublicUrl } from "./security.mjs"

const MANUAL_CHECKS = [
  "Klavye kullanımı ve odak sırası (WCAG 2.1.1, 2.4.3, 2.1.2)",
  "Odak görünürlüğü (WCAG 2.4.7, 2.4.11)",
  "Anlamlı alt metinlerin ve hata mesajlarının bağlamsal doğruluğu",
  "Ekran okuyucu, dinamik içerik ve medya altyazıları",
]

export function mapToScanResult(targetUrl, title, data) {
  const impacts = { critical: 0, serious: 1, moderate: 2, minor: 3, unknown: 4 }
  const violations = data.violations.map(v => {
    const nodes = v.nodes.slice(0, 60).map(n => ({
      target: (n.target ?? []).map(String),
      html: String(n.html ?? "").slice(0, 1500),
      failureSummary: String(n.failureSummary ?? "").slice(0, 1800),
    }))
    return {
      ruleId: v.id,
      impact: Object.hasOwn(impacts, v.impact) ? v.impact : "unknown",
      description: v.description,
      help: v.help,
      helpUrl: /^https:\/\//.test(v.helpUrl ?? "") ? v.helpUrl : "",
      wcagTags: (v.tags ?? []).filter(tag => tag.startsWith("wcag") || tag === "best-practice"),
      nodes,
      nodeCount: v.nodes.length,
    }
  }).sort((a, b) => impacts[a.impact] - impacts[b.impact] || a.ruleId.localeCompare(b.ruleId))

  return {
    targetUrl,
    targetTitle: title || targetUrl,
    scannedAt: new Date().toISOString(),
    violations,
    summary: {
      violationRuleCount: violations.length,
      affectedNodeCount: violations.reduce((total, v) => total + v.nodeCount, 0),
      incompleteCount: data.incomplete.length,
      passedRuleCount: data.passes.length,
    },
    manualChecksRequired: [
      ...MANUAL_CHECKS,
      ...data.incomplete.slice(0, 30).map(x => `Otomatik doğrulanamayan kural: ${x.id} — ${x.help}`),
    ],
  }
}

/**
 * Development scanner. For production, run inside an isolated, egress-filtered
 * container/network namespace. DNS prechecks and Playwright route handlers
 * alone are NOT a complete SSRF boundary (DNS rebinding, browser-side DNS,
 * service workers and non-HTTP network paths).
 */
// Block heavy binary/stream assets so Chromium stays under small container RAM limits
// while HTML, CSS stylesheets, and scripts still load for axe-core evaluation.
const BLOCKED_RESOURCE_TYPES = new Set([
  "image",
  "media",
  "font",
  "websocket",
  "eventsource",
  "texttrack",
  "manifest",
])

export async function scanPublicPage(rawUrl) {
  const target = normalizePublicUrl(rawUrl)
  await assertPublicDns(target)

  const browser = await chromium.launch({
    headless: true,
    timeout: 20_000,
    args: [
      "--no-sandbox",
      "--disable-dev-shm-usage",
      "--disable-gpu",
      "--disable-software-rasterizer",
      "--disable-features=Translate,BackForwardCache,AcceptCHFrame,MediaRouter,OptimizationHints",
      "--disable-extensions",
      "--disable-background-networking",
      "--mute-audio",
      "--renderer-process-limit=1",
      "--js-flags=--max-old-space-size=192",
    ],
  })
  let deadlineTimer

  try {
    return await Promise.race([
      (async () => {
        const context = await browser.newContext({
          viewport: { width: 1280, height: 800 },
          acceptDownloads: false,
          serviceWorkers: "block",
          ignoreHTTPSErrors: false,
          javaScriptEnabled: true,
        })

        try {
          const page = await context.newPage()
          const dnsChecks = new Map()
          await page.route("**/*", async route => {
            if (BLOCKED_RESOURCE_TYPES.has(route.request().resourceType())) {
              await route.abort()
              return
            }

            const requestUrl = route.request().url()
            let parsed
            try {
              parsed = normalizePublicUrl(requestUrl)
            } catch {
              await route.abort()
              return
            }

            if (!isPermittedHost(parsed.hostname, target.hostname)) {
              await route.abort()
              return
            }

            try {
              const host = parsed.hostname.toLowerCase()
              if (!dnsChecks.has(host)) {
                dnsChecks.set(host, assertPublicDns(parsed))
              }
              await dnsChecks.get(host)
              await route.continue()
            } catch {
              await route.abort()
            }
          })

          // Commit returns as soon as response headers and navigation begin;
          // slow subresources must not block DOM analysis indefinitely.
          const response = await page.goto(target.toString(), {
            waitUntil: "commit",
            timeout: 18_000,
          })

          if (!response || response.status() >= 400) {
            throw new Error("Hedef sayfa alınamadı veya erişim engellendi.")
          }

          await page.waitForLoadState("domcontentloaded", { timeout: 8_000 }).catch(() => {})
          // Give dynamic content a short, bounded opportunity to render.
          await page.waitForTimeout(800)
          const result = await new AxeBuilder({ page }).analyze()
          return mapToScanResult(page.url(), await page.title(), result)
        } finally {
          await context.close().catch(() => {})
        }
      })(),
      new Promise((_, reject) => {
        deadlineTimer = setTimeout(() => {
          // Browser shutdown interrupts stuck navigation/axe execution.
          void browser.close().catch(() => {})
          reject(new Error("Tarama zaman aşımına uğradı."))
        }, 45_000)
      }),
    ])
  } finally {
    clearTimeout(deadlineTimer)
    await browser.close().catch(() => {})
  }
}
