"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Upload, Link as LinkIcon, X } from "lucide-react";
import { toast } from "sonner";
import { productSchema, type ProductFormValues } from "@/lib/validations/product";
import type { Product } from "@/types";

interface Props {
  open: boolean;
  onClose: () => void;
  editingProduct: Product | null;
  onSubmit: (values: ProductFormValues) => Promise<void>;
  onUploadImage: (file: File) => Promise<string>;
}

export function ProductFormModal({
  open,
  onClose,
  editingProduct,
  onSubmit,
  onUploadImage,
}: Props) {
  const [imageMode, setImageMode] = useState<"upload" | "url">("upload");
  const [uploading, setUploading] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ProductFormValues>({
    resolver: zodResolver(productSchema),
    defaultValues: {
      name: "",
      sku: "",
      category: "Beauty",
      cost_price: 0,
      selling_price: 0,
      stock_qty: 0,
      low_stock_threshold: 5,
      unit: "pcs",
      image_url: "",
      description: "",
      is_service: false,
      is_active: true,
    },
  });

  const isService = watch("is_service");
  const imageUrl = watch("image_url");

  useEffect(() => {
    if (editingProduct) {
      reset({
        name: editingProduct.name,
        sku: editingProduct.sku ?? "",
        category: editingProduct.category,
        cost_price: editingProduct.cost_price,
        selling_price: editingProduct.selling_price,
        stock_qty: editingProduct.stock_qty,
        low_stock_threshold: editingProduct.low_stock_threshold,
        unit: editingProduct.unit,
        image_url: editingProduct.image_url ?? "",
        description: editingProduct.description ?? "",
        is_service: editingProduct.is_service,
        is_active: editingProduct.is_active,
      });
    } else {
      reset({
        name: "",
        sku: "",
        category: "Beauty",
        cost_price: 0,
        selling_price: 0,
        stock_qty: 0,
        low_stock_threshold: 5,
        unit: "pcs",
        image_url: "",
        description: "",
        is_service: false,
        is_active: true,
      });
    }
  }, [editingProduct, open, reset]);

  if (!open) return null;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const url = await onUploadImage(file);
      setValue("image_url", url, { shouldValidate: true });
      toast.success("Image uploaded.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-xl border border-border bg-card p-6 shadow-xl">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-bold">
            {editingProduct ? "Edit Product / Service" : "Add Product / Service"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-muted-foreground hover:bg-secondary"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form
          onSubmit={handleSubmit(async (vals) => {
            await onSubmit(vals);
            onClose();
          })}
          className="space-y-4"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium">Name *</label>
              <input
                {...register("name")}
                placeholder="e.g. Shea Moisture Cream or Gel Manicure"
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              />
              {errors.name && <p className="mt-1 text-xs text-destructive">{errors.name.message}</p>}
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium">SKU / Barcode</label>
              <input
                {...register("sku")}
                placeholder="BTY-005"
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium">Category *</label>
              <select
                {...register("category")}
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              >
                <option value="Beauty">Beauty</option>
                <option value="Salon">Salon</option>
                <option value="Cyber">Cyber</option>
                <option value="Other">Other</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium">Cost Price (KES)</label>
              <input
                type="number"
                step="0.01"
                {...register("cost_price")}
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium">Selling Price — Tax Inclusive *</label>
              <input
                type="number"
                step="0.01"
                {...register("selling_price")}
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              />
              {errors.selling_price && (
                <p className="mt-1 text-xs text-destructive">{errors.selling_price.message}</p>
              )}
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium">Unit *</label>
              <input
                {...register("unit")}
                placeholder="pcs, ml, session, hour, page"
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              />
            </div>

            <div className="flex items-center gap-2 pt-5">
              <input
                id="is_service"
                type="checkbox"
                {...register("is_service")}
                className="h-4 w-4 accent-primary"
              />
              <label htmlFor="is_service" className="text-sm font-medium">
                Service (no stock tracking)
              </label>
            </div>

            {!isService && (
              <>
                <div>
                  <label className="mb-1 block text-xs font-medium">Stock Quantity</label>
                  <input
                    type="number"
                    {...register("stock_qty")}
                    className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium">Low-Stock Alert Level</label>
                  <input
                    type="number"
                    {...register("low_stock_threshold")}
                    className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  />
                </div>
              </>
            )}
          </div>

          {/* Image Upload OR Online URL */}
          <div className="rounded-lg border border-border p-3 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium">Product Image (Optional)</span>
              <div className="flex rounded-md border border-border text-xs">
                <button
                  type="button"
                  onClick={() => setImageMode("upload")}
                  className={`flex items-center gap-1 px-2.5 py-1 ${
                    imageMode === "upload" ? "bg-primary text-primary-foreground" : "text-muted-foreground"
                  }`}
                >
                  <Upload className="h-3 w-3" /> Upload
                </button>
                <button
                  type="button"
                  onClick={() => setImageMode("url")}
                  className={`flex items-center gap-1 px-2.5 py-1 ${
                    imageMode === "url" ? "bg-primary text-primary-foreground" : "text-muted-foreground"
                  }`}
                >
                  <LinkIcon className="h-3 w-3" /> Online URL
                </button>
              </div>
            </div>

            {imageMode === "upload" ? (
              <label className="flex cursor-pointer items-center justify-center gap-2 rounded-md border border-dashed border-border py-3 text-xs text-muted-foreground hover:border-primary">
                {uploading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin text-primary" /> Uploading...
                  </>
                ) : (
                  <>
                    <Upload className="h-4 w-4" /> Choose image (JPG/PNG/WebP, max 2MB)
                  </>
                )}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleFileChange}
                  disabled={uploading}
                  className="hidden"
                />
              </label>
            ) : (
              <input
                {...register("image_url")}
                placeholder="https://example.com/product.jpg"
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              />
            )}

            {imageUrl && (
              <div className="flex items-center gap-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={imageUrl}
                  alt="Preview"
                  className="h-12 w-12 rounded-md object-cover border border-border"
                />
                <button
                  type="button"
                  onClick={() => setValue("image_url", "")}
                  className="text-xs text-destructive hover:underline"
                >
                  Remove image
                </button>
              </div>
            )}
            {errors.image_url && (
              <p className="text-xs text-destructive">{errors.image_url.message}</p>
            )}
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium">Description</label>
            <textarea
              rows={2}
              {...register("description")}
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-md border border-border px-4 py-2 text-sm hover:bg-secondary"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || uploading}
              className="flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-50"
            >
              {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
              {editingProduct ? "Save Changes" : "Create Product"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}