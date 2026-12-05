"use client";

import { Download, MessageCircle, MessageSquare, CheckCircle2, X } from "lucide-react";
import { formatDateTime, formatMoney } from "@/lib/format";
import { buildTextReceipt, downloadReceiptPdf, type ReceiptData } from "@/lib/receipt";
import type { ShopSettings } from "@/types";

interface Props {
  receipt: ReceiptData | null;
  settings: ShopSettings;
  onClose: () => void;
}

export function ReceiptModal({ receipt, settings, onClose }: Props) {
  if (!receipt) return null;

  const textReceipt = buildTextReceipt(receipt, settings);
  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(textReceipt)}`;
  const smsUrl = `sms:?body=${encodeURIComponent(textReceipt.replace(/\*/g, ""))}`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
      <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-xl border border-border bg-card p-6 shadow-xl">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2 text-primary">
            <CheckCircle2 className="h-5 w-5" />
            <h2 className="text-lg font-bold">Sale Complete</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-muted-foreground hover:bg-secondary"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {receipt.isOffline && (
          <div className="mb-3 rounded-md border border-amber-500/40 bg-amber-500/15 px-3 py-2 text-xs text-amber-300">
            Saved offline. This sale will automatically sync when internet returns.
          </div>
        )}

        {/* Receipt Preview */}
        <div className="rounded-lg border border-border bg-background p-4 text-xs space-y-2 font-mono">
          <div className="text-center border-b border-dashed border-border pb-2">
            <p className="text-sm font-bold">{settings.shop_name}</p>
            {settings.shop_address && <p className="text-muted-foreground">{settings.shop_address}</p>}
            {settings.shop_phone && <p className="text-muted-foreground">{settings.shop_phone}</p>}
          </div>

          <div className="space-y-0.5 text-muted-foreground">
            <p>Receipt: <span className="text-foreground">{receipt.receiptNo}</span></p>
            <p>Date: {formatDateTime(receipt.createdAt)}</p>
            <p>Cashier: {receipt.cashierName}</p>
          </div>

          <div className="border-y border-dashed border-border py-2 space-y-1.5">
            {receipt.items.map((item, idx) => (
              <div key={idx} className="flex justify-between gap-2">
                <div>
                  <p className="font-semibold text-foreground">{item.name}</p>
                  <p className="text-muted-foreground">
                    {item.qty} x {formatMoney(item.unitPrice, settings.currency)}
                    {item.discount > 0 && ` (-${formatMoney(item.discount, settings.currency)})`}
                  </p>
                </div>
                <span className="font-medium shrink-0">
                  {formatMoney(item.lineTotal, settings.currency)}
                </span>
              </div>
            ))}
          </div>

          <div className="space-y-1">
            <div className="flex justify-between">
              <span>Subtotal</span>
              <span>{formatMoney(receipt.subtotal, settings.currency)}</span>
            </div>
            {receipt.discount > 0 && (
              <div className="flex justify-between text-accent">
                <span>Discount</span>
                <span>-{formatMoney(receipt.discount, settings.currency)}</span>
              </div>
            )}
            {receipt.tax > 0 && (
              <div className="flex justify-between text-muted-foreground">
                <span>Incl. Tax ({settings.tax_rate}%)</span>
                <span>{formatMoney(receipt.tax, settings.currency)}</span>
              </div>
            )}
            <div className="flex justify-between pt-1 text-sm font-bold text-primary">
              <span>TOTAL</span>
              <span>{formatMoney(receipt.total, settings.currency)}</span>
            </div>
            <p className="pt-1 text-muted-foreground">
              Paid via {receipt.paymentMethod}
              {receipt.paymentRef ? ` (${receipt.paymentRef})` : ""}
            </p>
          </div>

          <p className="pt-2 text-center text-[11px] text-muted-foreground border-t border-dashed border-border">
            {settings.receipt_footer}
          </p>
        </div>

        {/* Share & Download Actions */}
        <div className="mt-4 grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => downloadReceiptPdf(receipt, settings)}
            className="flex flex-col items-center justify-center gap-1 rounded-lg border border-border bg-secondary/60 py-2.5 text-xs font-medium hover:bg-secondary"
          >
            <Download className="h-4 w-4 text-primary" />
            PDF
          </button>

          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex flex-col items-center justify-center gap-1 rounded-lg border border-border bg-secondary/60 py-2.5 text-xs font-medium hover:bg-secondary"
          >
            <MessageCircle className="h-4 w-4 text-emerald-500" />
            WhatsApp
          </a>

          <a
            href={smsUrl}
            className="flex flex-col items-center justify-center gap-1 rounded-lg border border-border bg-secondary/60 py-2.5 text-xs font-medium hover:bg-secondary"
          >
            <MessageSquare className="h-4 w-4 text-sky-400" />
            SMS
          </a>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-4 w-full rounded-lg bg-primary py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-90"
        >
          New Sale
        </button>
      </div>
    </div>
  );
}