import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useMemo, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Loader2, Copy, Check, Info, FileText, Wrench, Edit } from "lucide-react";

import { AppShell } from "@/components/app/app-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useAccessContext } from "@/hooks/use-access-context";
import { requireRole } from "@/lib/auth-client";
import { getCatalogData, listErrorCodes, saveErrorCode } from "@/lib/phase1.functions";
import { hasAnyPermission } from "@/lib/roles";

export const Route = createFileRoute("/_authenticated/error-codes")({
  beforeLoad: async () => {
    await requireRole(["support_engineer", "field_engineer", "manager"]);
  },
  component: ErrorCodesPage,
});

function ErrorCodesPage() {
  const queryClient = useQueryClient();
  const listFn = useServerFn(listErrorCodes);
  const saveFn = useServerFn(saveErrorCode);
  const catalogFn = useServerFn(getCatalogData);
  const { data: accessData } = useAccessContext();
  const roles = accessData?.roles ?? [];
  const canManage = hasAnyPermission(roles, ["error_codes.manage"]);

  const {
    data: errorCodes = [],
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ["error-codes"],
    queryFn: () => listFn(),
  });

  const { data: catalog } = useQuery({
    queryKey: ["catalog-ref"],
    queryFn: () => catalogFn(),
  });

  const products = catalog?.products ?? [];

  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [productFilter, setProductFilter] = useState("all");
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    id: "",
    product_id: "",
    code: "",
    category: "technical",
    description: "",
    common_causes: "",
    recommended_solution: "",
    occurrences_count: 0,
  });
  const [solutionDialogItem, setSolutionDialogItem] = useState<{
    id: string;
    code: string;
    category: string;
    description: string | null;
    common_causes: string | null;
    recommended_solution: string | null;
    occurrences_count: number;
    product_id: string | null;
  } | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const copyToClipboard = async (text: string, itemId?: string) => {
    try {
      await navigator.clipboard.writeText(text);
      if (itemId) setCopiedId(itemId);
      toast.success("تم النسخ بنجاح");
      setTimeout(() => setCopiedId(null), 2000);
    } catch (err) {
      toast.error("فشل النسخ");
    }
  };

  const filtered = useMemo(() => {
    return errorCodes.filter((item) => {
      if (categoryFilter !== "all" && item.category !== categoryFilter) return false;
      if (productFilter !== "all" && item.product_id !== productFilter) return false;
      const productModel = products.find((p) => p.id === item.product_id)?.model ?? "";
      const text =
        `${item.code} ${item.description ?? ""} ${item.common_causes ?? ""} ${item.recommended_solution ?? ""} ${productModel}`.toLowerCase();
      return text.includes(search.toLowerCase());
    });
  }, [errorCodes, products, search, categoryFilter, productFilter]);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (form.code.trim().length < 1 || form.code.trim().length > 60) {
      toast.error("قيمة كود الخطأ غير صالحة");
      return;
    }
    if (form.occurrences_count < 0) {
      toast.error("عدد التكرار لا يمكن أن يكون سالبًا");
      return;
    }

    try {
      await saveFn({
        data: {
          id: form.id || undefined,
          product_id: form.product_id || null,
          code: form.code,
          category: form.category as "software" | "technical",
          description: form.description || null,
          common_causes: form.common_causes || null,
          recommended_solution: form.recommended_solution || null,
          occurrences_count: Number(form.occurrences_count) || 0,
        },
      });
      toast.success("تم حفظ رمز الخطأ");
      setOpen(false);
      setForm({
        id: "",
        product_id: "",
        code: "",
        category: "technical",
        description: "",
        common_causes: "",
        recommended_solution: "",
        occurrences_count: 0,
      });
      queryClient.invalidateQueries({ queryKey: ["error-codes"] });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "تعذر حفظ البيانات");
    }
  };

  return (
    <AppShell roles={roles} title="إدارة رموز الأخطاء">
      <div className="space-y-4">
        <div className="flex flex-col gap-2 rounded-lg border bg-card p-4 md:flex-row md:items-center md:justify-between">
          <div className="grid flex-1 grid-cols-1 gap-2 sm:grid-cols-3">
            <Input
              placeholder="بحث بالكود أو الوصف أو الموديل"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger>
                <SelectValue placeholder="تصنيف الخطأ" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">كل التصنيفات</SelectItem>
                <SelectItem value="technical">تقني</SelectItem>
                <SelectItem value="software">برمجي</SelectItem>
              </SelectContent>
            </Select>
            <Select value={productFilter} onValueChange={setProductFilter}>
              <SelectTrigger>
                <SelectValue placeholder="المنتج" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">كل المنتجات</SelectItem>
                {products.map((product) => (
                  <SelectItem key={product.id} value={product.id}>
                    {product.model}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {canManage && <Button onClick={() => setOpen(true)}>إضافة رمز خطأ</Button>}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {isLoading ? (
            <div className="col-span-full py-12 text-center text-muted-foreground flex justify-center items-center">
              <Loader2 className="h-6 w-6 animate-spin mr-2" /> جاري التحميل...
            </div>
          ) : isError ? (
            <div className="col-span-full py-12 text-center flex flex-col items-center gap-2">
              <p className="text-destructive">تعذر تحميل رموز الأخطاء</p>
              <Button variant="outline" size="sm" onClick={() => refetch()}>
                إعادة المحاولة
              </Button>
            </div>
          ) : filtered.length === 0 ? (
            <div className="col-span-full py-12 text-center text-muted-foreground">
              لا توجد رموز أخطاء مطابقة.
            </div>
          ) : (
            filtered.map((item) => (
              <Card
                key={item.id}
                className="flex flex-col h-full hover:shadow-md transition-shadow"
              >
                <CardHeader className="pb-3 flex flex-row items-start justify-between space-y-0">
                  <div className="flex flex-col gap-1.5">
                    <CardTitle className="text-lg font-bold flex items-center gap-2">
                      <span dir="ltr" className="bg-muted px-2 py-0.5 rounded text-primary">
                        {item.code}
                      </span>
                    </CardTitle>
                    <span className="text-xs text-muted-foreground">
                      المنتج:{" "}
                      {products.find((product) => product.id === item.product_id)?.model ?? "—"}
                    </span>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    {item.category === "technical" ? (
                      <Badge
                        variant="outline"
                        className="border-orange-200 text-orange-700 bg-orange-50 gap-1"
                      >
                        <Wrench className="w-3 h-3" /> تقني
                      </Badge>
                    ) : (
                      <Badge
                        variant="outline"
                        className="border-blue-200 text-blue-700 bg-blue-50 gap-1"
                      >
                        <FileText className="w-3 h-3" /> برمجي
                      </Badge>
                    )}
                    {item.occurrences_count > 10 ? (
                      <Badge variant="destructive" className="text-[10px]">
                        تكرار عالي ({item.occurrences_count})
                      </Badge>
                    ) : item.occurrences_count > 0 ? (
                      <Badge variant="secondary" className="text-[10px]">
                        تكرار ({item.occurrences_count})
                      </Badge>
                    ) : null}
                  </div>
                </CardHeader>
                <CardContent className="flex-1 space-y-3 pb-3">
                  <div>
                    <span className="text-xs font-semibold text-muted-foreground mb-1 block">
                      الوصف
                    </span>
                    <p className="text-sm line-clamp-2">{item.description ?? "لا يوجد وصف"}</p>
                  </div>
                </CardContent>
                <CardFooter className="pt-3 border-t flex items-center justify-between gap-2">
                  <Button
                    variant="default"
                    className="flex-1"
                    onClick={() => setSolutionDialogItem(item)}
                  >
                    عرض التفاصيل والحل
                  </Button>
                  {canManage && (
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={() => {
                        setForm({
                          id: item.id,
                          product_id: item.product_id ?? "",
                          code: item.code,
                          category: item.category,
                          description: item.description ?? "",
                          common_causes: item.common_causes ?? "",
                          recommended_solution: item.recommended_solution ?? "",
                          occurrences_count: item.occurrences_count,
                        });
                        setOpen(true);
                      }}
                    >
                      <Edit className="h-4 w-4" />
                    </Button>
                  )}
                </CardFooter>
              </Card>
            ))
          )}
        </div>

        {/* Dialog for showing solution details */}
        <Dialog
          open={!!solutionDialogItem}
          onOpenChange={(open) => !open && setSolutionDialogItem(null)}
        >
          <DialogContent className="sm:max-w-xl">
            {solutionDialogItem && (
              <>
                <DialogHeader>
                  <DialogTitle className="flex items-center gap-2 text-xl">
                    <Info className="w-5 h-5 text-primary" />
                    تفاصيل رمز الخطأ{" "}
                    <span dir="ltr" className="text-muted-foreground ml-1">
                      [{solutionDialogItem.code}]
                    </span>
                  </DialogTitle>
                  <DialogDescription>
                    المنتج:{" "}
                    {products.find((p) => p.id === solutionDialogItem.product_id)?.model ??
                      "غير محدد"}
                  </DialogDescription>
                </DialogHeader>

                <ScrollArea className="max-h-[60vh] pr-4">
                  <div className="space-y-6 pt-2">
                    <div className="space-y-1.5">
                      <h4 className="font-semibold text-sm flex items-center gap-2">
                        الوصف الكامل
                      </h4>
                      <p className="text-sm bg-muted p-3 rounded-md leading-relaxed whitespace-pre-wrap">
                        {solutionDialogItem.description || "غير متوفر"}
                      </p>
                    </div>

                    <div className="space-y-1.5">
                      <h4 className="font-semibold text-sm flex items-center gap-2">
                        الأسباب الشائعة
                      </h4>
                      <p className="text-sm bg-destructive/10 text-destructive-foreground p-3 rounded-md leading-relaxed whitespace-pre-wrap">
                        {solutionDialogItem.common_causes || "غير متوفر"}
                      </p>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <h4 className="font-semibold text-sm flex items-center gap-2 text-green-700">
                          الحل المقترح
                        </h4>
                        {solutionDialogItem.recommended_solution && (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-7 text-xs"
                            onClick={() =>
                              copyToClipboard(
                                solutionDialogItem.recommended_solution ?? "",
                                solutionDialogItem.id,
                              )
                            }
                          >
                            {copiedId === solutionDialogItem.id ? (
                              <Check className="h-3 w-3 ml-1 text-green-600" />
                            ) : (
                              <Copy className="h-3 w-3 ml-1" />
                            )}
                            {copiedId === solutionDialogItem.id ? "تم النسخ" : "نسخ الحل"}
                          </Button>
                        )}
                      </div>
                      <p className="text-sm bg-green-50 text-green-900 border border-green-100 p-3 rounded-md leading-relaxed whitespace-pre-wrap">
                        {solutionDialogItem.recommended_solution || "لم يتم تحديد حل مقترح بعد."}
                      </p>
                    </div>
                  </div>
                </ScrollArea>
              </>
            )}
          </DialogContent>
        </Dialog>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{form.id ? "تعديل رمز خطأ" : "إضافة رمز خطأ"}</DialogTitle>
            <DialogDescription>
              أدخل الكود والتصنيف مع السبب والحل المقترح لسهولة الاستخدام لاحقًا.
            </DialogDescription>
          </DialogHeader>

          <form className="space-y-3" onSubmit={submit}>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="code">الكود</Label>
                <Input
                  id="code"
                  value={form.code}
                  onChange={(e) => setForm((p) => ({ ...p, code: e.target.value }))}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label>التصنيف</Label>
                <Select
                  value={form.category}
                  onValueChange={(value) => setForm((p) => ({ ...p, category: value }))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="technical">تقني</SelectItem>
                    <SelectItem value="software">برمجي</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label>المنتج المرتبط (اختياري)</Label>
              <Select
                value={form.product_id || "none"}
                onValueChange={(value) =>
                  setForm((p) => ({ ...p, product_id: value === "none" ? "" : value }))
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="اختر منتجًا" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">بدون ربط</SelectItem>
                  {products.map((product) => (
                    <SelectItem key={product.id} value={product.id}>
                      {product.model}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="desc">الوصف</Label>
              <Textarea
                id="desc"
                value={form.description}
                onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="causes">الأسباب الشائعة</Label>
              <Textarea
                id="causes"
                value={form.common_causes}
                onChange={(e) => setForm((p) => ({ ...p, common_causes: e.target.value }))}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="solution">الحل المقترح</Label>
              <Textarea
                id="solution"
                value={form.recommended_solution}
                onChange={(e) => setForm((p) => ({ ...p, recommended_solution: e.target.value }))}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="count">عدد التكرار</Label>
              <Input
                id="count"
                type="number"
                min={0}
                value={String(form.occurrences_count)}
                onChange={(e) =>
                  setForm((p) => ({ ...p, occurrences_count: Number(e.target.value) || 0 }))
                }
              />
            </div>

            <div className="flex justify-start gap-2">
              <Button type="submit">حفظ</Button>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                إلغاء
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}
