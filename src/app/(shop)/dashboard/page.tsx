import Link from "next/link";
import { api } from "@/lib/api";
import type { Invoice, Paged, Product } from "@/lib/types";
import { cairoDayWindow, formatMoney, formatQuantity, formatDateTime } from "@/lib/format";
import { statusLabels } from "@/lib/types";

export default async function DashboardPage() {
  const { from, to } = cairoDayWindow();

  const [invoices, lowStock] = await Promise.all([
    api<Paged<Invoice>>(`/api/invoices?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}&pageSize=100`),
    api<Paged<Product>>("/api/products?lowStockOnly=true&pageSize=5&sort=stock"),
  ]);

  if (!invoices.ok || !lowStock.ok) {
    return <p className="rounded-xl border border-line bg-card p-6 text-sm text-danger">تعذّر تحميل أرقام اليوم.</p>;
  }

  const live = invoices.data.items.filter((invoice) => invoice.status !== "Voided");
  const sales = live.reduce((sum, invoice) => sum + invoice.total, 0);
  const collected = live.reduce((sum, invoice) => sum + invoice.paidAmount, 0);
  const unpaid = Math.round((sales - collected) * 100) / 100;

  const cards = [
    { label: "مبيعات اليوم", value: formatMoney(sales) },
    { label: "عدد الفواتير", value: formatQuantity(live.length) },
    { label: "المحصّل", value: formatMoney(collected) },
    { label: "غير محصّل", value: formatMoney(unpaid) },
  ];

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">لوحة اليوم</h1>
          <p className="mt-1 text-sm text-ink-soft">أرقام اليوم الحالي بتوقيت القاهرة، من الفواتير المسجّلة فعلاً.</p>
        </div>
        <Link href="/invoices/new" className="rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white">
          فاتورة جديدة
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {cards.map((card) => (
          <div key={card.label} className="rounded-xl border border-line bg-card p-4">
            <p className="text-xs text-ink-soft">{card.label}</p>
            <p className="mt-1 text-xl font-semibold">{card.value}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-line bg-card">
          <h2 className="border-b border-line px-4 py-3 font-semibold">آخر فواتير اليوم</h2>
          <ul className="divide-y divide-line text-sm">
            {invoices.data.items.slice(0, 6).map((invoice) => (
              <li key={invoice.id} className="flex items-center justify-between gap-3 px-4 py-3">
                <div>
                  <p className="font-medium">فاتورة {invoice.number}</p>
                  <p className="text-xs text-ink-soft">
                    {invoice.customerName ?? "بيع نقدي"}
                    {invoice.issuedAt ? ` — ${formatDateTime(invoice.issuedAt)}` : ""}
                  </p>
                </div>
                <div className="text-end">
                  <p>{formatMoney(invoice.total)}</p>
                  <p className="text-xs text-ink-soft">{statusLabels[invoice.status]}</p>
                </div>
              </li>
            ))}
            {invoices.data.items.length === 0 ? (
              <li className="px-4 py-8 text-center text-ink-soft">لا فواتير اليوم بعد.</li>
            ) : null}
          </ul>
        </div>

        <div className="rounded-xl border border-line bg-card">
          <h2 className="border-b border-line px-4 py-3 font-semibold">أقل الأصناف مخزوناً</h2>
          <ul className="divide-y divide-line text-sm">
            {lowStock.data.items.map((product) => (
              <li key={product.id} className="flex items-center justify-between gap-3 px-4 py-3">
                <div>
                  <p className="font-medium">{product.nameAr}</p>
                  <p className="text-xs text-ink-soft" dir="ltr">{product.sku}</p>
                </div>
                <p className={product.stockQty === 0 ? "font-semibold text-danger" : "font-semibold text-warn"}>
                  {formatQuantity(product.stockQty)} {product.unit}
                </p>
              </li>
            ))}
            {lowStock.data.items.length === 0 ? (
              <li className="px-4 py-8 text-center text-ink-soft">كل الأصناف فوق حد إعادة الطلب.</li>
            ) : null}
          </ul>
        </div>
      </div>
    </section>
  );
}
