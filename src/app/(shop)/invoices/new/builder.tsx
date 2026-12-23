"use client";

import { useActionState, useMemo, useState } from "react";
import { createInvoice, type CreateResult } from "./actions";
import { formatMoney } from "@/lib/format";
import type { Customer, Product } from "@/lib/types";

type Line = { productId: string; quantity: number; unitPrice: number | null };

export function InvoiceBuilder({
  products,
  customers,
  idempotencyKey,
}: {
  products: Product[];
  customers: Customer[];
  idempotencyKey: string;
}) {
  const [lines, setLines] = useState<Line[]>([]);
  const [discount, setDiscount] = useState(0);
  const [result, action, pending] = useActionState<CreateResult | undefined, FormData>(createInvoice, undefined);

  const byId = useMemo(() => new Map(products.map((product) => [product.id, product])), [products]);

  const subtotal = lines.reduce((sum, line) => {
    const product = byId.get(line.productId);
    const price = line.unitPrice ?? product?.salePrice ?? 0;
    return sum + Math.round(line.quantity * price * 100) / 100;
  }, 0);
  const total = Math.max(0, Math.round((subtotal - discount) * 100) / 100);

  function addLine() {
    const first = products[0];
    if (!first) return;
    setLines((current) => [...current, { productId: first.id, quantity: 1, unitPrice: null }]);
  }

  function update(index: number, patch: Partial<Line>) {
    setLines((current) => current.map((line, i) => (i === index ? { ...line, ...patch } : line)));
  }

  function remove(index: number) {
    setLines((current) => current.filter((_, i) => i !== index));
  }

  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="lines" value={JSON.stringify(lines)} />
      <input type="hidden" name="idempotencyKey" value={idempotencyKey} />

      <div className="rounded-xl border border-line bg-card p-4">
        <label className="block text-sm font-medium" htmlFor="customerId">
          العميل
        </label>
        <select
          id="customerId"
          name="customerId"
          className="mt-1 w-full max-w-sm rounded-lg border border-line bg-card px-3 py-2 text-sm"
        >
          <option value="">بدون عميل (بيع نقدي)</option>
          {customers.map((customer) => (
            <option key={customer.id} value={customer.id}>
              {customer.name} — {customer.phone}
            </option>
          ))}
        </select>
      </div>

      <div className="rounded-xl border border-line bg-card">
        <div className="flex items-center justify-between border-b border-line px-4 py-3">
          <h2 className="font-semibold">البنود</h2>
          <button
            type="button"
            onClick={addLine}
            className="rounded-lg border border-line px-3 py-1.5 text-sm transition hover:bg-paper"
          >
            إضافة بند
          </button>
        </div>

        <div className="divide-y divide-line">
          {lines.length === 0 ? (
            <p className="px-4 py-8 text-center text-sm text-ink-soft">لم تُضف بنوداً بعد.</p>
          ) : null}

          {lines.map((line, index) => {
            const product = byId.get(line.productId);
            const price = line.unitPrice ?? product?.salePrice ?? 0;
            return (
              <div key={index} className="grid grid-cols-1 gap-3 px-4 py-3 sm:grid-cols-[1fr_7rem_8rem_6rem_auto] sm:items-end">
                <div>
                  <label className="block text-xs text-ink-soft" htmlFor={`product-${index}`}>
                    المنتج
                  </label>
                  <select
                    id={`product-${index}`}
                    value={line.productId}
                    onChange={(event) => update(index, { productId: event.target.value })}
                    className="mt-1 w-full rounded-lg border border-line bg-card px-2 py-1.5 text-sm"
                  >
                    {products.map((option) => (
                      <option key={option.id} value={option.id}>
                        {option.nameAr} — {option.sku} ({option.stockQty})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs text-ink-soft" htmlFor={`qty-${index}`}>
                    الكمية
                  </label>
                  <input
                    id={`qty-${index}`}
                    type="number"
                    min={1}
                    step={1}
                    dir="ltr"
                    value={line.quantity}
                    onChange={(event) => update(index, { quantity: Number(event.target.value) })}
                    className="mt-1 w-full rounded-lg border border-line px-2 py-1.5 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs text-ink-soft" htmlFor={`price-${index}`}>
                    سعر الوحدة
                  </label>
                  <input
                    id={`price-${index}`}
                    type="number"
                    min={0}
                    step="0.01"
                    dir="ltr"
                    value={price}
                    onChange={(event) => update(index, { unitPrice: Number(event.target.value) })}
                    className="mt-1 w-full rounded-lg border border-line px-2 py-1.5 text-sm"
                  />
                </div>

                <p className="text-sm font-medium sm:text-end">{formatMoney(Math.round(line.quantity * price * 100) / 100)}</p>

                <button
                  type="button"
                  onClick={() => remove(index)}
                  className="justify-self-start rounded-lg border border-line px-2 py-1.5 text-xs text-danger transition hover:bg-paper"
                >
                  حذف
                </button>
              </div>
            );
          })}
        </div>
      </div>

      <div className="rounded-xl border border-line bg-card p-4">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <label className="block text-sm font-medium" htmlFor="discount">
              الخصم
            </label>
            <input
              id="discount"
              name="discount"
              type="number"
              min={0}
              step="0.01"
              dir="ltr"
              value={discount}
              onChange={(event) => setDiscount(Number(event.target.value) || 0)}
              className="mt-1 w-32 rounded-lg border border-line px-2 py-1.5 text-sm"
            />
          </div>

          <dl className="text-sm">
            <div className="flex justify-between gap-8">
              <dt className="text-ink-soft">الإجمالي قبل الخصم</dt>
              <dd>{formatMoney(subtotal)}</dd>
            </div>
            <div className="mt-1 flex justify-between gap-8 text-base font-semibold">
              <dt>الإجمالي</dt>
              <dd>{formatMoney(total)}</dd>
            </div>
            <p className="mt-1 text-xs text-ink-soft">الإجمالي النهائي يُحسب على السيرفر عند الحفظ.</p>
          </dl>
        </div>

        <button
          type="submit"
          disabled={pending || lines.length === 0}
          className="mt-4 rounded-lg bg-brand px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
        >
          {pending ? "جارٍ الإصدار…" : "إصدار الفاتورة"}
        </button>

        {result ? (
          result.ok ? (
            <p role="status" className="mt-3 rounded-lg bg-brand-soft px-3 py-2 text-sm text-brand">
              صدرت الفاتورة رقم {result.number} بإجمالي {formatMoney(result.total)} — الحالة: {result.status}
            </p>
          ) : (
            <p role="alert" className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-danger">
              {result.message}
            </p>
          )
        ) : null}
      </div>
    </form>
  );
}
