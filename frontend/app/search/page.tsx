"use client";

export const dynamic = "force-dynamic";

import { Suspense, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import ProductSearchBox from "../components/ProductSearchBox";
import { useAuthStore } from "../store/authStore";
import { useCartStore } from "../store/cartStore";
import { productApi } from "../services/productApi";
import { Product } from "../services/types";

const formatPrice = (price: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(price);

const categoryName = (category: Product["category"]) =>
  typeof category === "object" && category ? category.name : undefined;

function ResultCard({ product, isVerified }: { product: Product; isVerified: boolean }) {
  const router = useRouter();
  const addToCart = useCartStore((s) => s.addToCart);

  const hasOffer = !!product.offerPrice && product.offerPrice > 0 && product.offerPrice < product.price;
  const sellingPrice = hasOffer ? (product.offerPrice as number) : product.price;
  const showTrainer = isVerified && !!product.trainerPrice && product.trainerPrice > 0;
  const cartPrice = showTrainer ? (product.trainerPrice as number) : sellingPrice;
  const discount = hasOffer ? Math.round(((product.price - sellingPrice) / product.price) * 100) : 0;
  const outOfStock = product.inStock === false;

  return (
    <article className="bg-white border border-gray-200 rounded-xl overflow-hidden hover:shadow-md transition-shadow flex flex-col">
      <button
        type="button"
        onClick={() => router.push(`/product/${product._id}`)}
        className="relative aspect-square bg-gray-100 overflow-hidden"
        aria-label={`View ${product.name}`}
      >
        {product.images?.[0] ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={product.images[0]} alt={product.name} className="w-full h-full object-cover" loading="lazy" />
        ) : (
          <span className="absolute inset-0 flex items-center justify-center text-gray-400 text-sm">No image</span>
        )}
        {discount > 0 && (
          <span className="absolute top-2 left-2 bg-red-500 text-white text-xs font-bold px-2 py-1 rounded-md">
            {discount}% OFF
          </span>
        )}
        {outOfStock && (
          <span className="absolute inset-x-0 bottom-0 bg-gray-900/75 text-white text-xs font-semibold py-1.5 text-center">
            Out of stock
          </span>
        )}
      </button>

      <div className="p-4 flex flex-col flex-1">
        <p className="text-xs text-gray-500 truncate">
          {[product.company, categoryName(product.category)].filter(Boolean).join(" · ")}
        </p>
        <h2 className="mt-1 text-sm font-semibold text-gray-900 line-clamp-2 min-h-10">{product.name}</h2>

        <div className="mt-2 flex items-baseline gap-2">
          <span className="text-lg font-bold text-gray-900">{formatPrice(sellingPrice)}</span>
          {hasOffer && <span className="text-sm text-gray-400 line-through">{formatPrice(product.price)}</span>}
        </div>
        {showTrainer && (
          <p className="text-xs font-semibold text-emerald-600">Trainer price: {formatPrice(product.trainerPrice as number)}</p>
        )}

        <div className="mt-auto pt-4 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => router.push(`/product/${product._id}`)}
            className="px-3 py-2 rounded-lg text-sm font-medium text-gray-800 border border-gray-300 hover:bg-gray-50"
          >
            View
          </button>
          <button
            type="button"
            disabled={outOfStock}
            onClick={() => {
              addToCart(
                {
                  _id: product._id,
                  name: product.name,
                  price: cartPrice,
                  images: product.images,
                  inStock: product.inStock,
                  weight: product.weight,
                  flavour: product.flavour,
                },
                1,
              );
              toast.success(`${product.name} added to cart`);
            }}
            className="px-3 py-2 rounded-lg text-sm font-semibold text-white bg-brand-700 hover:bg-brand-800 disabled:bg-gray-200 disabled:text-gray-400 disabled:cursor-not-allowed"
          >
            Add to cart
          </button>
        </div>
      </div>
    </article>
  );
}

function SearchResults({ query }: { query: string }) {
  const user = useAuthStore((s) => s.user);
  const { data: products = [], isLoading, error } = useQuery({
    queryKey: ["searchProducts", query],
    queryFn: async () => {
      const response = await productApi.searchProducts(query, 48);
      if (response.success && response.data) return response.data;
      throw new Error(response.error || "Failed to search products");
    },
    enabled: query.length > 0,
    staleTime: 60_000,
  });

  if (!query) {
    return <p className="text-gray-500 py-12 text-center">Type a product, brand or flavour to search.</p>;
  }

  return (
    <>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Results for &ldquo;{query}&rdquo;</h1>
        {!isLoading && !error && (
          <p className="text-gray-500 mt-1">
            {products.length} {products.length === 1 ? "product" : "products"} found
          </p>
        )}
      </div>

      {isLoading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
          {Array.from({ length: 10 }).map((_, i) => (
            <div key={i} className="bg-white border border-gray-200 rounded-xl overflow-hidden animate-pulse">
              <div className="aspect-square bg-gray-200" />
              <div className="p-4 space-y-2">
                <div className="h-3 bg-gray-200 rounded w-1/2" />
                <div className="h-4 bg-gray-200 rounded" />
                <div className="h-5 bg-gray-200 rounded w-1/3" />
              </div>
            </div>
          ))}
        </div>
      ) : error ? (
        <div className="bg-red-50 border border-red-200 rounded-xl p-6 text-center text-red-600">
          {error instanceof Error ? error.message : "Something went wrong while searching."}
        </div>
      ) : products.length === 0 ? (
        <div className="bg-white border border-gray-200 rounded-xl p-10 text-center">
          <p className="text-gray-900 font-medium">No products match &ldquo;{query}&rdquo;</p>
          <p className="text-gray-500 text-sm mt-1">Try a brand (e.g. &ldquo;Optimum&rdquo;), a type (&ldquo;whey&rdquo;, &ldquo;isolate&rdquo;) or a flavour.</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
          {products.map((p) => (
            <ResultCard key={p._id} product={p} isVerified={!!user?.isVerified} />
          ))}
        </div>
      )}
    </>
  );
}

function SearchPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { isAuthenticated, isHydrated } = useAuthStore();
  const query = (searchParams?.get("query") || "").trim();

  // Redirect only once the persisted auth state has loaded.
  useEffect(() => {
    if (isHydrated && !isAuthenticated) {
      router.replace(`/login`);
    }
  }, [isHydrated, isAuthenticated, router]);

  if (!isHydrated || !isAuthenticated) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-brand-600" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100 flex flex-col">
      <Navbar />
      <main className="flex-1 container mx-auto px-4 xl:px-12 2xl:px-16 py-8">
        <div className="md:hidden mb-6 bg-gray-900 rounded-2xl p-3">
          <ProductSearchBox key={query} initialQuery={query} />
        </div>
        <SearchResults query={query} />
      </main>
      <Footer />
    </div>
  );
}

export default function SearchPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-gray-100 flex items-center justify-center">
          <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-brand-600" />
        </div>
      }
    >
      <SearchPageContent />
    </Suspense>
  );
}
