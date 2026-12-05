"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { cacheProductsLocally, getCachedProducts } from "@/lib/offline-queue";
import type { Product } from "@/types";
import type { ProductFormValues } from "@/lib/validations/product";

export function useProducts() {
  const supabase = createClient();
  const queryClient = useQueryClient();

  const productsQuery = useQuery<Product[]>({
    queryKey: ["products"],
    queryFn: async () => {
      if (!navigator.onLine) {
        return getCachedProducts();
      }
      const { data, error } = await supabase
        .from("products")
        .select("*")
        .order("name", { ascending: true });

      if (error) {
        const cached = await getCachedProducts();
        if (cached.length > 0) return cached;
        throw error;
      }

      const products = (data ?? []) as Product[];
      await cacheProductsLocally(products);
      return products;
    },
  });

  const createProduct = useMutation({
    mutationFn: async (values: ProductFormValues) => {
      const payload = {
        ...values,
        sku: values.sku || null,
        image_url: values.image_url || null,
        description: values.description || null,
        stock_qty: values.is_service ? 0 : values.stock_qty,
        low_stock_threshold: values.is_service ? 0 : values.low_stock_threshold,
      };
      const { data, error } = await supabase
        .from("products")
        .insert(payload)
        .select()
        .single();
      if (error) throw error;
      return data as Product;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["products"] });
      toast.success("Product added successfully.");
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const updateProduct = useMutation({
    mutationFn: async ({ id, values }: { id: string; values: Partial<ProductFormValues> }) => {
      const payload = {
        ...values,
        sku: values.sku === "" ? null : values.sku,
        image_url: values.image_url === "" ? null : values.image_url,
      };
      const { data, error } = await supabase
        .from("products")
        .update(payload)
        .eq("id", id)
        .select()
        .single();
      if (error) throw error;
      return data as Product;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["products"] });
      toast.success("Product updated.");
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteProduct = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("products").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["products"] });
      toast.success("Product deleted.");
    },
    onError: (err: Error) =>
      toast.error(
        err.message.includes("foreign key")
          ? "Cannot delete a product with past sales. Archive it instead."
          : err.message
      ),
  });

  const bulkImportProducts = useMutation({
    mutationFn: async (rows: ProductFormValues[]) => {
      const { error } = await supabase.from("products").insert(rows);
      if (error) throw error;
      return rows.length;
    },
    onSuccess: (count) => {
      queryClient.invalidateQueries({ queryKey: ["products"] });
      toast.success(`Imported ${count} products.`);
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const uploadProductImage = async (file: File): Promise<string> => {
    if (file.size > 2 * 1024 * 1024) {
      throw new Error("Image must be smaller than 2MB.");
    }
    const ext = file.name.split(".").pop() || "jpg";
    const fileName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

    const { error } = await supabase.storage
      .from("product-images")
      .upload(fileName, file, { cacheControl: "3600", upsert: false });

    if (error) throw error;

    const { data } = supabase.storage.from("product-images").getPublicUrl(fileName);
    return data.publicUrl;
  };

  return {
    products: productsQuery.data ?? [],
    isLoading: productsQuery.isLoading,
    createProduct,
    updateProduct,
    deleteProduct,
    bulkImportProducts,
    uploadProductImage,
  };
}