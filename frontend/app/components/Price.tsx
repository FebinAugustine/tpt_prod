import { formatINR, getPricing, type PriceSource } from "../utils/pricing";

type Size = "sm" | "md" | "lg";

const SELLING: Record<Size, string> = {
  sm: "text-sm md:text-base",
  md: "text-lg md:text-xl",
  lg: "text-2xl md:text-3xl",
};
const SECONDARY: Record<Size, string> = {
  sm: "text-xs md:text-sm",
  md: "text-sm",
  lg: "text-base md:text-lg",
};

interface PriceProps {
  product: PriceSource;
  isVerified?: boolean;
  size?: Size;
  /** Show "(50% off)" next to the price. Turn off where a DiscountBadge is shown. */
  showPercent?: boolean;
  className?: string;
}

/** Offer price, struck MRP and (for approved accounts) the trainer price. */
export default function Price({
  product,
  isVerified = false,
  size = "sm",
  showPercent = true,
  className = "",
}: PriceProps) {
  const p = getPricing(product, isVerified);
  return (
    <div className={className}>
      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
        <span className={`font-bold text-gray-900 tabular-nums ${SELLING[size]}`}>
          {formatINR(p.selling)}
        </span>
        {p.mrp !== null && (
          <span className={`text-gray-500 line-through tabular-nums ${SECONDARY[size]}`}>
            <span className="sr-only">MRP </span>
            {formatINR(p.mrp)}
          </span>
        )}
        {showPercent && p.discountPercent !== null && (
          <span className={`font-semibold text-emerald-700 ${SECONDARY[size]}`}>
            {p.discountPercent}% off
          </span>
        )}
      </div>
      {p.trainer !== null && (
        <p className={`mt-0.5 font-semibold text-emerald-700 ${SECONDARY[size]}`}>
          Trainer price: <span className="tabular-nums">{formatINR(p.trainer)}</span>
        </p>
      )}
    </div>
  );
}

/** "50% OFF" image badge; renders nothing without a real discount. */
export function DiscountBadge({
  product,
  size = "sm",
  className = "",
}: {
  product: PriceSource;
  size?: "sm" | "md";
  /** Positioning only (e.g. "absolute top-2 left-2"). */
  className?: string;
}) {
  const { discountPercent } = getPricing(product);
  if (discountPercent === null) return null;
  const sizing = size === "md" ? "px-3 py-1 text-sm" : "px-1.5 py-0.5 text-xs";
  return (
    <span
      className={`z-10 inline-block rounded-md bg-red-600 font-bold text-white ${sizing} ${className}`}
    >
      {discountPercent}% OFF
    </span>
  );
}
