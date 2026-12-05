"use client";

import { useMemo } from "react";
import Link from "next/link";
import {
  TrendingUp,
  Package,
  AlertTriangle,
  Receipt,
  ArrowRight,
  ShoppingCart,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { useSales } from "@/hooks/useSales";
import { useProducts } from "@/hooks/useProducts";
import { useSettings } from "@/hooks/useSettings";
import { formatDateTime, formatMoney } from "@/lib/format";

export default function DashboardPage() {
  const { sales, isLoading: salesLoading } = useSales();
  const { products, isLoading: productsLoading } = useProducts();
  const { settings } = useSettings();

  const stats = useMemo(() => {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const todaySales = sales.filter(
      (s) => new Date(s.created_at) >= startOfToday
    );
    const todayRevenue = todaySales.reduce((sum, s) => sum + Number(s.total), 0);

    const activeProducts = products.filter((p) => p.is_active);
    const totalStockValue = activeProducts
      .filter((p) => !p.is_service)
      .reduce((sum, p) => sum + p.stock_qty * p.selling_price, 0);

    const lowStockItems = activeProducts.filter(
      (p) => !p.is_service && p.stock_qty <= p.low_stock_threshold
    );

    // Aggregate top 6 products by revenue
    const productMap = new Map<string, { name: string; revenue: number; qty: number }>();
    sales.forEach((sale) => {
      sale.sale_items?.forEach((item) => {
        const current = productMap.get(item.product_name) ?? {
          name: item.product_name,
          revenue: 0,
          qty: 0,
        };
        current.revenue += Number(item.line_total);
        current.qty += item.qty;
        productMap.set(item.product_name, current);
      });
    });

    const topProducts = Array.from(productMap.values())
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 6)
      .map((p) => ({
        ...p,
        shortName: p.name.length > 16 ? `${p.name.slice(0, 16)}…` : p.name,
      }));

    return {
      todayRevenue,
      todayCount: todaySales.length,
      totalStockValue,
      lowStockItems,
      topProducts,
      recentSales: sales.slice(0, 6),
    };
  }, [sales, products]);

  const loading = salesLoading || productsLoading;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold">Dashboard</h1>
          <p className="text-sm text-muted-foreground">
            {settings.shop_name} — Live Overview
          </p>
        </div>

        <Link
          href="/pos"
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-90"
        >
          <ShoppingCart className="h-4 w-4" />
          Open POS Terminal
        </Link>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-border bg-card p-5">
          <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
            <span>Today&apos;s Sales</span>
            <TrendingUp className="h-4 w-4 text-primary" />
          </div>
          <p className="mt-2 text-2xl font-bold text-primary">
            {loading ? "—" : formatMoney(stats.todayRevenue, settings.currency)}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {stats.todayCount} transaction{stats.todayCount === 1 ? "" : "s"} today
          </p>
        </div>

        <div className="rounded-xl border border-border bg-card p-5">
          <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
            <span>Total Stock Value</span>
            <Package className="h-4 w-4 text-accent" />
          </div>
          <p className="mt-2 text-2xl font-bold">
            {loading ? "—" : formatMoney(stats.totalStockValue, settings.currency)}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Retail value of active inventory
          </p>
        </div>

        <div className="rounded-xl border border-border bg-card p-5">
          <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
            <span>Low-Stock Alerts</span>
            <AlertTriangle
              className={`h-4 w-4 ${
                stats.lowStockItems.length > 0 ? "text-destructive" : "text-muted-foreground"
              }`}
            />
          </div>
          <p
            className={`mt-2 text-2xl font-bold ${
              stats.lowStockItems.length > 0 ? "text-destructive" : ""
            }`}
          >
            {loading ? "—" : stats.lowStockItems.length}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Items at or below alert threshold
          </p>
        </div>

        <div className="rounded-xl border border-border bg-card p-5">
          <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
            <span>Total Recorded Sales</span>
            <Receipt className="h-4 w-4 text-primary" />
          </div>
          <p className="mt-2 text-2xl font-bold">{loading ? "—" : sales.length}</p>
          <p className="mt-1 text-xs text-muted-foreground">Latest 500 transactions</p>
        </div>
      </div>

      {/* Chart + Low Stock */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 rounded-xl border border-border bg-card p-5">
          <h2 className="mb-4 text-base font-bold">Top-Selling Products &amp; Services</h2>
          {stats.topProducts.length === 0 ? (
            <p className="py-16 text-center text-sm text-muted-foreground">
              Complete a sale in POS to see top-selling items.
            </p>
          ) : (
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stats.topProducts} margin={{ top: 5, right: 10, left: 0, bottom: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis
                    dataKey="shortName"
                    tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
                    angle={-15}
                    textAnchor="end"
                  />
                  <YAxis tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} />
                  <Tooltip
                    formatter={(value: number) => [formatMoney(value, settings.currency), "Revenue"]}
                    contentStyle={{
                      backgroundColor: "hsl(var(--card))",
                      borderColor: "hsl(var(--border))",
                      borderRadius: "8px",
                    }}
                  />
                  <Bar dataKey="revenue" fill="hsl(var(--primary))" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="rounded-xl border border-border bg-card p-5 flex flex-col">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-base font-bold">Low-Stock Alerts</h2>
            <Link href="/products" className="text-xs text-primary hover:underline">
              Manage
            </Link>
          </div>
          {stats.lowStockItems.length === 0 ? (
            <p className="my-auto py-8 text-center text-sm text-muted-foreground">
              All products are well stocked.
            </p>
          ) : (
            <ul className="divide-y divide-border text-sm">
              {stats.lowStockItems.slice(0, 6).map((item) => (
                <li key={item.id} className="flex items-center justify-between py-2.5">
                  <div className="min-w-0 pr-2">
                    <p className="truncate font-medium">{item.name}</p>
                    <p className="text-xs text-muted-foreground">{item.category}</p>
                  </div>
                  <span className="shrink-0 rounded-full bg-destructive/15 px-2.5 py-0.5 text-xs font-semibold text-destructive">
                    {item.stock_qty} {item.unit}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Recent Sales */}
      <div className="rounded-xl border border-border bg-card p-5">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-base font-bold">Recent Sales</h2>
          <Link
            href="/sales"
            className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
          >
            View All <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border text-xs uppercase text-muted-foreground">
              <tr>
                <th className="py-2 pr-4">Receipt</th>
                <th className="py-2 pr-4">Date</th>
                <th className="py-2 pr-4">Cashier</th>
                <th className="py-2 pr-4">Payment</th>
                <th className="py-2 text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {stats.recentSales.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-6 text-center text-muted-foreground">
                    No sales recorded yet.
                  </td>
                </tr>
              ) : (
                stats.recentSales.map((s) => (
                  <tr key={s.id}>
                    <td className="py-2.5 pr-4 font-mono text-xs font-medium">{s.receipt_no}</td>
                    <td className="py-2.5 pr-4 text-xs text-muted-foreground">
                      {formatDateTime(s.created_at)}
                    </td>
                    <td className="py-2.5 pr-4 text-xs">{s.cashier?.full_name ?? "Staff"}</td>
                    <td className="py-2.5 pr-4 text-xs">{s.payment_method}</td>
                    <td className="py-2.5 text-right font-semibold text-primary">
                      {formatMoney(s.total, settings.currency)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}