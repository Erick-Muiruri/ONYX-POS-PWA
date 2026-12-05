"use client";

import { useQuery } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import type { ProductCategory, Sale, SaleItem } from "@/types";

export interface SaleItemWithCategory extends SaleItem {
  product?: { category: ProductCategory } | null;
}

export interface SaleWithDetails extends Omit<Sale, "sale_items"> {
  sale_items: SaleItemWithCategory[];
}

export function useSales() {
  const supabase = createClient();

  const query = useQuery<SaleWithDetails[]>({
    queryKey: ["sales"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("sales")
        .select(
          `
          *,
          cashier:profiles!sales_cashier_id_fkey(full_name, email),
          sale_items(
            *,
            product:products(category)
          )
        `
        )
        .order("created_at", { ascending: false })
        .limit(500);

      if (error) throw error;
      return (data ?? []) as unknown as SaleWithDetails[];
    },
  });

  return {
    sales: query.data ?? [],
    isLoading: query.isLoading,
    refetch: query.refetch,
  };
}