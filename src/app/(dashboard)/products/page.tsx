"use client";

import { useMemo, useState } from "react";
import {
  Plus,
  Search,
  Upload,
  Pencil,
  Archive,
  RotateCcw,
  Trash2,
  AlertTriangle,
  Package,
} from "lucide-react";
import { useProducts } from "@/hooks/useProducts";
import { useAuth } from "@/hooks/useAuth";
import { formatMoney } from "@/lib/format";
import { ProductFormModal } from "@/components/products/ProductFormModal";
import { CsvImportModal } from "@/components/products/CsvImportModal";
import type { Product, ProductCategory } from "@/types";

export default function ProductsPage() {
  const { role } = useAuth();
  const {
    products,
    isLoading,
    createProduct,
    updateProduct,
    deleteProduct,
    bulkImportProducts,
    uploadProductImage,
  } = useProducts();

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<"All" | ProductCategory>("All");
  const [showArchived, setShowArchived] = useState(false);
  const [sortBy, setSortBy] = useState<"name" | "stock" | "price">("name");
  const [modalOpen, setModalOpen] = useState(false);
  const [csvOpen, setCsvOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);

  const canManage = role === "admin" || role === "manager";
  const isAdmin = role === "admin";

  const filtered = useMemo(() => {
    return products
      .filter((p) => (showArchived ? !p.is_active : p.is_active))
      .filter((p) => (category === "All" ? true : p.category === category))
      .filter((p) => {
        const q = search.toLowerCase();
        return (
          p.name.toLowerCase().includes(q) ||
          (p.sku?.toLowerCase().includes(q) ?? false)
        );
      })
      .sort((a, b) => {
        if (sortBy === "price") return b.selling_price - a.selling_price;
        if (sortBy === "stock") return a.stock_qty - b.stock_qty;
        return a.name.localeCompare(b.name);
      });
  }, [products, search, category, showArchived, sortBy]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold">Products &amp; Services</h1>
          <p className="text-sm text-muted-foreground">
            Manage Beauty inventory, Salon services, and Cyber rates
          </p>
        </div>

        {canManage && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setCsvOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-md border border-border bg-card px-3 py-2 text-sm font-medium hover:bg-secondary"
            >
              <Upload className="h-4 w-4" /> CSV Import
            </button>
            <button
              type="button"
              onClick={() => {
                setEditing(null);
                setModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-md bg-primary px-3.5 py-2 text-sm font-semibold text-primary-foreground hover:opacity-90"
            >
              <Plus className="h-4 w-4" /> Add Item
            </button>
          </div>
        )}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name or SKU..."
            className="w-full rounded-md border border-input bg-card pl-9 pr-3 py-2 text-sm"
          />
        </div>

        <select
          value={category}
          onChange={(e) => setCategory(e.target.value as "All" | ProductCategory)}
          className="rounded-md border border-input bg-card px-3 py-2 text-sm"
        >
          <option value="All">All Categories</option>
          <option value="Beauty">Beauty</option>
          <option value="Salon">Salon</option>
          <option value="Cyber">Cyber</option>
          <option value="Other">Other</option>
        </select>

        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as "name" | "stock" | "price")}
          className="rounded-md border border-input bg-card px-3 py-2 text-sm"
        >
          <option value="name">Sort: Name</option>
          <option value="stock">Sort: Lowest Stock</option>
          <option value="price">Sort: Highest Price</option>
        </select>

        <button
          type="button"
          onClick={() => setShowArchived((s) => !s)}
          className={`rounded-md border px-3 py-2 text-sm ${
            showArchived ? "border-accent text-accent" : "border-border text-muted-foreground"
          }`}
        >
          {showArchived ? "Showing Archived" : "Show Archived"}
        </button>
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-xl border border-border bg-card">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border bg-muted/40 text-xs uppercase text-muted-foreground">
            <tr>
              <th className="px-4 py-3">Item</th>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3">Price</th>
              <th className="px-4 py-3">Stock</th>
              {canManage && <th className="px-4 py-3 text-right">Actions</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {isLoading ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-muted-foreground">
                  Loading inventory...
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-muted-foreground">
                  No items found.
                </td>
              </tr>
            ) : (
              filtered.map((item) => {
                const isLow = !item.is_service && item.stock_qty <= item.low_stock_threshold;
                return (
                  <tr key={item.id} className="hover:bg-muted/20">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        {item.image_url ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={item.image_url}
                            alt={item.name}
                            className="h-10 w-10 rounded-md object-cover border border-border"
                          />
                        ) : (
                          <div className="flex h-10 w-10 items-center justify-center rounded-md bg-secondary text-muted-foreground">
                            <Package className="h-4 w-4" />
                          </div>
                        )}
                        <div>
                          <p className="font-medium">{item.name}</p>
                          <p className="text-xs text-muted-foreground">
                            {item.sku || "No SKU"} • per {item.unit}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className="rounded-full bg-secondary px-2.5 py-0.5 text-xs font-medium">
                        {item.category}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-medium">
                      {formatMoney(item.selling_price)}
                    </td>
                    <td className="px-4 py-3">
                      {item.is_service ? (
                        <span className="text-xs text-accent font-medium">Service</span>
                      ) : (
                        <span
                          className={`inline-flex items-center gap-1 text-xs font-semibold ${
                            isLow ? "text-destructive" : "text-foreground"
                          }`}
                        >
                          {isLow && <AlertTriangle className="h-3.5 w-3.5" />}
                          {item.stock_qty} {item.unit}
                        </span>
                      )}
                    </td>
                    {canManage && (
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setEditing(item);
                              setModalOpen(true);
                            }}
                            title="Edit"
                            className="rounded p-1.5 text-muted-foreground hover:bg-secondary hover:text-foreground"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              updateProduct.mutate({
                                id: item.id,
                                values: { is_active: !item.is_active },
                              })
                            }
                            title={item.is_active ? "Archive" : "Restore"}
                            className="rounded p-1.5 text-muted-foreground hover:bg-secondary hover:text-foreground"
                          >
                            {item.is_active ? (
                              <Archive className="h-4 w-4" />
                            ) : (
                              <RotateCcw className="h-4 w-4" />
                            )}
                          </button>
                          {isAdmin && (
                            <button
                              type="button"
                              onClick={() => {
                                if (confirm(`Delete "${item.name}" permanently?`)) {
                                  deleteProduct.mutate(item.id);
                                }
                              }}
                              title="Delete"
                              className="rounded p-1.5 text-muted-foreground hover:bg-destructive/15 hover:text-destructive"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    )}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <ProductFormModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        editingProduct={editing}
        onUploadImage={uploadProductImage}
        onSubmit={async (values) => {
          if (editing) {
            await updateProduct.mutateAsync({ id: editing.id, values });
          } else {
            await createProduct.mutateAsync(values);
          }
        }}
      />

      <CsvImportModal
        open={csvOpen}
        onClose={() => setCsvOpen(false)}
        onImport={async (rows) => {
          await bulkImportProducts.mutateAsync(rows);
        }}
      />
    </div>
  );
}