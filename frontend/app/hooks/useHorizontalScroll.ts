"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Shared behaviour for horizontally scrolling product/category rows.
 *
 * Tracks whether the row can scroll left/right and keeps that state correct
 * on first render, after data loads, after images change card widths, and on
 * window resize (previously the state only updated after a scroll event, so
 * the right arrow started disabled and desktop users could not scroll at all).
 *
 * @param contentKey change it whenever the row's items change (e.g. items.length)
 */
export function useHorizontalScroll<T extends HTMLElement = HTMLDivElement>(contentKey: unknown) {
  const ref = useRef<T>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const update = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const maxScroll = el.scrollWidth - el.clientWidth;
    setCanScrollLeft(el.scrollLeft > 4);
    setCanScrollRight(el.scrollLeft < maxScroll - 4);
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    update();
    el.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);

    const observer = typeof ResizeObserver !== "undefined" ? new ResizeObserver(update) : null;
    if (observer) {
      observer.observe(el);
      Array.from(el.children).forEach((child) => observer.observe(child));
    }

    return () => {
      el.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
      observer?.disconnect();
    };
  }, [update, contentKey]);

  const scrollByPage = useCallback((direction: "left" | "right") => {
    const el = ref.current;
    if (!el) return;
    const amount = Math.max(el.clientWidth * 0.8, 200);
    el.scrollBy({ left: direction === "left" ? -amount : amount, behavior: "smooth" });
  }, []);

  return { ref, canScrollLeft, canScrollRight, scrollByPage };
}
