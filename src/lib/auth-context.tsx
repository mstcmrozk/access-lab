import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react"

import {
  AuthApiError,
  createAuthApiClient,
  hasAuthApi,
  type AuthApiClient,
} from "@/services/auth-api"
import type { AuthUser, SavedReportDetail, SavedReportSummary } from "@/types/auth"
import type { ScanResult } from "@/types/scan"

export const AUTH_TOKEN_STORAGE_KEY = "accesslab:auth-token"

function readStoredToken(): string | null {
  try {
    const value = window.localStorage.getItem(AUTH_TOKEN_STORAGE_KEY)
    return value && value.trim().length > 0 ? value.trim() : null
  } catch {
    return null
  }
}

function writeStoredToken(token: string | null) {
  try {
    if (token) {
      window.localStorage.setItem(AUTH_TOKEN_STORAGE_KEY, token)
    } else {
      window.localStorage.removeItem(AUTH_TOKEN_STORAGE_KEY)
    }
  } catch {
    // localStorage may be unavailable in restricted contexts
  }
}

export interface AuthContextValue {
  apiAvailable: boolean
  user: AuthUser | null
  isHydrating: boolean
  reports: SavedReportSummary[]
  isLoadingReports: boolean
  reportsError: string | null
  login: (email: string, password: string) => Promise<AuthUser>
  register: (email: string, password: string, name?: string) => Promise<AuthUser>
  logout: () => void
  refreshReports: () => Promise<void>
  saveReport: (result: ScanResult) => Promise<SavedReportSummary | null>
  loadReport: (id: string) => Promise<SavedReportDetail>
  deleteReport: (id: string) => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({
  children,
  client: injectedClient,
}: {
  children: ReactNode
  client?: AuthApiClient
}) {
  const client = useMemo(() => injectedClient ?? createAuthApiClient(), [injectedClient])
  const apiAvailable = Boolean(injectedClient) || hasAuthApi()

  const [token, setToken] = useState<string | null>(() => (apiAvailable ? readStoredToken() : null))
  const [user, setUser] = useState<AuthUser | null>(null)
  const [isHydrating, setIsHydrating] = useState<boolean>(() => Boolean(apiAvailable && readStoredToken()))
  const [reports, setReports] = useState<SavedReportSummary[]>([])
  const [isLoadingReports, setIsLoadingReports] = useState(false)
  const [reportsError, setReportsError] = useState<string | null>(null)

  const tokenRef = useRef<string | null>(token)
  useEffect(() => {
    tokenRef.current = token
  }, [token])

  const clearSession = useCallback(() => {
    writeStoredToken(null)
    tokenRef.current = null
    setToken(null)
    setUser(null)
    setReports([])
    setReportsError(null)
    setIsLoadingReports(false)
  }, [])

  const fetchReportsForToken = useCallback(
    async (activeToken: string) => {
      setIsLoadingReports(true)
      setReportsError(null)
      try {
        const list = await client.listReports(activeToken)
        if (tokenRef.current === activeToken) {
          setReports(list)
        }
      } catch (error) {
        if (error instanceof AuthApiError && error.status === 401) {
          clearSession()
          return
        }
        if (tokenRef.current === activeToken) {
          setReportsError(error instanceof Error ? error.message : "Geçmiş raporlar yüklenemedi.")
        }
      } finally {
        if (tokenRef.current === activeToken) {
          setIsLoadingReports(false)
        }
      }
    },
    [client, clearSession]
  )

  useEffect(() => {
    if (!apiAvailable || !token) {
      setIsHydrating(false)
      return
    }
    if (user) {
      setIsHydrating(false)
      return
    }

    let cancelled = false
    setIsHydrating(true)
    ;(async () => {
      try {
        const profile = await client.getMe(token)
        if (cancelled) return
        setUser(profile)
        await fetchReportsForToken(token)
      } catch (error) {
        if (cancelled) return
        if (error instanceof AuthApiError && error.status === 401) {
          clearSession()
        } else {
          setReportsError(error instanceof Error ? error.message : "Oturum doğrulanamadı.")
        }
      } finally {
        if (!cancelled) setIsHydrating(false)
      }
    })()

    return () => {
      cancelled = true
    }
  }, [apiAvailable, client, clearSession, fetchReportsForToken, token, user])

  const login = useCallback(
    async (email: string, password: string) => {
      const response = await client.login({ email, password })
      writeStoredToken(response.token)
      tokenRef.current = response.token
      setReportsError(null)
      await fetchReportsForToken(response.token)
      if (tokenRef.current === response.token) {
        setToken(response.token)
        setUser(response.user)
      }
      return response.user
    },
    [client, fetchReportsForToken]
  )

  const register = useCallback(
    async (email: string, password: string, name?: string) => {
      const response = await client.register({ email, password, name })
      writeStoredToken(response.token)
      tokenRef.current = response.token
      setToken(response.token)
      setUser(response.user)
      setReports([])
      setReportsError(null)
      return response.user
    },
    [client]
  )

  const logout = useCallback(() => {
    clearSession()
  }, [clearSession])

  const refreshReports = useCallback(async () => {
    const activeToken = tokenRef.current
    if (!activeToken) return
    await fetchReportsForToken(activeToken)
  }, [fetchReportsForToken])

  const saveReport = useCallback(
    async (result: ScanResult) => {
      const activeToken = tokenRef.current
      if (!activeToken) return null
      try {
        const saved = await client.saveReport(activeToken, result)
        if (tokenRef.current === activeToken) {
          setReports((prev) => [saved, ...prev.filter((item) => item.id !== saved.id)])
        }
        return saved
      } catch (error) {
        if (error instanceof AuthApiError && error.status === 401) {
          clearSession()
          return null
        }
        throw error
      }
    },
    [client, clearSession]
  )

  const loadReport = useCallback(
    async (id: string) => {
      const activeToken = tokenRef.current
      if (!activeToken) {
        throw new AuthApiError("Bu raporu açmak için giriş yapmalısınız.", 401)
      }
      try {
        return await client.getReport(activeToken, id)
      } catch (error) {
        if (error instanceof AuthApiError && error.status === 401) {
          clearSession()
        }
        throw error
      }
    },
    [client, clearSession]
  )

  const deleteReport = useCallback(
    async (id: string) => {
      const activeToken = tokenRef.current
      if (!activeToken) {
        throw new AuthApiError("Bu işlem için giriş yapmalısınız.", 401)
      }
      try {
        await client.deleteReport(activeToken, id)
        if (tokenRef.current === activeToken) {
          setReports((prev) => prev.filter((item) => item.id !== id))
        }
      } catch (error) {
        if (error instanceof AuthApiError && error.status === 401) {
          clearSession()
        }
        throw error
      }
    },
    [client, clearSession]
  )

  const value = useMemo<AuthContextValue>(
    () => ({
      apiAvailable,
      user,
      isHydrating,
      reports,
      isLoadingReports,
      reportsError,
      login,
      register,
      logout,
      refreshReports,
      saveReport,
      loadReport,
      deleteReport,
    }),
    [
      apiAvailable,
      user,
      isHydrating,
      reports,
      isLoadingReports,
      reportsError,
      login,
      register,
      logout,
      refreshReports,
      saveReport,
      loadReport,
      deleteReport,
    ]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

const defaultAuthContext: AuthContextValue = {
  apiAvailable: false,
  user: null,
  isHydrating: false,
  reports: [],
  isLoadingReports: false,
  reportsError: null,
  login: async () => {
    throw new AuthApiError("Hesap sağlayıcısı bulunamadı.")
  },
  register: async () => {
    throw new AuthApiError("Hesap sağlayıcısı bulunamadı.")
  },
  logout: () => {},
  refreshReports: async () => {},
  saveReport: async () => null,
  loadReport: async () => {
    throw new AuthApiError("Hesap sağlayıcısı bulunamadı.")
  },
  deleteReport: async () => {
    throw new AuthApiError("Hesap sağlayıcısı bulunamadı.")
  },
}

export function useAuth(): AuthContextValue {
  return useContext(AuthContext) ?? defaultAuthContext
}
