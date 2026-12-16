/**
 * Single source of truth for what price a shopper sees.
 *
 * Rule (decided 2026-12-16, matches backend `orders/order-pricing.ts` and the
 * Android app): everyone pays and sees the offer price when it is lower than
 * the MRP; approved (isVerified) accounts additionally see the trainer price.
 */

export interface PriceSource {
  price: number;
  offerPrice?: number | null;
  trainerPrice?: number | null;
}

export interface Pricing {
  /** What the shopper pays (before any trainer price). */
  selling: number;
  /** MRP to show struck through; null when there is no real discount. */
  mrp: number | null;
  /** Whole-number discount vs MRP; null when there is no real discount. */
  discountPercent: number | null;
  /** Trainer price, only for approved accounts and only when lower than selling. */
  trainer: number | null;
}

const positive = (n: number | null | undefined): n is number =>
  typeof n === "number" && Number.isFinite(n) && n > 0;

export function getPricing(p: PriceSource, isVerified = false): Pricing {
  const hasOffer = positive(p.offerPrice) && p.offerPrice < p.price;
  const selling = hasOffer ? (p.offerPrice as number) : p.price;
  const percent = hasOffer ? Math.round(((p.price - selling) / p.price) * 100) : 0;
  const trainer =
    isVerified && positive(p.trainerPrice) && p.trainerPrice < selling
      ? p.trainerPrice
      : null;
  return {
    selling,
    // A discount that rounds to 0% is not shown as a discount.
    mrp: percent > 0 ? p.price : null,
    discountPercent: percent > 0 ? percent : null,
    trainer,
  };
}

/**
 * Price fields for a cart line. The cart charges `offerPrice || price`, so an
 * approved trainer's line carries the trainer price as `price` and no offer.
 */
export function cartLinePrice(
  p: PriceSource,
  isVerified = false,
): { price: number; offerPrice?: number } {
  const pricing = getPricing(p, isVerified);
  if (pricing.trainer !== null) return { price: pricing.trainer };
  return pricing.mrp !== null ? { price: p.price, offerPrice: pricing.selling } : { price: p.price };
}

const inr = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

export function formatINR(amount: number): string {
  return inr.format(amount);
}
