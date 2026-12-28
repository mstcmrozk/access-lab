import type { AuthUser, SavedReportDetail, SavedReportSummary } from "@/types/auth"
import type { ScanResult } from "@/types/scan"

const DEFAULT_AUTH_TIMEOUT_MS = 15_000

export class AuthApiError extends Error {
  status?: number

  constructor(message: string, status?: number) {
    super(message)
    this.name = "AuthApiError"
    this.status = status
  }
}

export function resolveApiBaseUrl(
  configuredApiBase: string = import.meta.env.VITE_API_BASE_URL ?? "",
  configuredScanUrl: string = import.meta.env.VITE_SCAN_API_URL ?? ""
): string {
  const raw = configuredApiBase.trim()
    ? configuredApiBase.trim()
    : configuredScanUrl.trim().replace(/\/api\/scan\/?$/i, "")

  if (!raw) return ""

  let url: URL
  try {
    url = new URL(raw)
  } catch {
    return ""
  }

  if (url.username || url.password) {
    return ""
  }

  const isLocal = ["localhost", "127.0.0.1"].includes(url.hostname)
  if (!(url.protocol === "https:" || (url.protocol === "http:" && isLocal))) {
    return ""
  }

  return `${url.origin}${url.pathname}`.replace(/\/+$/, "")
}

export function hasAuthApi(): boolean {
  return resolveApiBaseUrl().length > 0
}

export interface AuthApiClient {
  register: (input: {
    email: string
    password: string
    name?: string
  }) => Promise<{ token: string; user: AuthUser }>
  login: (input: {
    email: string
    password: string
  }) => Promise<{ token: string; user: AuthUser }>
  getMe: (token: string) => Promise<AuthUser>
  listReports: (token: string) => Promise<SavedReportSummary[]>
  saveReport: (token: string, result: ScanResult) => Promise<SavedReportSummary>
  getReport: (token: string, id: string) => Promise<SavedReportDetail>
  deleteReport: (token: string, id: string) => Promise<void>
}

export interface AuthApiClientOptions {
  baseUrl?: string
  fetchImpl?: typeof fetch
  timeoutMs?: number
}

export function createAuthApiClient(options: AuthApiClientOptions = {}): AuthApiClient {
  const fetchImpl = options.fetchImpl ?? fetch
  const timeoutMs = options.timeoutMs ?? DEFAULT_AUTH_TIMEOUT_MS
  const getBaseUrl = () =>
    options.baseUrl !== undefined ? resolveApiBaseUrl(options.baseUrl, "") : resolveApiBaseUrl()

  async function requestJson<T>(
    path: string,
    init: {
      method?: string
      token?: string
      body?: unknown
    } = {}
  ): Promise<T> {
    const baseUrl = getBaseUrl()
    if (!baseUrl) {
      throw new AuthApiError("Hesap sunucusu bağlantısı yapılandırılmamış.")
    }

    const headers: Record<string, string> = {}
    if (init.body !== undefined) {
      headers["Content-Type"] = "application/json"
    }
    if (init.token) {
      headers.Authorization = `Bearer ${init.token}`
    }

    const deadline = AbortSignal.timeout(timeoutMs)
    let response: Response
    try {
      response = await fetchImpl(`${baseUrl}${path}`, {
        method: init.method ?? "GET",
        headers,
        body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
        signal: deadline,
      })
    } catch {
      if (deadline.aborted) {
        throw new AuthApiError("Sunucu yanıt vermedi (zaman aşımı). Lütfen tekrar deneyin.")
      }
      throw new AuthApiError("Sunucuya ulaşılamadı. Bağlantınızı veya servis durumunu kontrol edin.")
    }

    let data: Record<string, unknown> | null = null
    try {
      data = (await response.json()) as Record<string, unknown>
    } catch {
      data = null
    }

    if (!response.ok) {
      const serverMessage =
        data && typeof data.error === "string" && data.error.trim().length > 0
          ? data.error
          : response.status === 401
            ? "Oturum geçersiz veya süresi dolmuş."
            : response.status === 429
              ? "Çok fazla istek gönderildi. Lütfen biraz bekleyin."
              : `İstek başarısız oldu (HTTP ${response.status}).`
      throw new AuthApiError(serverMessage, response.status)
    }

    if (!data) {
      throw new AuthApiError("Sunucudan okunabilir JSON yanıtı alınamadı.", response.status)
    }

    return data as T
  }

  return {
    async register(input) {
      const data = await requestJson<{ token: string; user: AuthUser }>("/api/auth/register", {
        method: "POST",
        body: input,
      })
      return { token: data.token, user: data.user }
    },
    async login(input) {
      const data = await requestJson<{ token: string; user: AuthUser }>("/api/auth/login", {
        method: "POST",
        body: input,
      })
      return { token: data.token, user: data.user }
    },
    async getMe(token) {
      const data = await requestJson<{ user: AuthUser }>("/api/auth/me", {
        method: "GET",
        token,
      })
      return data.user
    },
    async listReports(token) {
      const data = await requestJson<{ reports: SavedReportSummary[] }>("/api/reports", {
        method: "GET",
        token,
      })
      return Array.isArray(data.reports) ? data.reports : []
    },
    async saveReport(token, result) {
      const data = await requestJson<{ report: SavedReportSummary }>("/api/reports", {
        method: "POST",
        token,
        body: { result },
      })
      return data.report
    },
    async getReport(token, id) {
      const data = await requestJson<{ report: SavedReportDetail }>(
        `/api/reports/${encodeURIComponent(id)}`,
        {
          method: "GET",
          token,
        }
      )
      return data.report
    },
    async deleteReport(token, id) {
      await requestJson<{ deleted: boolean }>(`/api/reports/${encodeURIComponent(id)}`, {
        method: "DELETE",
        token,
      })
    },
  }
}
