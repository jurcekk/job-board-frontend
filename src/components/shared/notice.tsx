import { CircleAlert, CircleCheck, Info, TriangleAlert, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

const TONES: Record<"info" | "success" | "warning" | "danger", { icon: LucideIcon; className: string }> = {
  info: { icon: Info, className: "border-info/30 bg-info-soft" },
  success: { icon: CircleCheck, className: "border-success/30 bg-success-soft" },
  warning: { icon: TriangleAlert, className: "border-warning/30 bg-marigold-soft" },
  danger: { icon: CircleAlert, className: "border-danger/30 bg-danger-soft" },
};

const ICON_COLORS = { info: "text-info", success: "text-success", warning: "text-warning", danger: "text-danger" };

interface NoticeProps {
  tone?: keyof typeof TONES;
  title?: ReactNode;
  children?: ReactNode;
  /** "alert" for problems that just appeared, so screen readers read them out. */
  role?: "alert" | "status";
  className?: string;
}

/** A message in a colored box. The icon and the words carry the meaning, the color only helps. */
export function Notice({ tone = "info", title, children, role, className }: NoticeProps) {
  const { icon: Icon, className: toneClass } = TONES[tone];
  return (
    <div role={role} className={cn("flex gap-3 rounded-2xl border p-4 text-foreground", toneClass, className)}>
      <Icon className={cn("mt-0.5 size-6 shrink-0", ICON_COLORS[tone])} aria-hidden="true" />
      <div className="grid min-w-0 gap-1">
        {title && <p className="font-bold">{title}</p>}
        {children && <div className="grid gap-3">{children}</div>}
      </div>
    </div>
  );
}
