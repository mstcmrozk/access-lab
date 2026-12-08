
import {
  LayoutDashboard,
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
    title: "Genel Bakış",
    icon: LayoutDashboard,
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

export function AppSidebar() {
  const { isMobile, setOpenMobile } = useSidebar()
  const handleNavigate = () => {
    if (isMobile) setOpenMobile(false)
  }

  return (
    <Sidebar collapsible="offcanvas">
      <SidebarHeader className="border-b border-sidebar-border bg-gradient-to-br from-violet-500/10 to-transparent p-5">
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
                    render={<a href={item.href} onClick={handleNavigate} />}
                    tooltip={item.title}
                  >
                    <item.icon aria-hidden="true" />
                    <span>{item.title}</span>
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
                <SidebarMenuButton render={<a href="#reports" onClick={handleNavigate} />} tooltip="Raporlar">
                  <FileBarChart2 aria-hidden="true" />
                  <span>Raporlar</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  )
}
