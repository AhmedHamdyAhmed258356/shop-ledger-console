"use client";

import { useActionState } from "react";
import { adjustStock, type ActionResult } from "@/app/actions";

const reasonOptions = [
  { value: "Purchase", label: "شراء" },
  { value: "Sale", label: "بيع" },
  { value: "Adjustment", label: "جرد" },
  { value: "Return", label: "مرتجع" },
];

export function StockAdjust({ productId, sku }: { productId: string; sku: string }) {
  const [result, action, pending] = useActionState<ActionResult | undefined, FormData>(adjustStock, undefined);

  return (
    <details className="group">
      <summary className="cursor-pointer list-none rounded-lg border border-line px-2 py-1 text-xs text-ink-soft transition hover:bg-paper">
        تعديل المخزون
      </summary>

      <form action={action} className="mt-2 w-56 rounded-xl border border-line bg-card p-3 shadow-sm">
        <input type="hidden" name="productId" value={productId} />
        <p className="mb-2 text-xs text-ink-soft">
          الصنف <span dir="ltr" className="font-mono">{sku}</span>
        </p>

        <label className="block text-xs font-medium" htmlFor={`delta-${productId}`}>
          الكمية (+ أو −)
        </label>
        <input
          id={`delta-${productId}`}
          name="delta"
          type="number"
          step="1"
          required
          dir="ltr"
          className="mt-1 w-full rounded-lg border border-line px-2 py-1.5 text-sm outline-none focus:border-brand"
        />

        <label className="mt-2 block text-xs font-medium" htmlFor={`reason-${productId}`}>
          السبب
        </label>
        <select
          id={`reason-${productId}`}
          name="reason"
          className="mt-1 w-full rounded-lg border border-line bg-card px-2 py-1.5 text-sm"
        >
          {reasonOptions.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>

        <label className="mt-2 block text-xs font-medium" htmlFor={`note-${productId}`}>
          ملاحظة
        </label>
        <input
          id={`note-${productId}`}
          name="note"
          className="mt-1 w-full rounded-lg border border-line px-2 py-1.5 text-sm outline-none focus:border-brand"
        />

        <button
          type="submit"
          disabled={pending}
          className="mt-3 w-full rounded-lg bg-brand px-3 py-1.5 text-sm font-semibold text-white disabled:opacity-60"
        >
          {pending ? "جارٍ الحفظ…" : "حفظ"}
        </button>

        {result ? (
          <p className={`mt-2 text-xs ${result.ok ? "text-brand" : "text-danger"}`} role="status">
            {result.message}
          </p>
        ) : null}
      </form>
    </details>
  );
}
