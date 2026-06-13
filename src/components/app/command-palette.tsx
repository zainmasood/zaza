import { useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  LayoutDashboard,
  Users,
  Network,
  Ticket,
  ClipboardCheck,
  BookOpen,
  Wrench,
  BarChart3,
  Bell,
  Plus,
  Search,
  Settings,
  AlertTriangle,
  Paperclip,
} from "lucide-react";

type QuickAction = {
  id: string;
  label: string;
  icon: typeof Search;
  action: () => void;
  category: string;
};

export function CommandPalette({ roles }: { roles: string[] }) {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((prev) => !prev);
      }
    };
    document.addEventListener("keydown", down);
    return () => document.removeEventListener("keydown", down);
  }, []);

  const actions: QuickAction[] = [
    {
      id: "go-dashboard",
      label: "لوحة التحكم",
      icon: LayoutDashboard,
      action: () => navigate({ to: "/dashboard" }),
      category: "صفحات",
    },
    {
      id: "go-customers",
      label: "العملاء",
      icon: Users,
      action: () => navigate({ to: "/customers" }),
      category: "صفحات",
    },
    {
      id: "go-systems",
      label: "أنظمة العملاء",
      icon: Network,
      action: () => navigate({ to: "/customer-systems" }),
      category: "صفحات",
    },
    {
      id: "go-tickets",
      label: "التذاكر",
      icon: Ticket,
      action: () => navigate({ to: "/tickets" }),
      category: "صفحات",
    },
    {
      id: "go-assignments",
      label: "المهام الميدانية",
      icon: ClipboardCheck,
      action: () => navigate({ to: "/assignments" }),
      category: "صفحات",
    },
    {
      id: "go-knowledge",
      label: "قاعدة المعرفة",
      icon: BookOpen,
      action: () => navigate({ to: "/knowledge-base" }),
      category: "صفحات",
    },
    {
      id: "go-engineers",
      label: "المهندسون",
      icon: Wrench,
      action: () => navigate({ to: "/engineers" }),
      category: "صفحات",
    },
    {
      id: "go-reports",
      label: "التقارير",
      icon: BarChart3,
      action: () => navigate({ to: "/reports" }),
      category: "صفحات",
    },
    {
      id: "go-notifications",
      label: "الإشعارات",
      icon: Bell,
      action: () => navigate({ to: "/notifications" }),
      category: "صفحات",
    },
    {
      id: "go-catalog",
      label: "الفئات والمنتجات",
      icon: Settings,
      action: () => navigate({ to: "/catalog" }),
      category: "صفحات",
    },
    {
      id: "go-error-codes",
      label: "رموز الأخطاء",
      icon: AlertTriangle,
      action: () => navigate({ to: "/error-codes" }),
      category: "صفحات",
    },
    {
      id: "go-attachments",
      label: "المرفقات",
      icon: Paperclip,
      action: () => navigate({ to: "/attachments" }),
      category: "صفحات",
    },
    ...(roles.includes("support_engineer") || roles.includes("manager")
      ? [
          {
            id: "new-ticket",
            label: "إنشاء تذكرة جديدة",
            icon: Plus,
            action: () => navigate({ to: "/tickets" }),
            category: "إجراءات سريعة",
          },
          {
            id: "new-customer",
            label: "إضافة عميل جديد",
            icon: Plus,
            action: () => navigate({ to: "/customers" }),
            category: "إجراءات سريعة",
          },
          {
            id: "new-assignment",
            label: "إنشاء مهمة ميدانية",
            icon: Plus,
            action: () => navigate({ to: "/assignments" }),
            category: "إجراءات سريعة",
          },
          {
            id: "new-knowledge",
            label: "إضافة مادة معرفية",
            icon: Plus,
            action: () => navigate({ to: "/knowledge-base" }),
            category: "إجراءات سريعة",
          },
        ]
      : []),
  ];

  return (
    <CommandDialog open={open} onOpenChange={setOpen}>
      <CommandInput placeholder="اكتب أمرًا أو ابحث عن صفحة..." />
      <CommandList>
        <CommandEmpty>لا توجد نتائج.</CommandEmpty>
        <CommandGroup heading="صفحات">
          {actions
            .filter((a) => a.category === "صفحات")
            .map((action) => (
              <CommandItem
                key={action.id}
                onSelect={() => {
                  setOpen(false);
                  action.action();
                }}
              >
                <action.icon className="h-4 w-4" />
                <span>{action.label}</span>
              </CommandItem>
            ))}
        </CommandGroup>
        <CommandGroup heading="إجراءات سريعة">
          {actions
            .filter((a) => a.category === "إجراءات سريعة")
            .map((action) => (
              <CommandItem
                key={action.id}
                onSelect={() => {
                  setOpen(false);
                  action.action();
                }}
              >
                <action.icon className="h-4 w-4" />
                <span>{action.label}</span>
              </CommandItem>
            ))}
        </CommandGroup>
      </CommandList>
    </CommandDialog>
  );
}
