"use client";

import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Loader2, Save } from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { useSettings } from "@/hooks/useSettings";

export default function SettingsPage() {
  const supabase = createClient();
  const queryClient = useQueryClient();
  const { settings } = useSettings();

  const [shopName, setShopName] = useState(settings.shop_name);
  const [shopPhone, setShopPhone] = useState(settings.shop_phone);
  const [shopAddress, setShopAddress] = useState(settings.shop_address);
  const [taxRate, setTaxRate] = useState(String(settings.tax_rate));
  const [currency, setCurrency] = useState(settings.currency);
  const [receiptFooter, setReceiptFooter] = useState(settings.receipt_footer);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setShopName(settings.shop_name);
    setShopPhone(settings.shop_phone);
    setShopAddress(settings.shop_address);
    setTaxRate(String(settings.tax_rate));
    setCurrency(settings.currency);
    setReceiptFooter(settings.receipt_footer);
  }, [settings]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const { error } = await supabase
      .from("settings")
      .update({
        shop_name: shopName.trim(),
        shop_phone: shopPhone.trim(),
        shop_address: shopAddress.trim(),
        tax_rate: Math.max(0, Math.min(100, Number(taxRate) || 0)),
        currency: currency.trim() || "KES",
        receipt_footer: receiptFooter.trim(),
      })
      .eq("id", 1);

    setSaving(false);
    if (error) {
      toast.error(error.message);
      return;
    }

    queryClient.invalidateQueries({ queryKey: ["shop-settings"] });
    toast.success("Shop settings saved.");
  };

  return (
    <div className="max-w-xl space-y-5">
      <div>
        <h1 className="text-2xl font-bold">Shop Settings</h1>
        <p className="text-sm text-muted-foreground">
          Configure receipt header, tax-inclusive rate, currency, and footer
        </p>
      </div>

      <form
        onSubmit={handleSave}
        className="rounded-xl border border-border bg-card p-6 space-y-4"
      >
        <div>
          <label className="mb-1 block text-xs font-medium">Shop Name</label>
          <input
            required
            value={shopName}
            onChange={(e) => setShopName(e.target.value)}
            className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium">Phone Number</label>
            <input
              value={shopPhone}
              onChange={(e) => setShopPhone(e.target.value)}
              placeholder="+254 7XX XXX XXX"
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium">Location / Address</label>
            <input
              value={shopAddress}
              onChange={(e) => setShopAddress(e.target.value)}
              placeholder="Ngangarithi Center, Nyeri"
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="mb-1 block text-xs font-medium">
              Tax Rate % (Tax-Inclusive)
            </label>
            <input
              type="number"
              step="0.01"
              min={0}
              max={100}
              value={taxRate}
              onChange={(e) => setTaxRate(e.target.value)}
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium">Currency</label>
            <input
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              placeholder="KES"
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium">Receipt Footer Message</label>
          <textarea
            rows={2}
            value={receiptFooter}
            onChange={(e) => setReceiptFooter(e.target.value)}
            className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
          />
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-md bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-50"
        >
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          Save Settings
        </button>
      </form>
    </div>
  );
}