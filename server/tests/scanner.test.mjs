import { describe, it } from "node:test"
import assert from "node:assert/strict"
import { mapToScanResult } from "../src/scanner.mjs"

describe("axe-core output adapter", () => {
  it("returns the shared ScanResult contract", () => {
    const result = mapToScanResult("https://example.org/", "Example", {
      violations: [{
        id: "image-alt", impact: "critical", description: "Alt required",
        help: "Image alternative", helpUrl: "https://dequeuniversity.com/rules/axe/4.10/image-alt",
        tags: ["wcag111", "wcag2a"],
        nodes: [{ target: ["img"], html: "<img>", failureSummary: "Missing alt" }],
      }],
      incomplete: [{ id: "color-contrast", help: "Contrast" }],
      passes: [{ id: "html-has-lang" }],
    })
    assert.equal(result.targetTitle, "Example")
    assert.equal(result.summary.violationRuleCount, 1)
    assert.equal(result.summary.affectedNodeCount, 1)
    assert.equal(result.summary.incompleteCount, 1)
    assert.equal(result.summary.passedRuleCount, 1)
    assert.equal(result.violations[0].ruleId, "image-alt")
    assert.ok(result.manualChecksRequired.some(c => c.includes("color-contrast")))
  })
})
