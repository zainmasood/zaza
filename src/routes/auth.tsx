import { createFileRoute, redirect, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState, type FormEvent } from "react";
import { Eye, EyeOff, Loader2, LogIn, ShieldCheck, Sparkles } from "lucide-react";
import { toast } from "sonner";

import { BrandLogo } from "@/components/app/brand-logo";
import { ThemeToggle } from "@/components/app/theme-toggle";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { login } from "@/lib/auth/login.functions";
import { getCurrentUser } from "@/lib/auth/login.functions";
import { getClientRoles } from "@/lib/auth-client";
import { roleHomePath } from "@/lib/roles";

const highlights = [
  "إدارة موحدة للمهندسين الفنيين وحالات التوفر",
  "قاعدة بيانات للفئات والعلامات والموديلات",
  "توثيق رموز الأعطال والحلول المقترحة",
  "تقارير تشغيلية لمديري العمليات",
];

export const Route = createFileRoute("/auth")({
  ssr: false,
  beforeLoad: async () => {
    const user = await getCurrentUser();
    if (user) {
      throw redirect({ to: "/dashboard" });
    }
  },
  head: () => ({
    meta: [
      { title: "تسجيل الدخول | Energie Connect" },
      {
        name: "description",
        content: "تسجيل الدخول إلى نظام إدارة الصيانة والخدمة الميدانية للطاقة الشمسية.",
      },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const loginFn = useServerFn(login);

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState<{ identifier?: string; password?: string }>({});

  useEffect(() => {
    const cached = localStorage.getItem("remember_identifier");
    if (cached) setIdentifier(cached);
  }, []);

  const validate = () => {
    const errs: { identifier?: string; password?: string } = {};
    if (!identifier.trim()) errs.identifier = "يرجى إدخال البريد الإلكتروني أو رقم الهاتف";
    else if (identifier.trim().length < 3) errs.identifier = "الإدخال قصير جدًا";
    if (!password) errs.password = "يرجى إدخال كلمة المرور";
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!validate()) return;

    setIsLoading(true);
    try {
      const result = await loginFn({ data: { identifier: identifier.trim(), password } });

      const roles = await getClientRoles(result.userId);
      if (roles.length === 0) {
        toast.error("لا يوجد دور مخصص لهذا الحساب");
        return;
      }

      if (rememberMe) localStorage.setItem("remember_identifier", identifier.trim());
      else localStorage.removeItem("remember_identifier");

      const preferredRole = roles.includes("support_engineer")
        ? "support_engineer"
        : roles.includes("manager")
          ? "manager"
          : roles.includes("field_engineer")
            ? "field_engineer"
            : roles[0];

      const homePath = roleHomePath[preferredRole as keyof typeof roleHomePath] || "/dashboard";
      toast.success("تم تسجيل الدخول بنجاح");
      await navigate({ to: homePath, replace: true });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "فشل تسجيل الدخول");
    } finally {
      setIsLoading(false);
    }
  };

  const inputClass = (field: "identifier" | "password") =>
    errors[field] ? "border-destructive focus-visible:ring-destructive" : "";

  return (
    <div className="relative min-h-screen overflow-hidden bg-background" dir="rtl">
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -top-24 left-1/3 h-72 w-72 rounded-full bg-secondary/20 blur-3xl" />
        <div className="absolute bottom-0 right-1/4 h-64 w-64 rounded-full bg-primary/10 blur-3xl" />
      </div>

      <header className="mx-auto flex w-full max-w-5xl items-center justify-between px-4 py-4 md:px-6">
        <BrandLogo size="sm" />
        <ThemeToggle />
      </header>

      <div className="mx-auto flex min-h-[calc(100vh-4rem)] w-full max-w-5xl items-center justify-center px-4 py-8 md:px-6">
        <div className="grid w-full gap-6 lg:grid-cols-[1.05fr_0.95fr]">
          <section className="hidden rounded-2xl border bg-card/80 p-8 shadow-sm backdrop-blur-sm lg:block">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
              <Sparkles className="h-3.5 w-3.5" />
              منصة تشغيلية متكاملة
            </div>
            <h1 className="text-2xl font-bold leading-snug text-foreground md:text-3xl">
              مرحبًا بك في Energie Connect
            </h1>
            <p className="mt-4 text-sm leading-8 text-muted-foreground md:text-base">
              منصة تشغيلية لشركات الطاقة الشمسية لإدارة المهندسين، المنتجات، ورموز الأعطال بسير عمل
              واضح ومناسب للفرق المكتبية والميدانية.
            </p>
            <ul className="mt-8 space-y-3">
              {highlights.map((item) => (
                <li key={item} className="flex items-start gap-3 text-sm text-foreground">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-secondary-foreground" />
                  {item}
                </li>
              ))}
            </ul>
          </section>

          <Card className="border-border/70 shadow-lg">
            <CardHeader className="space-y-1">
              <CardTitle className="text-xl">تسجيل الدخول</CardTitle>
              <CardDescription>استخدم البريد الإلكتروني أو رقم الهاتف وكلمة المرور</CardDescription>
            </CardHeader>
            <CardContent>
              <form className="space-y-4" onSubmit={submit} noValidate>
                <div className="space-y-2">
                  <Label htmlFor="identifier">البريد الإلكتروني أو رقم الهاتف</Label>
                  <Input
                    id="identifier"
                    value={identifier}
                    onChange={(e) => {
                      setIdentifier(e.target.value);
                      if (errors.identifier) setErrors((p) => ({ ...p, identifier: undefined }));
                    }}
                    placeholder="example@company.com أو 01000000000"
                    autoComplete="username"
                    dir="rtl"
                    className={inputClass("identifier")}
                    disabled={isLoading}
                  />
                  {errors.identifier && (
                    <p className="text-xs text-destructive" role="alert">
                      {errors.identifier}
                    </p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="password">كلمة المرور</Label>
                  <div className="relative">
                    <Input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        if (errors.password) setErrors((p) => ({ ...p, password: undefined }));
                      }}
                      placeholder="••••••••"
                      autoComplete="current-password"
                      dir="ltr"
                      className={`pl-10 ${inputClass("password")}`}
                      disabled={isLoading}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="absolute left-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-muted-foreground transition-colors hover:text-foreground"
                      aria-label={showPassword ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}
                      tabIndex={-1}
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  {errors.password && (
                    <p className="text-xs text-destructive" role="alert">
                      {errors.password}
                    </p>
                  )}
                </div>

                <label className="flex cursor-pointer items-center justify-start gap-2 text-sm text-muted-foreground">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(event) => setRememberMe(event.target.checked)}
                    className="h-4 w-4 rounded border-input accent-primary"
                    disabled={isLoading}
                  />
                  تذكر بيانات الدخول
                </label>

                <Button type="submit" className="w-full" disabled={isLoading}>
                  {isLoading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      جاري تسجيل الدخول...
                    </>
                  ) : (
                    <>
                      <LogIn className="h-4 w-4" />
                      دخول
                    </>
                  )}
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
