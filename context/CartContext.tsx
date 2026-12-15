"use client";

import React, { createContext, useContext, useState, useEffect, useMemo, useCallback } from "react";
import { PRODUCTS } from "@/data/products";

export interface CartItem {
  id: string;
  name: string;
  price: number;
  image: string;
  category: string;
  quantity: number;
  // Smart tags
  role: "pest" | "fungal" | "growth" | "weed" | "unknown";
  strength: "high" | "medium" | "low";
  coverage: string[];
}

interface CartContextType {
  cart: CartItem[];
  addToCart: (productId: string) => void;
  removeFromCart: (productId: string) => void;
  updateQuantity: (productId: string, newQuantity: number) => void;
  clearCart: () => void;
  totalItems: number;
  totalPrice: number;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

// Helper to derive smart tags from our mock product category
const deriveTagsFromCategory = (category: string) => {
  switch (category) {
    case "Insecticides":
      return { role: "pest" as const, strength: "high" as const, coverage: ["aphids", "whiteflies", "mites"] };
    case "Fungicides":
      return { role: "fungal" as const, strength: "high" as const, coverage: ["mildew", "rust", "root rot"] };
    case "Fertilizers":
    case "Organic Crop Care":
      return { role: "growth" as const, strength: "medium" as const, coverage: ["root health", "canopy"] };
    case "Herbicides":
      return { role: "weed" as const, strength: "high" as const, coverage: ["broadleaf weeds"] };
    default:
      return { role: "unknown" as const, strength: "medium" as const, coverage: [] };
  }
};

import { useToast } from "@/context/ToastContext";

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    try {
      const savedCart = window.localStorage.getItem("kisan-guide-cart");
      if (savedCart) {
        const parsed = JSON.parse(savedCart) as CartItem[];
        if (Array.isArray(parsed)) {
          setCart(parsed.flatMap((item) => {
            if (!item || typeof item.id !== "string" || !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 100) {
              return [];
            }
            const product = PRODUCTS.find((candidate) => candidate.id === item.id);
            return product
              ? [{ ...product, quantity: item.quantity, ...deriveTagsFromCategory(product.category) }]
              : [];
          }));
        }
      }
    } catch (error) {
      console.error("Could not restore the saved cart:", error);
      try {
        window.localStorage.removeItem("kisan-guide-cart");
      } catch (storageError) {
        console.error("Could not remove the invalid saved cart:", storageError);
      }
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (hydrated) {
      try {
        window.localStorage.setItem("kisan-guide-cart", JSON.stringify(cart));
      } catch (error) {
        console.error("Could not save the cart locally:", error);
      }
    }
  }, [cart, hydrated]);

  const addToCart = useCallback((productId: string) => {
    const product = PRODUCTS.find((p) => p.id === productId);
    if (!product) return;

    const existing = cart.find((item) => item.id === productId);

    if (existing) {
      if (existing.quantity >= 100) return;
      toast(`${product.name} quantity increased`, "info");
      setCart((prevCart) =>
        prevCart.map((item) =>
          item.id === productId ? { ...item, quantity: item.quantity + 1 } : item
        )
      );
    } else {
      const tags = deriveTagsFromCategory(product.category);
      toast(`${product.name} added to your Protection Plan`, "success");
      setCart((prevCart) => [
        ...prevCart,
        {
          id: product.id,
          name: product.name,
          price: product.price,
          image: product.image,
          category: product.category,
          quantity: 1,
          ...tags
        },
      ]);
    }
  }, [cart, toast]);

  const removeFromCart = useCallback((productId: string) => {
    const product = PRODUCTS.find(p => p.id === productId);
    setCart((prevCart) => prevCart.filter((item) => item.id !== productId));
    if (product) toast(`${product.name} removed from Plan`, "info");
  }, [toast]);

  const updateQuantity = useCallback((productId: string, quantity: number) => {
    if (quantity < 1 || quantity > 100) return;
    setCart((prevCart) =>
      prevCart.map((item) =>
        item.id === productId ? { ...item, quantity } : item
      )
    );
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
    toast("Protection Plan cleared", "info");
  }, [toast]);

  const totalItems = useMemo(() => cart.reduce((total, item) => total + item.quantity, 0), [cart]);
  const totalPrice = useMemo(() => cart.reduce((total, item) => total + item.price * item.quantity, 0), [cart]);

  const value = {
    cart,
    addToCart,
    removeFromCart,
    updateQuantity,
    clearCart,
    totalItems,
    totalPrice
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
};

export const useCart = () => {
  const context = useContext(CartContext);
  if (context === undefined) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return context;
};
