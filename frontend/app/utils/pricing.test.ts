import { describe, it, expect } from "vitest";
import { getPricing, formatINR, cartLinePrice } from "./pricing";

describe("getPricing", () => {
  it("shows the offer price, struck MRP and discount to everyone", () => {
    expect(getPricing({ price: 8000, offerPrice: 4000, trainerPrice: 3500 })).toEqual({
      selling: 4000,
      mrp: 8000,
      discountPercent: 50,
      trainer: null,
    });
  });

  it("adds the trainer price only for approved accounts", () => {
    expect(getPricing({ price: 8000, offerPrice: 4000, trainerPrice: 3500 }, true).trainer).toBe(3500);
  });

  it("hides a trainer price that is not below the selling price", () => {
    expect(getPricing({ price: 8000, offerPrice: 4000, trainerPrice: 4000 }, true).trainer).toBeNull();
  });

  it("has no discount when there is no offer, or the offer is not lower", () => {
    for (const offerPrice of [undefined, null, 0, 8000, 9000]) {
      const p = getPricing({ price: 8000, offerPrice });
      expect(p).toMatchObject({ selling: 8000, mrp: null, discountPercent: null });
    }
  });

  it("never shows a 0% badge", () => {
    expect(getPricing({ price: 10000, offerPrice: 9990 }).discountPercent).toBeNull();
  });

  it("rounds the discount", () => {
    expect(getPricing({ price: 3000, offerPrice: 1999 }).discountPercent).toBe(33);
  });
});

describe("cartLinePrice", () => {
  const p = { price: 8000, offerPrice: 4000, trainerPrice: 3500 };
  it("charges the offer price to everyone else", () => {
    expect(cartLinePrice(p)).toEqual({ price: 8000, offerPrice: 4000 });
  });
  it("charges approved trainers the trainer price", () => {
    expect(cartLinePrice(p, true)).toEqual({ price: 3500 });
  });
  it("drops an offer that is not a discount", () => {
    expect(cartLinePrice({ price: 8000, offerPrice: 9000 })).toEqual({ price: 8000 });
  });
});

describe("formatINR", () => {
  it("uses Indian grouping and no decimals", () => {
    expect(formatINR(125000)).toBe("₹1,25,000");
  });
});
