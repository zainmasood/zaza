import { Sun } from "lucide-react";
import { cn } from "@/lib/utils";

type BrandLogoProps = {
  className?: string;
  showText?: boolean;
  size?: "sm" | "md" | "lg";
};

const sizeMap = {
  sm: { icon: "h-5 w-5", text: "text-sm", gap: "gap-2" },
  md: { icon: "h-6 w-6", text: "text-base", gap: "gap-2.5" },
  lg: { icon: "h-8 w-8", text: "text-xl", gap: "gap-3" },
};

export function BrandLogo({ className, showText = true, size = "md" }: BrandLogoProps) {
  const s = sizeMap[size];

  return (
    <div className={cn("flex items-center", s.gap, className)}>
      <div className="relative flex shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-secondary to-primary p-1.5 shadow-sm">
        <Sun className={cn(s.icon, "text-primary-foreground")} aria-hidden />
      </div>
      {showText && (
        <div className="min-w-0 text-right leading-tight">
          <p className={cn("font-bold tracking-tight text-foreground", s.text)}>Energie Connect</p>
          <p className="hidden text-[10px] text-muted-foreground sm:block">
            إدارة الصيانة الميدانية
          </p>
        </div>
      )}
    </div>
  );
}
