"use client";

import { useState, useMemo } from "react";
import { toast } from "sonner";
import { extractInclusiveTax } from "@/lib/format";
import type { CartItem, Product } from "@/types";

export function useCart(taxRate: number) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [orderDiscount, setOrderDiscount] = useState<number>(0);

  const addItem = (product: Product) => {
    setItems((prev) => {
      const existing = prev.find((i) => i.product.id === product.id);
      if (existing) {
        if (!product.is_service && existing.qty + 1 > product.stock_qty) {
          toast.error(`Only ${product.stock_qty} ${product.unit} in stock.`);
          return prev;
        }
        return prev.map((i) =>
          i.product.id === product.id ? { ...i, qty: i.qty + 1 } : i
        );
      }

      if (!product.is_service && product.stock_qty <= 0) {
        toast.error(`${product.name} is out of stock.`);
        return prev;
      }

      return [...prev, { product, qty: 1, discount: 0 }];
    });
  };

  const updateQty = (productId: string, qty: number) => {
    if (qty <= 0) {
      removeItem(productId);
      return;
    }
    setItems((prev) =>
      prev.map((item) => {
        if (item.product.id !== productId) return item;
        if (!item.product.is_service && qty > item.product.stock_qty) {
          toast.error(`Only ${item.product.stock_qty} ${item.product.unit} available.`);
          return item;
        }
        return { ...item, qty };
      })
    );
  };

  const updateItemDiscount = (productId: string, discount: number) => {
    setItems((prev) =>
      prev.map((item) =>
        item.product.id === productId
          ? { ...item, discount: Math.max(0, discount) }
          : item
      )
    );
  };

  const removeItem = (productId: string) => {
    setItems((prev) => prev.filter((i) => i.product.id !== productId));
  };

  const clearCart = () => {
    setItems([]);
    setOrderDiscount(0);
  };

  const totals = useMemo(() => {
    const subtotal = items.reduce((sum, item) => {
      const lineTotal = Math.max(item.product.selling_price * item.qty - item.discount, 0);
      return sum + lineTotal;
    }, 0);

    const safeDiscount = Math.min(Math.max(orderDiscount, 0), subtotal);
    const total = Math.max(subtotal - safeDiscount, 0);
    const tax = extractInclusiveTax(total, taxRate);

    return {
      itemCount: items.reduce((sum, i) => sum + i.qty, 0),
      subtotal,
      discount: safeDiscount,
      tax,
      total,
    };
  }, [items, orderDiscount, taxRate]);

  return {
    items,
    orderDiscount,
    setOrderDiscount,
    addItem,
    updateQty,
    updateItemDiscount,
    removeItem,
    clearCart,
    totals,
  };
}