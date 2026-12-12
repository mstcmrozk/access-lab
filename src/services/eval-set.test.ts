// @vitest-environment jsdom
import axe from "axe-core"
import { afterEach, describe, expect, it } from "vitest"

import { staticExplanations } from "@/data/static-explanations"
import {
  MAX_DETAIL_LENGTH,
  MAX_SUMMARY_LENGTH,
  parseAndValidateAIExplanation,
} from "@/services/ai-payload"
import type { Violation } from "@/types/scan"

async function checkHtmlWithAxe(html: string, ruleId: string): Promise<number> {
  const parsed = new DOMParser().parseFromString(html, "text/html")
  const lang = parsed.documentElement.getAttribute("lang")
  if (lang) {
    document.documentElement.setAttribute("lang", lang)
  } else {
    document.documentElement.removeAttribute("lang")
  }
  document.head.innerHTML = parsed.head.innerHTML
  document.body.innerHTML = parsed.body.innerHTML

  const results = await axe.run(document, {
    iframes: false,
    runOnly: { type: "rule", values: [ruleId] },
  })
  return results.violations.length
}

afterEach(() => {
  document.documentElement.removeAttribute("lang")
  document.head.innerHTML = ""
  document.body.innerHTML = ""
})

const DOM_EVAL_CASES: Array<{
  ruleId: string
  brokenHtml: string
  fixedHtml: string
}> = [
  {
    ruleId: "image-alt",
    brokenHtml: '<html lang="tr"><head><title>Test</title></head><body><main><img src="logo.png"></main></body></html>',
    fixedHtml: '<html lang="tr"><head><title>Test</title></head><body><main><img src="logo.png" alt="AccessLab logosu"></main></body></html>',
  },
  {
    ruleId: "label",
    brokenHtml: '<html lang="tr"><head><title>Test</title></head><body><main><form><input type="email" name="email"></form></main></body></html>',
    fixedHtml: '<html lang="tr"><head><title>Test</title></head><body><main><form><label for="email">E-posta adresi</label><input type="email" id="email" name="email"></form></main></body></html>',
  },
  {
    ruleId: "button-name",
    brokenHtml: '<html lang="tr"><head><title>Test</title></head><body><main><button type="button"><span aria-hidden="true">×</span></button></main></body></html>',
    fixedHtml: '<html lang="tr"><head><title>Test</title></head><body><main><button type="button" aria-label="Menüyü kapat"><span aria-hidden="true">×</span></button></main></body></html>',
  },
  {
    ruleId: "link-name",
    brokenHtml: '<html lang="tr"><head><title>Test</title></head><body><main><a href="/rapor.pdf"></a></main></body></html>',
    fixedHtml: '<html lang="tr"><head><title>Test</title></head><body><main><a href="/rapor.pdf">Raporu indir (PDF)</a></main></body></html>',
  },
  {
    ruleId: "html-has-lang",
    brokenHtml: "<html><head><title>Test</title></head><body><main><h1>Merhaba</h1></main></body></html>",
    fixedHtml: '<html lang="tr"><head><title>Test</title></head><body><main><h1>Merhaba</h1></main></body></html>',
  },
  {
    ruleId: "document-title",
    brokenHtml: '<html lang="tr"><head></head><body><main><h1>Merhaba</h1></main></body></html>',
    fixedHtml: '<html lang="tr"><head><title>Erişilebilirlik Analizi — AccessLab</title></head><body><main><h1>Merhaba</h1></main></body></html>',
  },
  {
    ruleId: "frame-title",
    brokenHtml: '<html lang="tr"><head><title>Test</title></head><body><main><iframe src="/player"></iframe></main></body></html>',
    fixedHtml: '<html lang="tr"><head><title>Test</title></head><body><main><iframe src="/player" title="Eğitim videosu oynatıcısı"></iframe></main></body></html>',
  },
  {
    ruleId: "aria-required-attr",
    brokenHtml: '<html lang="tr"><head><title>Test</title></head><body><main><div role="checkbox" tabindex="0">Bildirimler</div></main></body></html>',
    fixedHtml: '<html lang="tr"><head><title>Test</title></head><body><main><div role="checkbox" aria-checked="false" tabindex="0">Bildirimler</div></main></body></html>',
  },
  {
    ruleId: "heading-order",
    brokenHtml: '<html lang="tr"><head><title>Test</title></head><body><main><h1>Ana</h1><h3>Alt</h3></main></body></html>',
    fixedHtml: '<html lang="tr"><head><title>Test</title></head><body><main><h1>Ana</h1><h2>Bölüm</h2><h3>Alt</h3></main></body></html>',
  },
  {
    ruleId: "region",
    brokenHtml: '<html lang="tr"><head><title>Test</title></head><body><p>Bölge dışı metin</p></body></html>',
    fixedHtml: '<html lang="tr"><head><title>Test</title></head><body><main><p>Ana içerik</p></main></body></html>',
  },
  {
    ruleId: "list",
    brokenHtml: '<html lang="tr"><head><title>Test</title></head><body><main><ul><div>Hatalı öğe</div></ul></main></body></html>',
    fixedHtml: '<html lang="tr"><head><title>Test</title></head><body><main><ul><li>Doğru öğe</li></ul></main></body></html>',
  },
  {
    ruleId: "meta-viewport",
    brokenHtml: '<html lang="tr"><head><title>Test</title><meta name="viewport" content="width=device-width, user-scalable=no"></head><body><main><h1>Başlık</h1></main></body></html>',
    fixedHtml: '<html lang="tr"><head><title>Test</title><meta name="viewport" content="width=device-width, initial-scale=1.0"></head><body><main><h1>Başlık</h1></main></body></html>',
  },
]

describe("K3 degerlendirme seti — gercek axe-core ve kalite olcutu dogrulamasi", () => {
  it("16 statik kuralin tamami uzunluk, referans ve guvenlik olcutlerini gecer", () => {
    const entries = Object.values(staticExplanations)
    expect(entries).toHaveLength(16)

    for (const entry of entries) {
      expect(entry).toBeDefined()
      if (!entry) continue

      expect(entry.summary.length).toBeLessThanOrEqual(MAX_SUMMARY_LENGTH)
      expect(entry.detail.length).toBeLessThanOrEqual(MAX_DETAIL_LENGTH)
      expect(entry.wcagRef).toMatch(/WCAG|Best Practice/)

      const dummyViolation: Violation = {
        ruleId: entry.ruleId,
        impact: "serious",
        description: entry.detail,
        help: entry.summary,
        helpUrl: "https://dequeuniversity.com/rules/axe/4.10/",
        wcagTags: ["wcag2a"],
        nodes: [],
        nodeCount: 1,
      }

      const validatedAsAi = parseAndValidateAIExplanation(
        JSON.stringify({ ...entry, source: "ai" }),
        dummyViolation
      )
      expect(validatedAsAi.source).toBe("ai")
    }
  })

  it.each(DOM_EVAL_CASES)(
    "$ruleId kurali icin K3 cozum ornegi gercek axe-core ihlalini sifirlar",
    async ({ ruleId, brokenHtml, fixedHtml }) => {
      const beforeViolations = await checkHtmlWithAxe(brokenHtml, ruleId)
      const afterViolations = await checkHtmlWithAxe(fixedHtml, ruleId)

      expect(beforeViolations).toBeGreaterThan(0)
      expect(afterViolations).toBe(0)
    }
  )
})
