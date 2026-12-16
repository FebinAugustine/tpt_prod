import type { ReactNode } from "react";

interface SectionHeaderProps {
  title: string;
  subtitle?: string;
  /** Heading level; sections on a page are h2. */
  as?: "h2" | "h3";
  /** Right-hand slot, e.g. scroll arrows or a "See all" link. */
  action?: ReactNode;
  className?: string;
}

/** Title + optional subtitle used above every storefront section. */
export default function SectionHeader({
  title,
  subtitle,
  as: Tag = "h2",
  action,
  className = "",
}: SectionHeaderProps) {
  const heading = (
    <div>
      <Tag className="text-h3 font-bold text-gray-900">{title}</Tag>
      {subtitle && <p className="mt-1 text-sm text-gray-600">{subtitle}</p>}
    </div>
  );
  if (!action) return <div className={className}>{heading}</div>;
  return (
    <div className={`flex items-end justify-between gap-4 ${className}`}>
      {heading}
      {action}
    </div>
  );
}
