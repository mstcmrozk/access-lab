import type { ScanResult, ScanSummary } from "@/types/scan"

export interface AuthUser {
  id: string
  email: string
  name: string
  createdAt: string
}

export interface SavedReportSummary {
  id: string
  targetUrl: string
  targetTitle: string
  scannedAt: string
  summary: ScanSummary
  createdAt: string
}

export interface SavedReportDetail extends SavedReportSummary {
  result: ScanResult
}
