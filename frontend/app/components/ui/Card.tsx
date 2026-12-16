import type { HTMLAttributes } from "react";

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  /** Lift on hover (clickable cards). */
  interactive?: boolean;
  /** Inner padding: none (media cards), md 16/24px, lg 24/32px. */
  padding?: "none" | "md" | "lg";
}

const PADDING = { none: "", md: "p-4 md:p-6", lg: "p-6 md:p-8" } as const;

/** White surface with the standard radius (12px), border and shadow. */
export default function Card({ interactive = false, padding = "md", className = "", ...rest }: CardProps) {
  return (
    <div
      className={[
        "rounded-card border border-gray-200 bg-white shadow-card",
        interactive ? "transition-shadow duration-200 hover:shadow-card-hover" : "",
        PADDING[padding],
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      {...rest}
    />
  );
}
