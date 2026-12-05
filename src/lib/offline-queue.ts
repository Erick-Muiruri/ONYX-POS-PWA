import Dexie, { type Table } from "dexie";
import type { OfflineQueuedSale, Product, ShopSettings } from "@/types";
import { createClient } from "@/lib/supabase/client";

class OnyxOfflineDB extends Dexie {
  queuedSales!: Table<OfflineQueuedSale, number>;
  cachedProducts!: Table<Product, string>;
  cachedSettings!: Table<ShopSettings, number>;

  constructor() {
    super("OnyxPosOfflineDB");
    this.version(1).stores({
      queuedSales: "++localId, tempReceiptNo, status, created_at",
      cachedProducts: "id, name, sku, category, is_active",
      cachedSettings: "id",
    });
  }
}

export const offlineDb = new OnyxOfflineDB();

/** Cache latest products locally so POS still works offline */
export async function cacheProductsLocally(products: Product[]) {
  await offlineDb.transaction("rw", offlineDb.cachedProducts, async () => {
    await offlineDb.cachedProducts.clear();
    await offlineDb.cachedProducts.bulkPut(products);
  });
}

export async function getCachedProducts(): Promise<Product[]> {
  return offlineDb.cachedProducts.toArray();
}

export async function cacheSettingsLocally(settings: ShopSettings) {
  await offlineDb.cachedSettings.put(settings);
}

export async function getCachedSettings(): Promise<ShopSettings | undefined> {
  return offlineDb.cachedSettings.get(1);
}

/** Queue a sale locally when offline */
export async function queueOfflineSale(sale: Omit<OfflineQueuedSale, "localId">) {
  return offlineDb.queuedSales.add(sale);
}

export async function getPendingSalesCount(): Promise<number> {
  return offlineDb.queuedSales.count();
}

/** Sync all queued sales to Supabase via atomic process_sale RPC */
export async function syncQueuedSales(): Promise<{ synced: number; failed: number }> {
  const pending = await offlineDb.queuedSales.toArray();
  if (pending.length === 0) return { synced: 0, failed: 0 };

  const supabase = createClient();
  let synced = 0;
  let failed = 0;

  for (const sale of pending) {
    const rpcItems = sale.items.map((item) => ({
      product_id: item.product_id,
      qty: item.qty,
      discount: item.discount,
    }));

    const { error } = await supabase.rpc("process_sale", {
      p_items: rpcItems,
      p_discount: sale.discount,
      p_payment_method: sale.payment_method,
      p_payment_ref: sale.payment_ref,
      p_notes: `${sale.notes ? sale.notes + " | " : ""}Synced from offline (${sale.tempReceiptNo})`,
    });

    if (!error && sale.localId !== undefined) {
      await offlineDb.queuedSales.delete(sale.localId);
      synced++;
    } else if (sale.localId !== undefined) {
      await offlineDb.queuedSales.update(sale.localId, {
        status: "failed",
        error_message: error?.message ?? "Sync failed",
      });
      failed++;
    }
  }

  return { synced, failed };
}