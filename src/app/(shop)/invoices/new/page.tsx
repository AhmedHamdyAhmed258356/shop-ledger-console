import { randomUUID } from "node:crypto";
import { api } from "@/lib/api";
import type { Customer, Paged, Product } from "@/lib/types";
import { InvoiceBuilder } from "./builder";

export default async function NewInvoicePage() {
  const [products, customers] = await Promise.all([
    api<Paged<Product>>("/api/products?pageSize=100&sort=name"),
    api<Paged<Customer>>("/api/customers?pageSize=100"),
  ]);

  if (!products.ok || !customers.ok) {
    return <p className="rounded-xl border border-line bg-card p-6 text-sm text-danger">تعذّر تحميل بيانات الفاتورة.</p>;
  }

  return (
    <section>
      <h1 className="text-2xl font-bold">فاتورة جديدة</h1>
      <p className="mt-1 mb-5 text-sm text-ink-soft">اختر العميل والبنود، والإجمالي يُحسب ويُحفظ على السيرفر.</p>
      <InvoiceBuilder
        products={products.data.items}
        customers={customers.data.items}
        idempotencyKey={randomUUID()}
      />
    </section>
  );
}
