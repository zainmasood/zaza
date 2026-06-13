import { createFileRoute, redirect, Link } from "@tanstack/react-router";
import {
  ArrowLeft,
  BarChart3,
  BookOpen,
  Shield,
  Sun,
  Ticket,
  Users,
  Wrench,
  Zap,
} from "lucide-react";

import { BrandLogo } from "@/components/app/brand-logo";
import { ThemeToggle } from "@/components/app/theme-toggle";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { getCurrentUser } from "@/lib/auth/login.functions";

const features = [
  {
    icon: Ticket,
    title: "إدارة التذاكر",
    description: "متابعة البلاغات من الاستقبال حتى الإغلاق مع مسارات حل واضحة.",
  },
  {
    icon: Wrench,
    title: "المهام الميدانية",
    description: "جدولة الزيارات وتتبع التنفيذ مع تقارير ميدانية مرتبطة.",
  },
  {
    icon: BookOpen,
    title: "قاعدة المعرفة",
    description: "توثيق الحلول وقياس فاعليتها لخفض زمن الإصلاح.",
  },
  {
    icon: BarChart3,
    title: "تقارير تشغيلية",
    description: "لوحات ومؤشرات لأداء الفريق والمنتجات الأكثر إشكالًا.",
  },
  {
    icon: Users,
    title: "العملاء والأنظمة",
    description: "سجل موحد للعملاء والتركيبات ومكونات كل نظم شمسية.",
  },
  {
    icon: Shield,
    title: "صلاحيات متعددة",
    description: "أدوار مخصصة لمهندسي الدعم والميدان والإدارة.",
  },
];

const stats = [
  { value: "360°", label: "رؤية تشغيلية" },
  { value: "RTL", label: "واجهة عربية كاملة" },
  { value: "24/7", label: "جاهز للفرق الميدانية" },
];

export const Route = createFileRoute("/")({
  beforeLoad: async () => {
    const user = await getCurrentUser();
    if (user) {
      throw redirect({ to: "/dashboard" });
    }
  },
  head: () => ({
    meta: [
      { title: "Energie Connect — نظام إدارة الصيانة والخدمة الميدانية" },
      {
        name: "description",
        content:
          "منصة عربية احترافية لإدارة مهندسي الصيانة والمنتجات ورموز الأعطال لشركات الطاقة الشمسية.",
      },
      { property: "og:title", content: "Energie Connect — نظام إدارة الصيانة الميدانية" },
      {
        property: "og:description",
        content: "منصة تشغيلية لإدارة فرق الدعم والصيانة الميدانية في شركات الطاقة الشمسية.",
      },
    ],
  }),
  component: Index,
});

function Index() {
  return (
    <div className="relative min-h-screen overflow-hidden bg-background" dir="rtl">
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -top-32 right-1/4 h-96 w-96 rounded-full bg-secondary/25 blur-3xl" />
        <div className="absolute bottom-0 left-1/4 h-80 w-80 rounded-full bg-primary/10 blur-3xl" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-secondary/5 via-transparent to-transparent" />
      </div>

      <header className="sticky top-0 z-20 border-b border-border/60 bg-background/80 backdrop-blur-md">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-3 md:px-6">
          <BrandLogo size="md" />
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Button asChild size="sm">
              <Link to="/auth">تسجيل الدخول</Link>
            </Button>
          </div>
        </div>
      </header>

      <main>
        <section className="mx-auto max-w-6xl px-4 pb-16 pt-14 md:px-6 md:pt-20">
          <div className="mx-auto max-w-3xl text-center">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border bg-card/80 px-4 py-1.5 text-xs font-medium text-muted-foreground shadow-sm backdrop-blur">
              <Zap className="h-3.5 w-3.5 text-secondary-foreground" />
              منصة تشغيلية لشركات الطاقة الشمسية
            </div>
            <h1 className="text-3xl font-extrabold leading-tight tracking-tight text-foreground md:text-5xl">
              إدارة الصيانة والخدمة الميدانية
              <span className="mt-2 block bg-gradient-to-l from-primary to-secondary bg-clip-text text-transparent">
                باحترافية ووضوح
              </span>
            </h1>
            <p className="mx-auto mt-5 max-w-2xl text-base leading-8 text-muted-foreground md:text-lg">
              Energie Connect يوحّد التذاكر والمهام الميدانية وقاعدة المعرفة في منصة عربية واحدة،
              مصممة لفرق الدعم الفني والمهندسين الميدانيين ومديري العمليات.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Button asChild size="lg" className="min-w-40 shadow-md">
                <Link to="/auth">
                  <Sun className="h-4 w-4" />
                  ابدأ الآن
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="min-w-40">
                <a href="#features">
                  <ArrowLeft className="h-4 w-4" />
                  استكشف المميزات
                </a>
              </Button>
            </div>
          </div>

          <div className="mt-14 grid grid-cols-3 gap-4 md:gap-8">
            {stats.map((stat) => (
              <div
                key={stat.label}
                className="rounded-2xl border bg-card/60 p-4 text-center shadow-sm backdrop-blur-sm transition-transform hover:-translate-y-0.5 md:p-6"
              >
                <p className="text-2xl font-bold text-primary md:text-3xl">{stat.value}</p>
                <p className="mt-1 text-xs text-muted-foreground md:text-sm">{stat.label}</p>
              </div>
            ))}
          </div>
        </section>

        <section id="features" className="border-t bg-muted/30 py-16 md:py-20">
          <div className="mx-auto max-w-6xl px-4 md:px-6">
            <div className="mb-10 text-center">
              <h2 className="text-2xl font-bold text-foreground md:text-3xl">
                كل ما تحتاجه في مكان واحد
              </h2>
              <p className="mt-3 text-sm text-muted-foreground md:text-base">
                سير عمل متكامل من استقبال البلاغ حتى إغلاق التذكرة وتسجيل المعرفة
              </p>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {features.map((feature) => {
                const Icon = feature.icon;
                return (
                  <Card
                    key={feature.title}
                    className="group border-border/70 bg-card/80 shadow-sm transition-all hover:-translate-y-1 hover:shadow-md"
                  >
                    <CardContent className="p-6">
                      <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 transition-colors group-hover:bg-primary/15">
                        <Icon className="h-5 w-5 text-primary" />
                      </div>
                      <h3 className="font-semibold text-foreground">{feature.title}</h3>
                      <p className="mt-2 text-sm leading-7 text-muted-foreground">
                        {feature.description}
                      </p>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        </section>

        <section className="py-16 md:py-20">
          <div className="mx-auto max-w-3xl px-4 text-center md:px-6">
            <h2 className="text-2xl font-bold text-foreground md:text-3xl">جاهز للنشر والتشغيل</h2>
            <p className="mt-4 text-sm leading-7 text-muted-foreground md:text-base">
              منصة آمنة بصلاحيات متعددة الأدوار، قاعدة بيانات محلية، وواجهة عربية كاملة — مناسبة
              للفرق المكتبية والميدانية على حد سواء.
            </p>
            <Button asChild size="lg" className="mt-8">
              <Link to="/auth">الدخول إلى المنصة</Link>
            </Button>
          </div>
        </section>
      </main>

      <footer className="border-t py-6 text-center text-xs text-muted-foreground">
        <p>© {new Date().getFullYear()} Energie Connect — نظام إدارة الصيانة الميدانية</p>
      </footer>
    </div>
  );
}
