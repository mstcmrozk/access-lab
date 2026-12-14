
import { useUi } from "@/lib/ui-preferences"

import {
  House,
  ScanSearch,
  ListChecks,
  FileBarChart2,
  Info,
  ShieldCheck,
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
  },
  {
    title: "Yeni Analiz",
    icon: ScanSearch,
    href: "#new-scan",
  },
  {
    title: "Bulgular",
    icon: ListChecks,
    href: "#findings",
  },
  {
    title: "Proje Hakkında",
    icon: Info,
    href: "#about",
  },
]

export type SidebarDestination = "home" | "scan" | "findings" | "about" | "reports"

export function AppSidebar({ onNavigate }: { onNavigate?: (destination: SidebarDestination) => void }) {
  const { isMobile, setOpenMobile } = useSidebar()
  const { t } = useUi()
  const handleNavigate = (destination: SidebarDestination) => {
    onNavigate?.(destination)
    if (isMobile) setOpenMobile(false)
  }

  return (
    <Sidebar collapsible="offcanvas">
      <SidebarHeader className="border-b border-sidebar-border bg-sidebar p-5">
        <div className="flex items-center gap-3">
          <ShieldCheck className="size-8 text-primary" aria-hidden="true" />
          <span className="text-xl font-bold">
            Access<span className="text-primary">Lab</span>
          </span>
        </div>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>
            Navigasyon
          </SidebarGroupLabel>

          <SidebarGroupContent>
            <SidebarMenu>
              {menuItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton
                    render={<a href={item.href} onClick={(event) => { if (onNavigate) event.preventDefault(); handleNavigate(item.title === "Ana Sayfa" ? "home" : item.title === "Yeni Analiz" ? "scan" : item.title === "Bulgular" ? "findings" : "about") }} />}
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
            Raporlama
          </SidebarGroupLabel>

          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton render={<a href="#reports" onClick={(event) => { if (onNavigate) event.preventDefault(); handleNavigate("reports") }} />} tooltip={t("Raporlar")}>
                  <FileBarChart2 aria-hidden="true" />
                  <span>{t("Raporlar")}</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  )
}
