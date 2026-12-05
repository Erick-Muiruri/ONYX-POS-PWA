import { z } from "zod";

export const productSchema = z.object({
  name: z.string().min(2, "Product or service name is required"),
  sku: z.string().trim().optional().nullable(),
  category: z.enum(["Beauty", "Salon", "Cyber", "Other"]),
  cost_price: z.coerce.number().min(0, "Cost price cannot be negative"),
  selling_price: z.coerce.number().min(0, "Selling price cannot be negative"),
  stock_qty: z.coerce.number().int().min(0, "Stock cannot be negative"),
  low_stock_threshold: z.coerce.number().int().min(0, "Threshold cannot be negative"),
  unit: z.string().min(1, "Unit is required (e.g. pcs, ml, session, hour)"),
  image_url: z
    .string()
    .trim()
    .refine(
      (val) => !val || val.startsWith("http://") || val.startsWith("https://"),
      "Must be a valid http(s) URL"
    )
    .optional()
    .nullable(),
  description: z.string().trim().optional().nullable(),
  is_service: z.boolean().default(false),
  is_active: z.boolean().default(true),
});

export type ProductFormValues = z.infer<typeof productSchema>;