export interface Explanation {
  ruleId: string
  summary: string
  detail: string
  wcagRef: string
  fixExample: string
  source: "static" | "ai"
}
