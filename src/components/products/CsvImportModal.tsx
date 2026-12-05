"use client";

import { useState } from "react";
import Papa from "papaparse";
import { Upload, X, Loader2 } from "lucide-react";
import { toast } from "sonner";
import type { ProductFormValues } from "@/lib/validations/product";

interface Props {
  open: boolean;
  onClose: () => void;
  onImport: (rows: ProductFormValues[]) => Promise<void>;
}

export function CsvImportModal({ open, onClose, onImport }: Props) {
  const [rows, setRows] = useState<ProductFormValues[]>([]);
  const [importing, setImporting] = useState(false);

  if (!open) return null;

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    Papa.parse<Record<string, string>>(file, {
      header: true,
      skipEmptyLines: true,
      complete: (result) => {
        const parsed: ProductFormValues[] = result.data
          .filter((r) => r.name && r.selling_price)
          .map((r) => ({
            name: r.name.trim(),
            sku: r.sku?.trim() || null,
            category: (["Beauty", "Salon", "Cyber", "Other"].includes(r.category)
              ? r.category
              : "Other") as ProductFormValues["category"],
            cost_price: Number(r.cost_price) || 0,
            selling_price: Number(r.selling_price) || 0,
            stock_qty: Number(r.stock_qty) || 0,
            low_stock_threshold: Number(r.low_stock_threshold) || 5,
            unit: r.unit?.trim() || "pcs",
            image_url: r.image_url?.trim() || null,
            description: r.description?.trim() || null,
            is_service: r.is_service?.toLowerCase() === "true",
            is_active: true,
          }));

        if (parsed.length === 0) {
          toast.error("No valid rows found. Required columns: name, selling_price.");
          return;
        }
        setRows(parsed);
      },
      error: (err) => toast.error(err.message),
    });
  };

  const handleConfirm = async () => {
    setImporting(true);
    try {
      await onImport(rows);
      setRows([]);
      onClose();
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div className="w-full max-w-md rounded-xl border border-border bg-card p-6 shadow-xl">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-bold">Bulk Import Products (CSV)</h2>
          <button type="button" onClick={onClose} className="rounded-md p-1 text-muted-foreground">
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="mb-3 text-xs text-muted-foreground">
          Expected headers: <code>name, sku, category, cost_price, selling_price, stock_qty, low_stock_threshold, unit, is_service, image_url</code>
        </p>

        <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-border py-6 text-sm text-muted-foreground hover:border-primary">
          <Upload className="h-6 w-6 text-primary" />
          <span>Select CSV file</span>
          <input type="file" accept=".csv" onChange={handleFile} className="hidden" />
        </label>

        {rows.length > 0 && (
          <p className="mt-3 text-sm font-medium text-primary">
            Ready to import {rows.length} product{rows.length > 1 ? "s" : ""}.
          </p>
        )}

        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-md border border-border px-4 py-2 text-sm"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={rows.length === 0 || importing}
            onClick={handleConfirm}
            className="flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-50"
          >
            {importing && <Loader2 className="h-4 w-4 animate-spin" />}
            Import
          </button>
        </div>
      </div>
    </div>
  );
}