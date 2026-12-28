import { useCallback, useRef, useState } from "react"

import { scanTarget } from "@/services/scan-target"
import type { ScanResult } from "@/types/scan"
import type { ScanState } from "@/types/scan-state"

export type ScanExecutor = (targetUrl: string) => Promise<ScanResult>

/**
 * Tarama servisinin idle, loading, success ve error durumlarini
 * standart bir arayuz state makinesi olarak yonetir.
 */
export function useScan(executor: ScanExecutor = scanTarget) {
  const [state, setState] = useState<ScanState>({ status: "idle" })
  const [lastSuccessfulResult, setLastSuccessfulResult] = useState<ScanResult | null>(null)
  const requestIdRef = useRef(0)

  const runScan = useCallback(
    async (targetUrl: string) => {
      const requestId = ++requestIdRef.current
      setState({ status: "loading", targetUrl })

      try {
        const result = await executor(targetUrl)
        if (requestId !== requestIdRef.current) {
          return
        }

        if (result.error) {
          setState({
            status: "error",
            targetUrl,
            message: result.error,
          })
          return
        }

        setLastSuccessfulResult(result)
        setState({ status: "success", result })
      } catch (err) {
        if (requestId !== requestIdRef.current) {
          return
        }

        const message =
          err instanceof Error && err.message
            ? err.message
            : "Tarama sırasında beklenmeyen bir hata oluştu."

        setState({ status: "error", targetUrl, message })
      }
    },
    [executor]
  )

  const loadSavedResult = useCallback((result: ScanResult) => {
    requestIdRef.current += 1
    setLastSuccessfulResult(result)
    setState({ status: "success", result })
  }, [])

  const reset = useCallback(() => {
    requestIdRef.current += 1
    setState({ status: "idle" })
    setLastSuccessfulResult(null)
  }, [])

  return {
    state,
    lastSuccessfulResult,
    isLoading: state.status === "loading",
    runScan,
    loadSavedResult,
    reset,
  }
}
