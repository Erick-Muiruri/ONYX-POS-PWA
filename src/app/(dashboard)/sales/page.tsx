"use client";

import { useMemo, useState } from "react";
import { Receipt } from "lucide-react";
import { useSales, type SaleWithDetails } from "@/hooks/useSales";
import { useSettings } from "@/hooks/useSettings";
import { formatDateTime, formatMoney } from "@/lib/format";
import { ReceiptModal } from "@/components/pos/ReceiptModal";
import type { ProductCategory } from "@/types";
import type { ReceiptData } from "@/lib/receipt";

export default function SalesPage() {
  const { sales, isLoading } = useSales();
  const { settings } = useSettings();

  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [cashierFilter, setCashierFilter] = useState("All");
  const [categoryFilter, setCategoryFilter] = useState<"All" | ProductCategory>("All");
  const [selectedReceipt, setSelectedReceipt] = useState<ReceiptData | null>(null);

  const cashiers = useMemo(() => {
    const names = new Set<string>();
    sales.forEach((s) => {
      if (s.cashier?.full_name) names.add(s.cashier.full_name);
    });
    return Array.from(names);
  }, [sales]);

  const periodTotals = useMemo(() => {
    const now = new Date();
    const startDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const startWeek = new Date(startDay);
    startWeek.setDate(startDay.getDate() - 7);
    const startMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    return {
      daily: sales
        .filter((s) => new Date(s.created_at) >= startDay)
        .reduce((sum, s) => sum + Number(s.total), 0),
      weekly: sales
        .filter((s) => new Date(s.created_at) >= startWeek)
        .reduce((sum, s) => sum + Number(s.total), 0),
      monthly: sales
        .filter((s) => new Date(s.created_at) >= startMonth)
        .reduce((sum, s) => sum + Number(s.total), 0),
    };
  }, [sales]);

  const filtered = useMemo(() => {
    return sales.filter((s) => {
      const saleDate = new Date(s.created_at);
      if (fromDate && saleDate < new Date(fromDate)) return false;
      if (toDate) {
        const end = new Date(toDate);
        end.setHours(23, 59, 59, 999);
        if (saleDate > end) return false;
      }
      if (cashierFilter !== "All" && s.cashier?.full_name !== cashierFilter) return false;
      if (
        categoryFilter !== "All" &&
        !s.sale_items?.some((item) => item.product?.category === categoryFilter)
      ) {
        return false;
      }
      return true;
    });
  }, [sales, fromDate, toDate, cashierFilter, categoryFilter]);

  const filteredTotal = useMemo(
    () => filtered.reduce((sum, s) => sum + Number(s.total), 0),
    [filtered]
  );

  const openReceipt = (sale: SaleWithDetails) => {
    setSelectedReceipt({
      receiptNo: sale.receipt_no,
      createdAt: sale.created_at,
      cashierName: sale.cashier?.full_name ?? "Staff",
      items: (sale.sale_items ?? []).map((i) => ({
        name: i.product_name,
        qty: i.qty,
        unitPrice: i.unit_price,
        discount: i.discount,
        lineTotal: i.line_total,
      })),
      subtotal: sale.subtotal,
      discount: sale.discount,
      tax: sale.tax,
      total: sale.total,
      paymentMethod: sale.payment_method,
      paymentRef: sale.payment_ref,
    });
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold">Sales &amp; Reports</h1>
        <p className="text-sm text-muted-foreground">
          Filter sales history, review revenue summaries, and re-share receipts
        </p>
      </div>

      {/* Period Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-xs text-muted-foreground">Today</p>
          <p className="mt-1 text-xl font-bold text-primary">
            {formatMoney(periodTotals.daily, settings.currency)}
          </p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-xs text-muted-foreground">Last 7 Days</p>
          <p className="mt-1 text-xl font-bold">
            {formatMoney(periodTotals.weekly, settings.currency)}
          </p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-xs text-muted-foreground">This Month</p>
          <p className="mt-1 text-xl font-bold">
            {formatMoney(periodTotals.monthly, settings.currency)}
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div>
          <label className="mb-1 block text-xs text-muted-foreground">From Date</label>
          <input
            type="date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            className="w-full rounded-md border border-input bg-card px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs text-muted-foreground">To Date</label>
          <input
            type="date"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
            className="w-full rounded-md border border-input bg-card px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs text-muted-foreground">Cashier</label>
          <select
            value={cashierFilter}
            onChange={(e) => setCashierFilter(e.target.value)}
            className="w-full rounded-md border border-input bg-card px-3 py-2 text-sm"
          >
            <option value="All">All Cashiers</option>
            {cashiers.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-xs text-muted-foreground">Category</label>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as "All" | ProductCategory)}
            className="w-full rounded-md border border-input bg-card px-3 py-2 text-sm"
          >
            <option value="All">All Categories</option>
            <option value="Beauty">Beauty</option>
            <option value="Salon">Salon</option>
            <option value="Cyber">Cyber</option>
            <option value="Other">Other</option>
          </select>
        </div>
      </div>

      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <span>Showing {filtered.length} sale{filtered.length === 1 ? "" : "s"}</span>
        <span className="font-semibold text-foreground">
          Filtered Total: {formatMoney(filteredTotal, settings.currency)}
        </span>
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-xl border border-border bg-card">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border bg-muted/40 text-xs uppercase text-muted-foreground">
            <tr>
              <th className="px-4 py-3">Receipt</th>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3">Cashier</th>
              <th className="px-4 py-3">Items</th>
              <th className="px-4 py-3">Payment</th>
              <th className="px-4 py-3 text-right">Total</th>
              <th className="px-4 py-3 text-right">Receipt</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {isLoading ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-muted-foreground">
                  Loading sales...
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-muted-foreground">
                  No sales match the selected filters.
                </td>
              </tr>
            ) : (
              filtered.map((s) => (
                <tr key={s.id} className="hover:bg-muted/20">
                  <td className="px-4 py-3 font-mono text-xs font-medium">{s.receipt_no}</td>
                  <td className="px-4 py-3 text-xs text-muted-foreground">
                    {formatDateTime(s.created_at)}
                  </td>
                  <td className="px-4 py-3 text-xs">{s.cashier?.full_name ?? "Staff"}</td>
                  <td className="px-4 py-3 text-xs">
                    {s.sale_items?.reduce((sum, i) => sum + i.qty, 0) ?? 0} item(s)
                  </td>
                  <td className="px-4 py-3 text-xs">
                    {s.payment_method}
                    {s.payment_ref && (
                      <span className="ml-1 text-muted-foreground">({s.payment_ref})</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right font-semibold text-primary">
                    {formatMoney(s.total, settings.currency)}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => openReceipt(s)}
                      className="inline-flex items-center gap-1 rounded-md border border-border px-2.5 py-1 text-xs hover:bg-secondary"
                    >
                      <Receipt className="h-3.5 w-3.5" /> View
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <ReceiptModal
        receipt={selectedReceipt}
        settings={settings}
        onClose={() => setSelectedReceipt(null)}
      />
    </div>
  );
}