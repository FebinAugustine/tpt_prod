"use client";

import Navbar from "./Navbar";
import Footer from "./Footer";
import BannerSlider from "./BannerSlider";
import CategoriesSection from "./CategoriesSection";
import PopularProductsSection from "./PopularProductsSection";
import OfferCardsSection from "./OfferCardsSection";
import TrendingProductsSection from "./TrendingProductsSection";

// empty:hidden collapses a section whose content renders nothing (e.g. no offers).
const SECTION = "container mx-auto px-4 md:px-6 xl:px-12 2xl:px-16 py-6 empty:hidden";

/** The storefront: shown at "/" to everyone and at "/user-dashboard" to approved accounts. */
export default function StoreHome({ isVerified }: { isVerified: boolean }) {
  return (
    <div className="min-h-screen bg-gray-100 flex flex-col">
      <Navbar />
      <main className="flex-1">
        <h1 className="sr-only">The Power Trainer — protein and fitness supplements online</h1>
        <section className={SECTION} aria-label="Offers">
          <BannerSlider />
        </section>
        <section className={SECTION} aria-label="Shop by category">
          <CategoriesSection />
        </section>
        <section className={SECTION} aria-label="Popular products">
          <PopularProductsSection isVerified={isVerified} />
        </section>
        <section className={SECTION} aria-label="Deals">
          <OfferCardsSection />
        </section>
        <section className={SECTION} aria-label="Trending products">
          <TrendingProductsSection isVerified={isVerified} />
        </section>
      </main>
      <Footer />
    </div>
  );
}
