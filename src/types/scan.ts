export type ImpactLevel = "critical" | "serious" | "moderate" | "minor" | "unknown";

/**
 * Bir erisilebilirlik ihlalinden etkilenen tek bir DOM ogesi.
 * Not: `html` alani guvenilmeyen veridir; arayuzde asla ham HTML olarak render edilmemelidir.
 */
export interface AffectedNode {
  target: string[];
  html: string;
  failureSummary: string;
}

/**
 * Tek bir axe-core kuralina ait normalize edilmis ihlal kaydi.
 * `ruleId` alani K3'un `Explanation.ruleId` alaniyla birebir eslesir.
 */
export interface Violation {
  ruleId: string;
  impact: ImpactLevel;
  description: string;
  help: string;
  helpUrl: string;
  wcagTags: string[];
  nodes: AffectedNode[];
  nodeCount: number;
}

/**
 * Tarama ozeti.
 * Ihlal kurali sayisi ile etkilenen oge sayisi ayri tutulur.
 * Otomatik bir "WCAG uyumluluk yuzdesi" bilincli olarak hesaplanmaz.
 */
export interface ScanSummary {
  violationRuleCount: number;
  affectedNodeCount: number;
  incompleteCount: number;
  passedRuleCount: number;
}

/**
 * Same-origin kontrollu demo sayfasi taramasinin ortak sonuc sozlesmesi.
 */
export interface ScanResult {
  targetUrl: string;
  targetTitle: string;
  scannedAt: string;
  violations: Violation[];
  summary: ScanSummary;
  manualChecksRequired: string[];
  error?: string;
}
