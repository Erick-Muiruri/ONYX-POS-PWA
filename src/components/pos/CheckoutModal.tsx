"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Loader2, X, Banknote, Smartphone, CreditCard, Wallet } from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { queueOfflineSale } from "@/lib/offline-queue";
import { formatMoney } from "@/lib/format";
import type { CartItem, PaymentMethod, ShopSettings } from "@/types";
import type { ReceiptData } from "@/lib/receipt";

interface Props {
  open: boolean;
  onClose: () => void;
  items: CartItem[];
  totals: { subtotal: number; discount: number; tax: number; total: number };
  cashierName: string;
  settings: ShopSettings;
  onSuccess: (receipt: ReceiptData) => void;
}

const METHODS: { id: PaymentMethod; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: "Cash", label: "Cash", icon: Banknote },
  { id: "M-Pesa", label: "M-Pesa", icon: Smartphone },
  { id: "Card", label: "Card", icon: CreditCard },
  { id: "Other", label: "Other", icon: Wallet },
];

export function CheckoutModal({
  open,
  onClose,
  items,
  totals,
  cashierName,
  settings,
  onSuccess,
}: Props) {
  const supabase = createClient();
  const queryClient = useQueryClient();

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("M-Pesa");
  const [paymentRef, setPaymentRef] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (!open) return null;

  const handleConfirm = async () => {
    setSubmitting(true);
    const nowIso = new Date().toISOString();

    const mappedItems = items.map((i) => ({
      product_id: i.product.id,
      product_name: i.product.name,
      qty: i.qty,
      unit_price: i.product.selling_price,
      discount: i.discount,
      line_total: Math.max(i.product.selling_price * i.qty - i.discount, 0),
    }));

    try {
      // OFFLINE PATH: Save to IndexedDB queue
      if (!navigator.onLine) {
        const tempReceiptNo = `OFFLINE-${Date.now().toString().slice(-6)}`;
        await queueOfflineSale({
          tempReceiptNo,
          items: mappedItems,
          subtotal: totals.subtotal,
          discount: totals.discount,
          tax: totals.tax,
          total: totals.total,
          payment_method: paymentMethod,
          payment_ref: paymentRef.trim() || null,
          notes: notes.trim() || null,
          created_at: nowIso,
          status: "pending",
        });

        toast.warning("Offline: Sale queued locally for sync.");
        onSuccess({
          receiptNo: tempReceiptNo,
          createdAt: nowIso,
          cashierName,
          items: mappedItems.map((m) => ({
            name: m.product_name,
            qty: m.qty,
            unitPrice: m.unit_price,
            discount: m.discount,
            lineTotal: m.line_total,
          })),
          subtotal: totals.subtotal,
          discount: totals.discount,
          tax: totals.tax,
          total: totals.total,
          paymentMethod,
          paymentRef: paymentRef.trim() || null,
          isOffline: true,
        });
        setPaymentRef("");
        setNotes("");
        return;
      }

      // ONLINE PATH: Atomic Supabase RPC
      const rpcItems = items.map((i) => ({
        product_id: i.product.id,
        qty: i.qty,
        discount: i.discount,
      }));

      const { data: saleId, error } = await supabase.rpc("process_sale", {
        p_items: rpcItems,
        p_discount: totals.discount,
        p_payment_method: paymentMethod,
        p_payment_ref: paymentRef.trim() || null,
        p_notes: notes.trim() || null,
      });

      if (error) throw error;

      // Fetch generated receipt_no
      const { data: saleRow } = await supabase
        .from("sales")
        .select("receipt_no, created_at")
        .eq("id", saleId)
        .single();

      queryClient.invalidateQueries({ queryKey: ["products"] });
      queryClient.invalidateQueries({ queryKey: ["sales"] });

      toast.success("Sale recorded!");
      onSuccess({
        receiptNo: saleRow?.receipt_no ?? `ONYX-${String(saleId).slice(0, 6)}`,
        createdAt: saleRow?.created_at ?? nowIso,
        cashierName,
        items: mappedItems.map((m) => ({
          name: m.product_name,
          qty: m.qty,
          unitPrice: m.unit_price,
          discount: m.discount,
          lineTotal: m.line_total,
        })),
        subtotal: totals.subtotal,
        discount: totals.discount,
        tax: totals.tax,
        total: totals.total,
        paymentMethod,
        paymentRef: paymentRef.trim() || null,
        isOffline: false,
      });
      setPaymentRef("");
      setNotes("");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Checkout failed");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
      <div className="w-full max-w-md rounded-xl border border-border bg-card p-6 shadow-xl">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-bold">Complete Payment</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-muted-foreground hover:bg-secondary"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mb-4 rounded-lg bg-primary/10 border border-primary/30 p-4 text-center">
          <p className="text-xs text-muted-foreground">Total Due (Tax Inclusive)</p>
          <p className="text-2xl font-bold text-primary">
            {formatMoney(totals.total, settings.currency)}
          </p>
        </div>

        <div className="space-y-4">
          <div>
            <label className="mb-2 block text-xs font-medium">Payment Method</label>
            <div className="grid grid-cols-2 gap-2">
              {METHODS.map((m) => {
                const Icon = m.icon;
                const active = paymentMethod === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setPaymentMethod(m.id)}
                    className={`flex items-center gap-2 rounded-lg border px-3 py-2.5 text-sm font-medium transition ${
                      active
                        ? "border-primary bg-primary/15 text-primary"
                        : "border-border bg-background text-muted-foreground hover:bg-secondary"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    {m.label}
                  </button>
                );
              })}
            </div>
          </div>

          {(paymentMethod === "M-Pesa" || paymentMethod === "Card") && (
            <div>
              <label className="mb-1 block text-xs font-medium">
                {paymentMethod === "M-Pesa" ? "M-Pesa Code (Optional)" : "Card Reference (Optional)"}
              </label>
              <input
                value={paymentRef}
                onChange={(e) => setPaymentRef(e.target.value.toUpperCase())}
                placeholder={paymentMethod === "M-Pesa" ? "e.g. UCK4829X1P" : "Last 4 digits / Ref"}
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              />
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-medium">Notes (Optional)</label>
            <input
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Customer name or service note..."
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
            />
          </div>

          <button
            type="button"
            disabled={submitting}
            onClick={handleConfirm}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-primary py-3 text-sm font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-50"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            Confirm &amp; Generate Receipt
          </button>
        </div>
      </div>
    </div>
  );
}