import { useState, useEffect } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, Settings2, Trash2, Edit } from "lucide-react";
import { toast } from "sonner";
import { useAccessContext } from "@/hooks/use-access-context";
import { useServerFn } from "@tanstack/react-start";
import { requireRole } from "@/lib/auth-client";

import { listSystemOptions, saveSystemOption, deleteSystemOption } from "@/lib/phase1.functions";

type SystemOptionItem = {
  id: string;
  group: string;
  label: string;
  value: string;
  parent_value: string | null;
  sort_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};
import { AppShell } from "@/components/app/app-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Switch } from "@/components/ui/switch";

export const Route = createFileRoute("/_authenticated/settings")({
  beforeLoad: async () => {
    await requireRole(["support_engineer", "manager"]);
  },
  component: SettingsPage,
});

const SETTINGS_GROUPS = [
  { value: "governorates", label: "المحافظات" },
  { value: "cities", label: "المدن" },
  { value: "specializations", label: "التخصصات" },
  { value: "engineer_types", label: "أنواع المهندسين" },
];

const defaultFormState = {
  label: "",
  value: "",
  parent_value: "",
  sort_order: 0,
  is_active: true,
};

function SettingsPage() {
  const { data: accessData } = useAccessContext();
  const roles = accessData?.roles ?? [];
  const queryClient = useQueryClient();
  const [activeGroup, setActiveGroup] = useState("governorates");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<SystemOptionItem | null>(null);

  const [formState, setFormState] = useState(defaultFormState);

  const listOptionsFn = useServerFn(listSystemOptions);
  const saveOptionFn = useServerFn(saveSystemOption);
  const deleteOptionFn = useServerFn(deleteSystemOption);

  const { data: options = [], isLoading } = useQuery({
    queryKey: ["system-options"],
    queryFn: () => listOptionsFn(),
  });

  const saveMutation = useMutation({
    mutationFn: (args: { data: Record<string, unknown> }) => saveOptionFn(args),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["system-options"] });
      toast.success("تم الحفظ بنجاح");
      setIsDialogOpen(false);
      setEditingItem(null);
    },
    onError: () => toast.error("حدث خطأ أثناء الحفظ"),
  });

  const deleteMutation = useMutation({
    mutationFn: (args: { data: Record<string, unknown> }) => deleteOptionFn(args),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["system-options"] });
      toast.success("تم الحذف بنجاح");
    },
    onError: () => toast.error("حدث خطأ أثناء الحذف"),
  });

  const filteredOptions = options.filter((opt) => opt.group === activeGroup);
  const parentOptions = options.filter((opt) => opt.group === "governorates"); // For cities

  useEffect(() => {
    if (editingItem) {
      setFormState({
        label: editingItem.label,
        value: editingItem.value,
        parent_value: editingItem.parent_value || "",
        sort_order: editingItem.sort_order || 0,
        is_active: editingItem.is_active,
      });
    } else {
      setFormState(defaultFormState);
    }
  }, [editingItem, isDialogOpen]);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    saveMutation.mutate({
      data: {
        id: editingItem?.id,
        group: activeGroup,
        label: formState.label,
        value: formState.value,
        parent_value: formState.parent_value || undefined,
        sort_order: Number(formState.sort_order) || 0,
        is_active: formState.is_active,
      },
    });
  };

  const openEdit = (item: SystemOptionItem) => {
    setEditingItem(item);
    setIsDialogOpen(true);
  };

  const openNew = () => {
    setEditingItem(null);
    setIsDialogOpen(true);
  };

  return (
    <AppShell title="إعدادات النظام" roles={roles}>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">إعدادات النظام</h2>
            <p className="text-muted-foreground">
              إدارة القيم الديناميكية للقوائم المنسدلة في النظام
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-[200px_1fr] gap-6">
          <Card className="h-fit">
            <CardContent className="p-2 flex flex-col gap-1">
              {SETTINGS_GROUPS.map((group) => (
                <Button
                  key={group.value}
                  variant={activeGroup === group.value ? "default" : "ghost"}
                  className="justify-start w-full"
                  onClick={() => setActiveGroup(group.value)}
                >
                  <Settings2 className="ml-2 h-4 w-4" />
                  {group.label}
                </Button>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0">
              <div>
                <CardTitle>{SETTINGS_GROUPS.find((g) => g.value === activeGroup)?.label}</CardTitle>
                <CardDescription>إدارة خيارات القائمة</CardDescription>
              </div>
              <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                <DialogTrigger asChild>
                  <Button onClick={openNew}>
                    <Plus className="ml-2 h-4 w-4" />
                    إضافة جديد
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>{editingItem ? "تعديل القيمة" : "إضافة قيمة جديدة"}</DialogTitle>
                  </DialogHeader>
                  <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="space-y-2">
                      <Label>الاسم المعروض (Label)</Label>
                      <Input
                        name="label"
                        value={formState.label}
                        onChange={(e) => setFormState((s) => ({ ...s, label: e.target.value }))}
                        required
                        placeholder="مثال: الرياض"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>القيمة البرمجية (Value)</Label>
                      <Input
                        name="value"
                        value={formState.value}
                        onChange={(e) => setFormState((s) => ({ ...s, value: e.target.value }))}
                        required
                        placeholder="مثال: riyadh"
                        dir="ltr"
                      />
                    </div>
                    {activeGroup === "cities" && (
                      <div className="space-y-2">
                        <Label>المحافظة التابعة لها</Label>
                        <Select
                          value={formState.parent_value}
                          onValueChange={(v) => setFormState((s) => ({ ...s, parent_value: v }))}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="اختر المحافظة" />
                          </SelectTrigger>
                          <SelectContent>
                            {parentOptions.map((opt) => (
                              <SelectItem key={opt.id} value={opt.value}>
                                {opt.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    )}
                    <div className="space-y-2">
                      <Label>الترتيب</Label>
                      <Input
                        type="number"
                        name="sort_order"
                        value={formState.sort_order}
                        onChange={(e) =>
                          setFormState((s) => ({ ...s, sort_order: Number(e.target.value) }))
                        }
                      />
                    </div>
                    <div className="flex items-center justify-between rounded-lg border p-3">
                      <Label htmlFor="is_active">مفعل</Label>
                      <Switch
                        id="is_active"
                        checked={formState.is_active}
                        onCheckedChange={(c) => setFormState((s) => ({ ...s, is_active: c }))}
                      />
                    </div>
                    <DialogFooter>
                      <Button type="submit" disabled={saveMutation.isPending}>
                        {saveMutation.isPending ? "جاري الحفظ..." : "حفظ"}
                      </Button>
                    </DialogFooter>
                  </form>
                </DialogContent>
              </Dialog>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>الاسم المعروض</TableHead>
                    <TableHead>القيمة</TableHead>
                    {activeGroup === "cities" && <TableHead>المحافظة</TableHead>}
                    <TableHead>الترتيب</TableHead>
                    <TableHead>الحالة</TableHead>
                    <TableHead className="w-[100px]"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isLoading ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center py-4">
                        جاري التحميل...
                      </TableCell>
                    </TableRow>
                  ) : filteredOptions.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center py-4 text-muted-foreground">
                        لا توجد بيانات
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredOptions.map((item) => (
                      <TableRow key={item.id}>
                        <TableCell className="font-medium">{item.label}</TableCell>
                        <TableCell dir="ltr" className="text-right text-muted-foreground">
                          {item.value}
                        </TableCell>
                        {activeGroup === "cities" && (
                          <TableCell>
                            {parentOptions.find((p) => p.value === item.parent_value)?.label || "-"}
                          </TableCell>
                        )}
                        <TableCell>{item.sort_order}</TableCell>
                        <TableCell>
                          <span
                            className={`px-2 py-1 rounded-full text-xs ${item.is_active ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}`}
                          >
                            {item.is_active ? "مفعل" : "معطل"}
                          </span>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Button variant="ghost" size="icon" onClick={() => openEdit(item)}>
                              <Edit className="h-4 w-4" />
                            </Button>
                            <AlertDialog>
                              <AlertDialogTrigger asChild>
                                <Button variant="ghost" size="icon" className="text-destructive">
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </AlertDialogTrigger>
                              <AlertDialogContent>
                                <AlertDialogHeader>
                                  <AlertDialogTitle>هل أنت متأكد من الحذف؟</AlertDialogTitle>
                                  <AlertDialogDescription>
                                    هذا الإجراء لا يمكن التراجع عنه.
                                  </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                  <AlertDialogCancel>إلغاء</AlertDialogCancel>
                                  <AlertDialogAction
                                    onClick={() => deleteMutation.mutate({ data: { id: item.id } })}
                                    className="bg-destructive hover:bg-destructive/90"
                                  >
                                    حذف
                                  </AlertDialogAction>
                                </AlertDialogFooter>
                              </AlertDialogContent>
                            </AlertDialog>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </div>
      </div>
    </AppShell>
  );
}
