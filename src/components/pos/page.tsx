"use client";

import { useMemo, useState } from "react";
import {
  Search,
  ShoppingCart,
  Plus,
  Minus,
  Trash2,
  Package,
  Sparkles,
  X,
} from "lucide-react";
import { useProducts } from "@/hooks/useProducts";
import { useSettings } from "@/hooks/useSettings";
import { useAuth } from "@/hooks/useAuth";
import { useCart } from "@/hooks/useCart";
import { formatMoney } from "@/lib/format";
import { CheckoutModal } from "@/components/pos/CheckoutModal";
import { ReceiptModal } from "@/components/pos/ReceiptModal";
import type { ProductCategory } from "@/types";
import type { ReceiptData } from "@/lib/receipt";

const CATEGORIES: ("All" | ProductCategory)[] = ["All", "Beauty", "Salon", "Cyber", "Other"];

export default function PosPage() {
  const { products, isLoading } = useProducts();
  const { settings } = useSettings();
  const { profile } = useAuth();
  const cart = useCart(settings.tax_rate);

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<"All" | ProductCategory>("All");
  const [mobileCartOpen, setMobileCartOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [completedReceipt, setCompletedReceipt] = useState<ReceiptData | null>(null);

  const activeProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products
      .filter((p) => p.is_active)
      .filter((p) => (category === "All" ? true : p.category === category))
      .filter(
        (p) =>
          !q ||
          p.name.toLowerCase().includes(q) ||
          (p.sku?.toLowerCase().includes(q) ?? false)
      );
  }, [products, search, category]);

  const handleBarcodeEnter = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== "Enter" || !search.trim()) return;
    const exact = products.find(
      (p) => p.is_active && p.sku?.toLowerCase() === search.trim().toLowerCase()
    );
    if (exact) {
      cart.addItem(exact);
      setSearch("");
    }
  };

  const CartPanel = (
    <div className="flex h-full flex-col bg-card">
      <div className="flex items-center justify-between border-b border-border px-4 py-3">
        <div className="flex items-center gap-2">
          <ShoppingCart className="h-4 w-4 text-primary" />
          <h2 className="font-bold">Current Sale ({cart.totals.itemCount})</h2>
        </div>
        {cart.items.length > 0 && (
          <button
            type="button"
            onClick={cart.clearCart}
            className="text-xs text-destructive hover:underline"
          >
            Clear
          </button>
        )}
      </div>

      {/* Cart Items */}
      <div className="flex-1 overflow-y-auto divide-y divide-border px-4">
        {cart.items.length === 0 ? (
          <div className="flex h-48 flex-col items-center justify-center text-center text-sm text-muted-foreground">
            <ShoppingCart className="mb-2 h-8 w-8 opacity-30" />
            Tap any product or service to start a sale
          </div>
        ) : (
          cart.items.map((item) => (
            <div key={item.product.id} className="py-3 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{item.product.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {formatMoney(item.product.selling_price, settings.currency)} / {item.product.unit}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => cart.removeItem(item.product.id)}
                  className="text-muted-foreground hover:text-destructive"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>

              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => cart.updateQty(item.product.id, item.qty - 1)}
                    className="flex h-7 w-7 items-center justify-center rounded border border-border bg-background hover:bg-secondary"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="w-7 text-center text-sm font-semibold">{item.qty}</span>
                  <button
                    type="button"
                    onClick={() => cart.updateQty(item.product.id, item.qty + 1)}
                    className="flex h-7 w-7 items-center justify-center rounded border border-border bg-background hover:bg-secondary"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={0}
                    placeholder="Disc"
                    value={item.discount || ""}
                    onChange={(e) =>
                      cart.updateItemDiscount(item.product.id, Number(e.target.value) || 0)
                    }
                    className="w-16 rounded border border-input bg-background px-2 py-1 text-right text-xs"
                  />
                  <span className="min-w-[72px] text-right text-sm font-semibold">
                    {formatMoney(
                      Math.max(item.product.selling_price * item.qty - item.discount, 0),
                      settings.currency
                    )}
                  </span>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Totals & Checkout */}
      <div className="border-t border-border p-4 space-y-2.5 bg-muted/20">
        <div className="flex items-center justify-between text-xs">
          <span className="text-muted-foreground">Order Discount ({settings.currency})</span>
          <input
            type="number"
            min={0}
            value={cart.orderDiscount || ""}
            onChange={(e) => cart.setOrderDiscount(Number(e.target.value) || 0)}
            placeholder="0"
            className="w-24 rounded border border-input bg-background px-2 py-1 text-right text-xs"
          />
        </div>

        <div className="flex justify-between text-xs text-muted-foreground">
          <span>Subtotal</span>
          <span>{formatMoney(cart.totals.subtotal, settings.currency)}</span>
        </div>

        {cart.totals.tax > 0 && (
          <div className="flex justify-between text-xs text-muted-foreground">
            <span>Incl. Tax ({settings.tax_rate}%)</span>
            <span>{formatMoney(cart.totals.tax, settings.currency)}</span>
          </div>
        )}

        <div className="flex justify-between text-base font-bold pt-1">
          <span>Total</span>
          <span className="text-primary">{formatMoney(cart.totals.total, settings.currency)}</span>
        </div>

        <button
          type="button"
          disabled={cart.items.length === 0}
          onClick={() => {
            setMobileCartOpen(false);
            setCheckoutOpen(true);
          }}
          className="w-full rounded-lg bg-primary py-3 text-sm font-semibold text-primary-foreground transition hover:opacity-90 disabled:opacity-40"
        >
          Checkout • {formatMoney(cart.totals.total, settings.currency)}
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex flex-col lg:flex-row gap-5 lg:h-[calc(100vh-6.5rem)]">
      {/* Left: Catalog */}
      <div className="flex-1 flex flex-col min-w-0 space-y-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={handleBarcodeEnter}
            placeholder="Search product or scan SKU / barcode..."
            className="w-full rounded-lg border border-input bg-card pl-9 pr-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-primary"
          />
        </div>

        {/* Category Pills */}
        <div className="flex gap-2 overflow-x-auto pb-1">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                category === cat
                  ? "bg-primary text-primary-foreground"
                  : "border border-border bg-card text-muted-foreground hover:text-foreground"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Product Grid */}
        <div className="flex-1 overflow-y-auto pr-1">
          {isLoading ? (
            <p className="py-12 text-center text-sm text-muted-foreground">Loading catalog...</p>
          ) : activeProducts.length === 0 ? (
            <p className="py-12 text-center text-sm text-muted-foreground">
              No matching products or services.
            </p>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3">
              {activeProducts.map((p) => {
                const outOfStock = !p.is_service && p.stock_qty <= 0;
                return (
                  <button
                    key={p.id}
                    type="button"
                    disabled={outOfStock}
                    onClick={() => cart.addItem(p)}
                    className="flex flex-col overflow-hidden rounded-xl border border-border bg-card text-left transition hover:border-primary/60 active:scale-[0.98] disabled:opacity-45"
                  >
                    <div className="relative h-24 w-full bg-secondary/50 flex items-center justify-center">
                      {p.image_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={p.image_url}
                          alt={p.name}
                          className="h-full w-full object-cover"
                        />
                      ) : p.is_service ? (
                        <Sparkles className="h-7 w-7 text-accent/60" />
                      ) : (
                        <Package className="h-7 w-7 text-muted-foreground/50" />
                      )}
                      <span className="absolute top-1.5 right-1.5 rounded bg-black/70 px-1.5 py-0.5 text-[10px] font-medium text-white">
                        {p.is_service ? "Service" : `${p.stock_qty} left`}
                      </span>
                    </div>

                    <div className="p-2.5 flex-1 flex flex-col justify-between gap-1">
                      <p className="line-clamp-2 text-xs font-semibold leading-snug">{p.name}</p>
                      <p className="text-sm font-bold text-primary">
                        {formatMoney(p.selling_price, settings.currency)}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Right: Desktop Cart Sidebar */}
      <div className="hidden lg:block w-96 shrink-0 overflow-hidden rounded-xl border border-border">
        {CartPanel}
      </div>

      {/* Mobile Floating Cart Button */}
      {cart.totals.itemCount > 0 && (
        <button
          type="button"
          onClick={() => setMobileCartOpen(true)}
          className="fixed bottom-16 left-4 right-4 z-30 flex lg:hidden items-center justify-between rounded-xl bg-primary px-4 py-3 text-sm font-bold text-primary-foreground shadow-lg"
        >
          <span className="flex items-center gap-2">
            <ShoppingCart className="h-4 w-4" />
            View Cart ({cart.totals.itemCount})
          </span>
          <span>{formatMoney(cart.totals.total, settings.currency)}</span>
        </button>
      )}

      {/* Mobile Cart Drawer */}
      {mobileCartOpen && (
        <div className="fixed inset-0 z-50 flex flex-col bg-background lg:hidden">
          <div className="flex items-center justify-between border-b border-border px-4 py-3">
            <span className="font-bold text-primary">ONYX Cart</span>
            <button
              type="button"
              onClick={() => setMobileCartOpen(false)}
              className="rounded-md p-1 text-muted-foreground"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
          <div className="flex-1 overflow-hidden">{CartPanel}</div>
        </div>
      )}

      <CheckoutModal
        open={checkoutOpen}
        onClose={() => setCheckoutOpen(false)}
        items={cart.items}
        totals={cart.totals}
        cashierName={profile?.full_name ?? "Cashier"}
        settings={settings}
        onSuccess={(receipt) => {
          setCheckoutOpen(false);
          cart.clearCart();
          setCompletedReceipt(receipt);
        }}
      />

      <ReceiptModal
        receipt={completedReceipt}
        settings={settings}
        onClose={() => setCompletedReceipt(null)}
      />
    </div>
  );
}