import type { ScanResult } from "@/types/scan"

/**
 * Tarama isleminin arayuzdeki standart durumlari.
 */
export type ScanStatus = "idle" | "loading" | "success" | "error"

/**
 * Standartlastirilmis tarama durum makinesi.
 */
export type ScanState =
  | { status: "idle" }
  | { status: "loading"; targetUrl: string }
  | { status: "success"; result: ScanResult }
  | { status: "error"; targetUrl: string; message: string }
