import type { ReactNode } from "react";

export type BadgeTone = "sale" | "success" | "warning" | "info" | "neutral" | "brand";

const TONE: Record<BadgeTone, string> = {
  sale: "bg-sale text-white",
  brand: "bg-brand-700 text-white",
  success: "bg-emerald-50 text-emerald-800 ring-1 ring-inset ring-emerald-200",
  warning: "bg-amber-50 text-amber-800 ring-1 ring-inset ring-amber-200",
  info: "bg-sky-50 text-sky-800 ring-1 ring-inset ring-sky-200",
  neutral: "bg-gray-100 text-gray-700 ring-1 ring-inset ring-gray-200",
};

/** Small status label. 12px text minimum; sm = 12px, md = 14px. */
export default function Badge({
  tone = "neutral",
  size = "sm",
  className = "",
  children,
}: {
  tone?: BadgeTone;
  size?: "sm" | "md";
  className?: string;
  children: ReactNode;
}) {
  const sizing = size === "md" ? "px-2.5 py-1 text-sm" : "px-1.5 py-0.5 text-xs";
  return (
    <span className={`inline-flex items-center gap-1 rounded-badge font-semibold leading-none ${sizing} ${TONE[tone]} ${className}`}>
      {children}
    </span>
  );
}
