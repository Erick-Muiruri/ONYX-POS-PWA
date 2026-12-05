import { jsPDF } from "jspdf";
import { formatDateTime, formatMoney } from "@/lib/format";
import type { PaymentMethod, ShopSettings } from "@/types";

export interface ReceiptData {
  receiptNo: string;
  createdAt: string;
  cashierName: string;
  items: {
    name: string;
    qty: number;
    unitPrice: number;
    discount: number;
    lineTotal: number;
  }[];
  subtotal: number;
  discount: number;
  tax: number;
  total: number;
  paymentMethod: PaymentMethod;
  paymentRef?: string | null;
  isOffline?: boolean;
}

/** Plain-text receipt formatted cleanly for WhatsApp & SMS */
export function buildTextReceipt(receipt: ReceiptData, settings: ShopSettings): string {
  const c = settings.currency;
  const lines: string[] = [
    `*${settings.shop_name}*`,
    ...(settings.shop_address ? [settings.shop_address] : []),
    ...(settings.shop_phone ? [`Tel: ${settings.shop_phone}`] : []),
    "--------------------------------",
    `Receipt: ${receipt.receiptNo}`,
    `Date: ${formatDateTime(receipt.createdAt)}`,
    `Cashier: ${receipt.cashierName}`,
    "--------------------------------",
    ...receipt.items.map(
      (i) =>
        `${i.name}\n  ${i.qty} x ${formatMoney(i.unitPrice, c)}${
          i.discount > 0 ? ` (-${formatMoney(i.discount, c)})` : ""
        } = ${formatMoney(i.lineTotal, c)}`
    ),
    "--------------------------------",
    `Subtotal: ${formatMoney(receipt.subtotal, c)}`,
    ...(receipt.discount > 0 ? [`Discount: -${formatMoney(receipt.discount, c)}`] : []),
    ...(receipt.tax > 0 ? [`Incl. Tax (${settings.tax_rate}%): ${formatMoney(receipt.tax, c)}`] : []),
    `*TOTAL: ${formatMoney(receipt.total, c)}*`,
    `Paid via: ${receipt.paymentMethod}${receipt.paymentRef ? ` (${receipt.paymentRef})` : ""}`,
    "--------------------------------",
    settings.receipt_footer,
  ];

  return lines.join("\n");
}

/** Generates and downloads a compact 80mm-style PDF receipt */
export function downloadReceiptPdf(receipt: ReceiptData, settings: ShopSettings) {
  const c = settings.currency;
  const height = Math.max(120, 85 + receipt.items.length * 10);
  const doc = new jsPDF({ unit: "mm", format: [80, height] });

  let y = 10;
  const left = 5;
  const right = 75;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.text(settings.shop_name, 40, y, { align: "center" });
  y += 5;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  if (settings.shop_address) {
    doc.text(settings.shop_address, 40, y, { align: "center" });
    y += 4;
  }
  if (settings.shop_phone) {
    doc.text(`Tel: ${settings.shop_phone}`, 40, y, { align: "center" });
    y += 4;
  }

  doc.line(left, y, right, y);
  y += 5;

  doc.text(`Receipt: ${receipt.receiptNo}`, left, y);
  y += 4;
  doc.text(`Date: ${formatDateTime(receipt.createdAt)}`, left, y);
  y += 4;
  doc.text(`Cashier: ${receipt.cashierName}`, left, y);
  y += 4;

  doc.line(left, y, right, y);
  y += 5;

  receipt.items.forEach((item) => {
    doc.setFont("helvetica", "bold");
    doc.text(item.name.slice(0, 34), left, y);
    y += 4;
    doc.setFont("helvetica", "normal");
    doc.text(`${item.qty} x ${formatMoney(item.unitPrice, c)}`, left, y);
    doc.text(formatMoney(item.lineTotal, c), right, y, { align: "right" });
    y += 5;
  });

  doc.line(left, y, right, y);
  y += 5;

  doc.text("Subtotal:", left, y);
  doc.text(formatMoney(receipt.subtotal, c), right, y, { align: "right" });
  y += 4;

  if (receipt.discount > 0) {
    doc.text("Discount:", left, y);
    doc.text(`-${formatMoney(receipt.discount, c)}`, right, y, { align: "right" });
    y += 4;
  }

  if (receipt.tax > 0) {
    doc.text(`Incl. Tax (${settings.tax_rate}%):`, left, y);
    doc.text(formatMoney(receipt.tax, c), right, y, { align: "right" });
    y += 4;
  }

  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.text("TOTAL:", left, y);
  doc.text(formatMoney(receipt.total, c), right, y, { align: "right" });
  y += 5;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.text(
    `Paid: ${receipt.paymentMethod}${receipt.paymentRef ? ` (${receipt.paymentRef})` : ""}`,
    left,
    y
  );
  y += 6;

  doc.text(settings.receipt_footer, 40, y, { align: "center", maxWidth: 68 });
  doc.save(`${receipt.receiptNo}.pdf`);
}