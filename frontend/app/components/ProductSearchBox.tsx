"use client";

import { useEffect, useId, useRef, useState } from "react";
import CloudImage from "./ui/CloudImage";
import { useRouter } from "next/navigation";
import { useProductSearch } from "../hooks/useProductSearch";

const formatPrice = (price: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(price);

interface ProductSearchBoxProps {
  /** Pre-fills the box (e.g. the current query on the results page). Pass a `key`
   *  that changes with it so the box resets when the query changes. */
  initialQuery?: string;
  /** Called after navigating (e.g. to close the mobile menu). */
  onNavigate?: () => void;
  className?: string;
}

/**
 * Navbar product search: live suggestions (debounced), Enter / search button for
 * the full results page, arrow keys + Enter to pick a suggestion, Escape to close.
 * Suggestions use onMouseDown so the input's blur can't swallow the click.
 */
export default function ProductSearchBox({ initialQuery = "", onNavigate, className = "" }: ProductSearchBoxProps) {
  const router = useRouter();
  const listId = useId();
  const containerRef = useRef<HTMLDivElement>(null);
  const [value, setValue] = useState(initialQuery);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const { results, isLoading, error, handleSearch, clearSearch } = useProductSearch();

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  const suggestions = results.slice(0, 6);
  const trimmed = value.trim();
  const showPanel = open && trimmed.length >= 2;

  const goToResults = () => {
    if (!trimmed) return;
    setOpen(false);
    router.push(`/search?query=${encodeURIComponent(trimmed)}`);
    onNavigate?.();
  };

  const goToProduct = (id: string) => {
    setOpen(false);
    clearSearch();
    setValue("");
    router.push(`/product/${id}`);
    onNavigate?.();
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown" && suggestions.length) {
      e.preventDefault();
      setOpen(true);
      setActive((i) => (i + 1) % suggestions.length);
    } else if (e.key === "ArrowUp" && suggestions.length) {
      e.preventDefault();
      setActive((i) => (i <= 0 ? suggestions.length - 1 : i - 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (showPanel && active >= 0 && suggestions[active]) goToProduct(suggestions[active]._id);
      else goToResults();
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  };

  return (
    <div ref={containerRef} className={`relative w-full ${className}`}>
      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          goToResults();
        }}
        className="relative"
      >
        <input
          type="search"
          role="combobox"
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            setActive(-1);
            setOpen(true);
            handleSearch(e.target.value);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
          placeholder="Search whey, brands, flavours..."
          aria-label="Search products"
          aria-autocomplete="list"
          aria-controls={listId}
          aria-expanded={showPanel}
          className="block w-full pl-4 pr-11 py-2.5 bg-white/10 border border-white/20 rounded-full text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-brand-600 focus:border-transparent transition-all duration-200 [&::-webkit-search-cancel-button]:hidden"
        />
        <button
          type="submit"
          aria-label="Search"
          className="absolute inset-y-0 right-0 px-3 flex items-center text-gray-300 hover:text-white"
        >
          <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
        </button>
      </form>

      {showPanel && (
        <div
          id={listId}
          role="listbox"
          className="absolute left-0 right-0 top-full mt-2 bg-white border border-gray-200 rounded-xl shadow-xl z-50 overflow-hidden"
        >
          {isLoading && suggestions.length === 0 ? (
            <div className="px-4 py-3 text-sm text-gray-500">Searching…</div>
          ) : error ? (
            <div className="px-4 py-3 text-sm text-red-600">{error}</div>
          ) : suggestions.length === 0 ? (
            <div className="px-4 py-3 text-sm text-gray-500">No products match &ldquo;{trimmed}&rdquo;</div>
          ) : (
            <ul className="max-h-96 overflow-y-auto py-1">
              {suggestions.map((p, i) => {
                const price = p.offerPrice && p.offerPrice < p.price ? p.offerPrice : p.price;
                return (
                  <li key={p._id} role="option" aria-selected={i === active}>
                    <button
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        goToProduct(p._id);
                      }}
                      onMouseEnter={() => setActive(i)}
                      className={`w-full flex items-center gap-3 px-3 py-2 text-left ${i === active ? "bg-gray-100" : "hover:bg-gray-50"}`}
                    >
                      <div className="w-10 h-10 rounded-md bg-gray-100 overflow-hidden flex-shrink-0">
                        {p.images?.[0] && (
                          <CloudImage src={p.images[0]} alt="" sizes="40px" maxWidth={160} className="w-full h-full object-contain bg-white" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-gray-900 truncate">{p.name}</p>
                        <p className="text-xs text-gray-500 truncate">
                          {[p.company, p.category?.name].filter(Boolean).join(" · ")}
                        </p>
                      </div>
                      <span className="text-sm font-semibold text-gray-900 whitespace-nowrap">{formatPrice(price)}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              goToResults();
            }}
            className="w-full px-4 py-2.5 text-sm font-medium text-brand-700 bg-gray-50 hover:bg-gray-100 border-t border-gray-200 text-left"
          >
            See all results for &ldquo;{trimmed}&rdquo;
          </button>
        </div>
      )}
    </div>
  );
}
