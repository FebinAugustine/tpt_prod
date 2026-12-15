import { BadRequestException } from '@nestjs/common';
import { OrderItemDto } from './dto/create-order.dto';

/** The product fields pricing needs, as stored in MongoDB. */
export interface PricedProduct {
  _id: { toString(): string } | string;
  name: string;
  price: number;
  offerPrice?: number | null;
  trainerPrice?: number | null;
  inStock?: boolean;
  isActive?: boolean;
  images?: string[];
}

export interface PricedOrderItem {
  product: string;
  name: string;
  quantity: number;
  price: number;
  offerPrice?: number;
  images: string[];
}

export interface PricedOrder {
  items: PricedOrderItem[];
  subtotal: number;
  shippingCost: number;
  total: number;
}

const EPSILON = 0.01;
const round2 = (n: number) => Math.round(n * 100) / 100;
const same = (a: number, b: number) => Math.abs(a - b) < EPSILON;
const positive = (n?: number | null): n is number =>
  typeof n === 'number' && Number.isFinite(n) && n > 0;

/** Unit price the clients charge: offer price when set, else price (web: `offerPrice || price`). */
const effectiveClientPrice = (item: OrderItemDto) =>
  positive(item.offerPrice) ? item.offerPrice : item.price;

/**
 * Server-side order pricing. Clients may NOT decide what an order costs:
 * every unit price they send must be one the product really has for this
 * user, and subtotal/total are recomputed from the catalogue.
 *
 * Allowed unit prices per product: `price`, `offerPrice` (if set) and,
 * for verified trainers only, `trainerPrice` (if set). The web cart stores a
 * verified trainer's line as {price: trainerPrice, offerPrice} and charges
 * `offerPrice || price`, so any combination drawn from that set is accepted
 * as long as nothing cheaper than the product allows gets through.
 *
 * The client's subtotal/total must match the recomputed values: the customer
 * pays by UPI the amount their screen showed, so a silent server-side change
 * would leave the recorded total and the money paid out of step.
 */
export function priceOrder(
  items: OrderItemDto[],
  products: Map<string, PricedProduct>,
  opts: { trainerPricing: boolean },
  clientTotals: { subtotal: number; total: number; shippingCost?: number },
): PricedOrder {
  if (!items?.length) {
    throw new BadRequestException('Your cart is empty');
  }

  const priced = items.map((item) => {
    const product = products.get(item.product);
    if (!product || product.isActive === false) {
      throw new BadRequestException(
        `"${item.name}" is no longer available. Please remove it from your cart.`,
      );
    }
    if (product.inStock === false) {
      throw new BadRequestException(
        `"${product.name}" is out of stock. Please remove it from your cart.`,
      );
    }

    const allowed = [product.price];
    if (positive(product.offerPrice)) allowed.push(product.offerPrice);
    if (opts.trainerPricing && positive(product.trainerPrice)) {
      allowed.push(product.trainerPrice);
    }
    const isAllowed = (n: number) => allowed.some((a) => same(a, n));

    const unit = effectiveClientPrice(item);
    const offerOk = !positive(item.offerPrice) || isAllowed(item.offerPrice);
    if (!isAllowed(item.price) || !offerOk || !isAllowed(unit)) {
      throw new BadRequestException(
        `The price of "${product.name}" has changed. Please review your cart and try again.`,
      );
    }

    return {
      line: {
        product: item.product,
        name: product.name,
        quantity: item.quantity,
        price: item.price,
        ...(positive(item.offerPrice) ? { offerPrice: item.offerPrice } : {}),
        images: product.images ?? [],
      } as PricedOrderItem,
      lineTotal: unit * item.quantity,
    };
  });

  const subtotal = round2(priced.reduce((sum, p) => sum + p.lineTotal, 0));
  // No paid-shipping rule exists (store advertises free delivery).
  const shippingCost = 0;
  const total = subtotal + shippingCost;

  if (
    !same(clientTotals.subtotal, subtotal) ||
    !same(clientTotals.total, total) ||
    !same(clientTotals.shippingCost ?? 0, shippingCost)
  ) {
    throw new BadRequestException(
      'Order total does not match current prices. Please review your cart and try again.',
    );
  }

  return { items: priced.map((p) => p.line), subtotal, shippingCost, total };
}
