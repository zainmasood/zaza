import { Loader2 } from "lucide-react";

import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

type PageLoadingProps = {
  message?: string;
  variant?: "spinner" | "skeleton";
  className?: string;
};

export function PageLoading({
  message = "جاري التحميل...",
  variant = "spinner",
  className,
}: PageLoadingProps) {
  if (variant === "skeleton") {
    return (
      <div className={cn("space-y-4", className)} aria-busy="true" aria-label={message}>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-24 rounded-xl" />
          ))}
        </div>
        <Skeleton className="h-64 rounded-xl" />
        <Skeleton className="h-48 rounded-xl" />
      </div>
    );
  }

  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center gap-3 rounded-xl border bg-card/60 p-12 text-sm text-muted-foreground backdrop-blur-sm",
        className,
      )}
      aria-busy="true"
      aria-live="polite"
    >
      <Loader2 className="h-6 w-6 animate-spin text-primary" />
      <p>{message}</p>
    </div>
  );
}
