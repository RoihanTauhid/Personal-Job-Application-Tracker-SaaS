import {
  getStatusLabel,
  STATUS_BADGE_CLASSES,
  type ApplicationStatus,
} from "@/lib/constants/enums";
import { cn } from "@/lib/utils/cn";

export function StatusBadge({
  status,
  className,
}: {
  status: string;
  className?: string;
}) {
  const colorClass =
    STATUS_BADGE_CLASSES[status as ApplicationStatus] ??
    "bg-neutral-soft text-on-neutral-soft";

  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-3 py-0.5 text-xs font-medium",
        colorClass,
        className
      )}
    >
      {getStatusLabel(status)}
    </span>
  );
}
