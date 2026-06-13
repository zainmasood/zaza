import { Badge } from "@/components/ui/badge";

interface HealthBadgeProps {
  score: number;
  className?: string;
}

export function HealthBadge({ score, className = "" }: HealthBadgeProps) {
  const getColor = (s: number) => {
    if (s >= 80)
      return "border-green-200 bg-green-50 text-green-700 dark:bg-green-950 dark:text-green-300 dark:border-green-800";
    if (s >= 50)
      return "border-yellow-200 bg-yellow-50 text-yellow-700 dark:bg-yellow-950 dark:text-yellow-300 dark:border-yellow-800";
    return "border-red-200 bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-300 dark:border-red-800";
  };

  const getLabel = (s: number) => {
    if (s >= 80) return "ممتاز";
    if (s >= 50) return "متوسط";
    return "ضعيف";
  };

  return (
    <Badge variant="outline" className={`${getColor(score)} ${className}`}>
      {getLabel(score)} ({score}%)
    </Badge>
  );
}
