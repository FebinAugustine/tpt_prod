import { BadRequestException } from '@nestjs/common';
import { OrderItemDto } from './dto/create-order.dto';
import { PricedProduct, priceOrder } from './order-pricing';

const whey: PricedProduct = {
  _id: 'p-whey',
  name: 'Balkan Whey',
  price: 9000,
  offerPrice: 4000,
  trainerPrice: 3500,
  inStock: true,
  isActive: true,
  images: ['https://res.cloudinary.com/x/whey.jpg'],
};
const creatine: PricedProduct = {
  _id: 'p-crea',
  name: 'Creatine',
  price: 1200,
  offerPrice: null,
  trainerPrice: null,
  inStock: true,
  isActive: true,
  images: [],
};
const catalogue = new Map([
  ['p-whey', whey],
  ['p-crea', creatine],
]);

const item = (over: Partial<OrderItemDto>): OrderItemDto =>
  ({ product: 'p-whey', name: 'anything', quantity: 1, price: 4000, offerPrice: 4000, ...over }) as OrderItemDto;

const customer = { trainerPricing: false };
const trainer = { trainerPricing: true };

describe('priceOrder', () => {
  it('accepts the mobile/web customer shape and recomputes totals', () => {
    const result = priceOrder(
      [item({ price: 9000, offerPrice: 4000, quantity: 2 }), item({ product: 'p-crea', price: 1200, offerPrice: undefined })],
      catalogue,
      customer,
      { subtotal: 9200, total: 9200, shippingCost: 0 },
    );
    expect(result.subtotal).toBe(9200);
    expect(result.total).toBe(9200);
    expect(result.shippingCost).toBe(0);
    // name and images come from the catalogue, not the client
    expect(result.items[0].name).toBe('Balkan Whey');
    expect(result.items[0].images).toEqual(whey.images);
  });

  it('rejects a tampered unit price (the Rs.1 order)', () => {
    expect(() =>
      priceOrder([item({ price: 1, offerPrice: 1 })], catalogue, customer, { subtotal: 1, total: 1 }),
    ).toThrow(BadRequestException);
  });

  it('rejects a price below the offer price via offerPrice only', () => {
    expect(() =>
      priceOrder([item({ price: 9000, offerPrice: 10 })], catalogue, customer, { subtotal: 10, total: 10 }),
    ).toThrow(/price of "Balkan Whey" has changed/);
  });

  it('trainer price only for verified trainers', () => {
    const trainerLine = item({ price: 3500, offerPrice: undefined });
    expect(() =>
      priceOrder([trainerLine], catalogue, customer, { subtotal: 3500, total: 3500 }),
    ).toThrow(BadRequestException);

    const ok = priceOrder([trainerLine], catalogue, trainer, { subtotal: 3500, total: 3500 });
    expect(ok.total).toBe(3500);
  });

  it('accepts the web trainer cart shape {price: trainerPrice, offerPrice} charged at offerPrice', () => {
    const ok = priceOrder([item({ price: 3500, offerPrice: 4000 })], catalogue, trainer, {
      subtotal: 4000,
      total: 4000,
    });
    expect(ok.total).toBe(4000);
  });

  it('rejects client totals that do not match the recomputed ones', () => {
    expect(() =>
      priceOrder([item({ quantity: 3 })], catalogue, customer, { subtotal: 4000, total: 4000 }),
    ).toThrow(/Order total does not match/);
    expect(() =>
      priceOrder([item({})], catalogue, customer, { subtotal: 4000, total: 1 }),
    ).toThrow(/Order total does not match/);
  });

  it('rejects a client-added shipping discount or charge', () => {
    expect(() =>
      priceOrder([item({})], catalogue, customer, { subtotal: 4000, total: 4100, shippingCost: 100 }),
    ).toThrow(BadRequestException);
  });

  it('rejects unknown, inactive and out-of-stock products', () => {
    const hidden = new Map(catalogue).set('p-hidden', { ...creatine, _id: 'p-hidden', isActive: false });
    const oos = new Map(catalogue).set('p-oos', { ...creatine, _id: 'p-oos', inStock: false });

    expect(() =>
      priceOrder([item({ product: 'nope' })], catalogue, customer, { subtotal: 4000, total: 4000 }),
    ).toThrow(/no longer available/);
    expect(() =>
      priceOrder([item({ product: 'p-hidden', price: 1200, offerPrice: undefined })], hidden, customer, {
        subtotal: 1200,
        total: 1200,
      }),
    ).toThrow(/no longer available/);
    expect(() =>
      priceOrder([item({ product: 'p-oos', price: 1200, offerPrice: undefined })], oos, customer, {
        subtotal: 1200,
        total: 1200,
      }),
    ).toThrow(/out of stock/);
  });

  it('rejects an empty cart', () => {
    expect(() => priceOrder([], catalogue, customer, { subtotal: 0, total: 0 })).toThrow(/cart is empty/);
  });

  it('tolerates floating-point noise in client totals', () => {
    const ok = priceOrder([item({ product: 'p-crea', price: 1200, offerPrice: undefined, quantity: 3 })], catalogue, customer, {
      subtotal: 3600.004,
      total: 3599.996,
    });
    expect(ok.total).toBe(3600);
  });
});
