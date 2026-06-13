import { useState, type ReactNode } from "react";
import { Link, useLocation, useNavigate } from "@tanstack/react-router";
import {
  LogOut,
  Settings,
  Wrench,
  AlertTriangle,
  LayoutDashboard,
  Users,
  Ticket,
  ClipboardCheck,
  Paperclip,
  BookOpen,
  BarChart3,
  Bell,
  Menu,
  Search,
} from "lucide-react";
import { toast } from "sonner";

import { useServerFn } from "@tanstack/react-start";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { BrandLogo } from "@/components/app/brand-logo";
import { ThemeToggle } from "@/components/app/theme-toggle";
import { logout } from "@/lib/auth/login.functions";
import { useAccessContext } from "@/hooks/use-access-context";
import type { AppPermission, AppRole } from "@/lib/roles";
import { CommandPalette } from "./command-palette";
import { hasAnyPermission, roleLabels } from "@/lib/roles";
import { cn } from "@/lib/utils";

type AppShellProps = {
  children: ReactNode;
  title: string;
  roles: AppRole[];
};

type NavItem = {
  to: string;
  label: string;
  icon: typeof LayoutDashboard;
  permissions?: AppPermission[];
};

const navItems: NavItem[] = [
  {
    to: "/dashboard",
    label: "لوحة التحكم",
    icon: LayoutDashboard,
    permissions: ["dashboard.read"],
  },
  {
    to: "/engineers",
    label: "المهندسون",
    icon: Wrench,
    permissions: ["engineers.read_all", "engineers.read_assigned"],
  },
  {
    to: "/catalog",
    label: "الفئات والعلامات والمنتجات",
    icon: Settings,
    permissions: ["products.read"],
  },
  {
    to: "/error-codes",
    label: "رموز الأخطاء",
    icon: AlertTriangle,
    permissions: ["error_codes.read"],
  },
  { to: "/customers", label: "العملاء", icon: Users, permissions: ["customers.read"] },
  { to: "/tickets", label: "التذاكر", icon: Ticket, permissions: ["tickets.read_all"] },
  {
    to: "/assignments",
    label: "المهام الميدانية والتركيبات",
    icon: ClipboardCheck,
    permissions: ["field_assignments.read_all", "field_assignments.read_assigned"],
  },
  {
    to: "/attachments",
    label: "المرفقات",
    icon: Paperclip,
    permissions: ["attachments.manage", "attachments.read_assigned"],
  },
  {
    to: "/knowledge-base",
    label: "قاعدة المعرفة",
    icon: BookOpen,
    permissions: ["knowledge_base.read"],
  },
  {
    to: "/reports",
    label: "التقارير",
    icon: BarChart3,
    permissions: ["reports.operational.read", "reports.management.read"],
  },
  {
    to: "/notifications",
    label: "الإشعارات",
    icon: Bell,
    permissions: ["notifications.read"],
  },
  {
    to: "/settings",
    label: "إعدادات النظام",
    icon: Settings,
    permissions: ["dashboard.read"], // Or create a specific settings.manage permission
  },
];

function getInitials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "م";
  if (parts.length === 1) return parts[0].slice(0, 2);
  return `${parts[0][0]}${parts[1][0]}`;
}

function NavLinks({ visibleItems, onClick }: { visibleItems: NavItem[]; onClick?: () => void }) {
  const location = useLocation();
  return (
    <nav className="space-y-0.5">
      {visibleItems.map((item) => {
        const Icon = item.icon;
        const active = location.pathname === item.to || location.pathname.startsWith(item.to + "/");
        return (
          <Link
            key={item.to}
            to={item.to}
            onClick={onClick}
            className={cn(
              "flex items-center justify-between rounded-lg px-3 py-2.5 text-sm transition-all",
              active
                ? "bg-primary text-primary-foreground shadow-sm"
                : "text-foreground hover:bg-accent hover:text-accent-foreground",
            )}
          >
            <span className="truncate">{item.label}</span>
            <Icon className="h-4 w-4 shrink-0 opacity-80" />
          </Link>
        );
      })}
    </nav>
  );
}

export function AppShell({ children, title, roles }: AppShellProps) {
  const navigate = useNavigate();
  const logoutFn = useServerFn(logout);
  const { data: accessData } = useAccessContext();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const visibleItems = navItems.filter((item) => {
    if (!item.permissions) return true;
    return hasAnyPermission(roles, item.permissions);
  });

  const displayName = accessData?.profile?.full_name ?? "مستخدم";

  const sideNav = (
    <aside className="sticky top-[4.25rem] hidden h-[calc(100vh-5.5rem)] flex-col rounded-xl border bg-card/80 p-3 shadow-sm backdrop-blur-sm md:flex">
      <NavLinks visibleItems={visibleItems} />
      <div className="mt-auto border-t pt-3">
        <button
          type="button"
          onClick={() => {
            document.dispatchEvent(new KeyboardEvent("keydown", { key: "k", ctrlKey: true }));
          }}
          className="flex w-full items-center justify-between rounded-lg border border-dashed px-3 py-2 text-xs text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
        >
          <span>بحث سريع</span>
          <kbd className="rounded bg-muted px-1.5 py-0.5 font-mono text-[10px]">Ctrl+K</kbd>
        </button>
      </div>
    </aside>
  );

  return (
    <div className="min-h-screen bg-background" dir="rtl">
      <header className="sticky top-0 z-30 border-b border-border/60 bg-background/85 backdrop-blur-md">
        <div className="mx-auto flex w-full max-w-7xl items-center justify-between gap-3 px-4 py-2.5 md:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <Sheet open={sidebarOpen} onOpenChange={setSidebarOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="shrink-0 md:hidden">
                  <Menu className="h-5 w-5" />
                  <span className="sr-only">فتح القائمة</span>
                </Button>
              </SheetTrigger>
              <SheetContent side="right" className="w-72 p-4">
                <div className="mb-4 mt-6 flex items-center gap-3">
                  <Avatar className="h-9 w-9">
                    <AvatarFallback className="bg-primary/10 text-xs font-semibold text-primary">
                      {getInitials(displayName)}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{displayName}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {roles.map((role) => roleLabels[role]).join(" · ")}
                    </p>
                  </div>
                </div>
                <NavLinks visibleItems={visibleItems} onClick={() => setSidebarOpen(false)} />
              </SheetContent>
            </Sheet>
            <BrandLogo size="sm" className="hidden sm:flex" />
            <div className="min-w-0 border-r pr-3">
              <p className="truncate text-xs text-muted-foreground">{title}</p>
              <h1 className="truncate text-sm font-semibold text-foreground md:text-base">
                Energie Connect
              </h1>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-1.5 md:gap-2">
            <Button
              variant="ghost"
              size="icon"
              className="hidden sm:inline-flex"
              onClick={() => {
                document.dispatchEvent(new KeyboardEvent("keydown", { key: "k", ctrlKey: true }));
              }}
              aria-label="بحث سريع"
            >
              <Search className="h-4 w-4" />
            </Button>
            <ThemeToggle />
            <span className="hidden rounded-lg bg-secondary/60 px-2.5 py-1 text-[11px] font-medium text-secondary-foreground lg:inline-block">
              {roles.map((role) => roleLabels[role]).join(" · ")}
            </span>
            <div className="hidden items-center gap-2 md:flex">
              <Avatar className="h-8 w-8">
                <AvatarFallback className="bg-primary/10 text-xs font-semibold text-primary">
                  {getInitials(displayName)}
                </AvatarFallback>
              </Avatar>
              <span className="max-w-[120px] truncate text-sm text-muted-foreground">
                {displayName}
              </span>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={async () => {
                try {
                  await logoutFn();
                  toast.success("تم تسجيل الخروج");
                  navigate({ to: "/auth", replace: true });
                } catch {
                  toast.error("تعذر تسجيل الخروج");
                }
              }}
            >
              <LogOut className="h-4 w-4" />
              <span className="hidden md:inline">خروج</span>
            </Button>
          </div>
        </div>
      </header>

      <div className="mx-auto grid w-full max-w-7xl grid-cols-1 gap-4 px-4 py-5 md:grid-cols-[240px_1fr] md:px-6">
        {sideNav}
        <main className="min-w-0 animate-in fade-in duration-300">{children}</main>
      </div>
      <CommandPalette roles={roles} />
    </div>
  );
}
