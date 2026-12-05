export type UserRole = "admin" | "manager" | "cashier";
export type ProductCategory = "Beauty" | "Salon" | "Cyber" | "Other";
export type PaymentMethod = "Cash" | "M-Pesa" | "Card" | "Other";

export interface Profile {
  id: string;
  full_name: string;
  email: string;
  role: UserRole;
  is_active: boolean;
  created_at: string;
}

export interface Product {
  id: string;
  name: string;
  sku: string | null;
  category: ProductCategory;
  cost_price: number;
  selling_price: number; // Tax-inclusive
  stock_qty: number;
  low_stock_threshold: number;
  unit: string;
  image_url: string | null;
  description: string | null;
  is_service: boolean;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface CartItem {
  product: Product;
  qty: number;
  discount: number; // Flat discount per line item
}

export interface SaleItem {
  id: string;
  sale_id: string;
  product_id: string;
  product_name: string;
  qty: number;
  unit_price: number;
  discount: number;
  line_total: number;
}

export interface Sale {
  id: string;
  receipt_no: string;
  cashier_id: string;
  subtotal: number;
  discount: number;
  tax: number; // Extracted tax-inclusive portion
  total: number;
  payment_method: PaymentMethod;
  payment_ref: string | null;
  notes: string | null;
  created_at: string;
  cashier?: Pick<Profile, "full_name" | "email">;
  sale_items?: SaleItem[];
}

export interface ShopSettings {
  id: number;
  shop_name: string;
  shop_phone: string;
  shop_address: string;
  tax_rate: number;
  currency: string;
  receipt_footer: string;
}

export interface OfflineQueuedSale {
  localId?: number;
  tempReceiptNo: string;
  items: {
    product_id: string;
    product_name: string;
    qty: number;
    unit_price: number;
    discount: number;
    line_total: number;
  }[];
  subtotal: number;
  discount: number;
  tax: number;
  total: number;
  payment_method: PaymentMethod;
  payment_ref: string | null;
  notes: string | null;
  created_at: string;
  status: "pending" | "failed";
  error_message?: string;
}