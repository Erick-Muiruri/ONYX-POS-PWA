"use client";

import { useQuery } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import { cacheSettingsLocally, getCachedSettings } from "@/lib/offline-queue";
import type { ShopSettings } from "@/types";

const DEFAULT_SETTINGS: ShopSettings = {
  id: 1,
  shop_name: "ONYX Beauty Shop & Cyber",
  shop_phone: "",
  shop_address: "",
  tax_rate: 0,
  currency: "KES",
  receipt_footer: "Thank you for shopping at ONYX Beauty Shop & Cyber!",
};

export function useSettings() {
  const supabase = createClient();

  const query = useQuery<ShopSettings>({
    queryKey: ["shop-settings"],
    queryFn: async () => {
      if (!navigator.onLine) {
        return (await getCachedSettings()) ?? DEFAULT_SETTINGS;
      }
      const { data, error } = await supabase
        .from("settings")
        .select("*")
        .eq("id", 1)
        .single();

      if (error || !data) {
        return (await getCachedSettings()) ?? DEFAULT_SETTINGS;
      }

      const settings = data as ShopSettings;
      await cacheSettingsLocally(settings);
      return settings;
    },
    staleTime: 5 * 60 * 1000,
  });

  return {
    settings: query.data ?? DEFAULT_SETTINGS,
    isLoading: query.isLoading,
  };
}