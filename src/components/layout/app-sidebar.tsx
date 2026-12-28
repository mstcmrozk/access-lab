import { useAuth } from "@/lib/auth-context"
import { useUi } from "@/lib/ui-preferences"

import {
  FileBarChart2,
  History,
  House,
  Info,
  ListChecks,
  LogIn,
  LogOut,
  ScanSearch,
  ShieldCheck,
  User,
  UserPlus,
  X,
} from "lucide-react"

import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar"

const menuItems = [
  {
    title: "Ana Sayfa",
    icon: House,
    href: "#overview",
    destination: "home",
  },
  {
    title: "Yeni Analiz",
    icon: ScanSearch,
    href: "#new-scan",
    destination: "scan",
  },
  {
    title: "Bulgular",
    icon: ListChecks,
    href: "#findings",
    destination: "findings",
  },
  {
    title: "Proje Hakkında",
    icon: Info,
    href: "#about",
    destination: "about",
  },
] as const

export type SidebarDestination =
  | "home"
  | "scan"
  | "findings"
  | "about"
  | "reports"
  | "history"
  | "account"
  | "login"
  | "register"

export function AppSidebar({ onNavigate }: { onNavigate?: (destination: SidebarDestination) => void }) {
  const { isMobile, setOpen, setOpenMobile } = useSidebar()
  const { user, reports, logout } = useAuth()
  const { t } = useUi()

  const closeSidebar = () => {
    if (isMobile) setOpenMobile(false)
    else setOpen(false)
  }

  const handleNavigate = (destination: SidebarDestination) => {
    onNavigate?.(destination)
    closeSidebar()
  }

  const handleLogout = () => {
    logout()
    closeSidebar()
  }

  return (
    <Sidebar collapsible="offcanvas">
      <SidebarHeader className="border-b border-sidebar-border bg-sidebar p-5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <ShieldCheck className="size-8 text-primary" aria-hidden="true" />
            <span className="text-xl font-bold">
              Access<span className="text-primary">Lab</span>
            </span>
          </div>
          <button
            type="button"
            onClick={closeSidebar}
            aria-label={t("Menüyü kapat")}
            className="hidden size-8 items-center justify-center rounded-md text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring md:inline-flex"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>
      </SidebarHeader>

      <SidebarContent>
        {!user ? (
          <SidebarGroup>
            <SidebarGroupLabel>
              {t("Hesap")}
            </SidebarGroupLabel>

            <SidebarGroupContent>
              <SidebarMenu>
                <SidebarMenuItem>
                  <SidebarMenuButton
                    render={
                      <a
                        href="#login"
                        onClick={(event) => {
                          if (onNavigate) event.preventDefault()
                          handleNavigate("login")
                        }}
                      />
                    }
                    tooltip={t("Giriş Yap")}
                  >
                    <LogIn aria-hidden="true" />
                    <span>{t("Giriş Yap")}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
                <SidebarMenuItem>
                  <SidebarMenuButton
                    render={
                      <a
                        href="#register"
                        onClick={(event) => {
                          if (onNavigate) event.preventDefault()
                          handleNavigate("register")
                        }}
                      />
                    }
                    tooltip={t("Kayıt Ol")}
                  >
                    <UserPlus aria-hidden="true" />
                    <span>{t("Kayıt Ol")}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ) : (
          <>
            <SidebarGroup>
              <SidebarGroupLabel>
                {t("Navigasyon")}
              </SidebarGroupLabel>

              <SidebarGroupContent>
                <SidebarMenu>
                  {menuItems.map((item) => (
                    <SidebarMenuItem key={item.title}>
                      <SidebarMenuButton
                        render={
                          <a
                            href={item.href}
                            onClick={(event) => {
                              if (onNavigate) event.preventDefault()
                              handleNavigate(item.destination)
                            }}
                          />
                        }
                        tooltip={t(item.title)}
                      >
                        <item.icon aria-hidden="true" />
                        <span>{t(item.title)}</span>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  ))}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>

            <SidebarGroup>
              <SidebarGroupLabel>
                {t("Raporlama")}
              </SidebarGroupLabel>

              <SidebarGroupContent>
                <SidebarMenu>
                  <SidebarMenuItem>
                    <SidebarMenuButton
                      render={
                        <a
                          href="#reports"
                          onClick={(event) => {
                            if (onNavigate) event.preventDefault()
                            handleNavigate("reports")
                          }}
                        />
                      }
                      tooltip={t("Raporlar")}
                    >
                      <FileBarChart2 aria-hidden="true" />
                      <span>{t("Raporlar")}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                  <SidebarMenuItem>
                    <SidebarMenuButton
                      render={
                        <a
                          href="#history"
                          onClick={(event) => {
                            if (onNavigate) event.preventDefault()
                            handleNavigate("history")
                          }}
                        />
                      }
                      tooltip={t("Geçmiş Raporlar")}
                    >
                      <History aria-hidden="true" />
                      <span className="flex-1 truncate">{t("Geçmiş Raporlar")}</span>
                      {reports.length > 0 && (
                        <span className="rounded-full bg-sidebar-accent px-2 py-0.5 text-[11px] font-semibold text-sidebar-accent-foreground">
                          {reports.length}
                        </span>
                      )}
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>

            <SidebarGroup>
              <SidebarGroupLabel>
                {t("Hesap")}
              </SidebarGroupLabel>

              <SidebarGroupContent>
                <SidebarMenu>
                  <SidebarMenuItem>
                    <SidebarMenuButton
                      render={
                        <a
                          href="#account"
                          onClick={(event) => {
                            if (onNavigate) event.preventDefault()
                            handleNavigate("account")
                          }}
                        />
                      }
                      tooltip={user.name || user.email}
                    >
                      <User aria-hidden="true" />
                      <span className="truncate">{user.name || user.email}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                  <SidebarMenuItem>
                    <SidebarMenuButton
                      onClick={handleLogout}
                      tooltip={t("Çıkış Yap")}
                    >
                      <LogOut aria-hidden="true" />
                      <span>{t("Çıkış Yap")}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          </>
        )}
      </SidebarContent>
    </Sidebar>
  )
}
