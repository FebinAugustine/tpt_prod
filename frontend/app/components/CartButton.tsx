"use client";

import { useState } from "react";
import { useCartStore, CartItem } from "../store/cartStore";
import { buttonClasses, type ButtonSize } from "./ui/Button";
import LoginToBuy, { useLoggedOut } from "./LoginToBuy";

interface CartButtonProps {
  product: Omit<CartItem, 'quantity'>;
  quantity?: number;
  size?: ButtonSize;
  fullWidth?: boolean;
  /** Show the text label next to the icon (default true). */
  showLabel?: boolean;
  className?: string;
}

export default function CartButton({
  product,
  quantity = 1,
  size = "md",
  fullWidth = false,
  showLabel = true,
  className = "",
}: CartButtonProps) {
  const { addToCart, items } = useCartStore();
  const [isAdding, setIsAdding] = useState(false);

  const loggedOut = useLoggedOut();

  const existingItem = items.find(item => item._id === product._id);
  const isInCart = !!existingItem;

  if (loggedOut) {
    return <LoginToBuy size={size} fullWidth={fullWidth} className={className} />;
  }

  const handleAddToCart = () => {
    setIsAdding(true);
    addToCart(product, quantity);
    setTimeout(() => {
      setIsAdding(false);
    }, 600);
  };

  const label = !product.inStock
    ? "Out of stock"
    : isAdding
      ? "Adding…"
      : isInCart
        ? `In cart (${existingItem.quantity})`
        : "Add to cart";

  return (
    <button
      type="button"
      onClick={handleAddToCart}
      disabled={!product.inStock || isAdding}
      aria-label={`${label}: ${product.name}`}
      className={buttonClasses({
        variant: isInCart ? "secondary" : "primary",
        size,
        fullWidth,
        className,
      })}
    >
      {isAdding ? (
        <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24" aria-hidden="true">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
        </svg>
      ) : isInCart ? (
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
        </svg>
      ) : (
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
        </svg>
      )}
      {showLabel && <span>{label}</span>}
    </button>
  );
}
