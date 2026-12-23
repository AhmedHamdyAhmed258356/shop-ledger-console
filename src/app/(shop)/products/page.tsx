import Link from "next/link";
import { api } from "@/lib/api";
import type { Paged, Product } from "@/lib/types";
import { formatMoney, formatQuantity } from "@/lib/format";
import { StockAdjust } from "./stock-adjust";

type Search = { search?: string; page?: string; sort?: string; lowStockOnly?: string };

const sorts = [
  { value: "name", label: "الاسم" },
  { value: "price", label: "السعر" },
  { value: "stock", label: "المخزون" },
  { value: "newest", label: "الأحدث" },
];

export default async function ProductsPage({ searchParams }: { searchParams: Promise<Search> }) {
  const params = await searchParams;
  const search = params.search?.trim() ?? "";
  const page = Number(params.page ?? 1) || 1;
  const sort = params.sort ?? "name";
  const lowStockOnly = params.lowStockOnly === "true";

  const query = new URLSearchParams({ page: String(page), pageSize: "20", sort });
  if (search) query.set("search", search);
  if (lowStockOnly) query.set("lowStockOnly", "true");

  const result = await api<Paged<Product>>(`/api/products?${query.toString()}`);

  if (!result.ok && result.status === 401) {
    return (
      <p className="rounded-xl border border-line bg-card p-6 text-sm">
        انتهت الجلسة. <Link href="/login" className="text-brand underline">سجّل الدخول من جديد</Link>.
      </p>
    );
  }

  if (!result.ok) {
    return <p className="rounded-xl border border-line bg-card p-6 text-sm text-danger">تعذّر تحميل المنتجات.</p>;
  }

  const { items, total, pageSize } = result.data;
  const pages = Math.max(1, Math.ceil(total / pageSize));

  const pageHref = (next: number) => {
    const nextQuery = new URLSearchParams(query);
    nextQuery.set("page", String(next));
    return `/products?${nextQuery.toString()}`;
  };

  return (
    <section>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">المنتجات</h1>
          <p className="mt-1 text-sm text-ink-soft">
            {formatQuantity(total)} منتج{lowStockOnly ? " تحت حد إعادة الطلب" : ""}
          </p>
        </div>

        <form className="flex flex-wrap items-center gap-2" action="/products">
          <input
            name="search"
            defaultValue={search}
            placeholder="ابحث بالاسم أو الكود"
            className="w-56 rounded-lg border border-line bg-card px-3 py-2 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
          />
          <select
            name="sort"
            defaultValue={sort}
            className="rounded-lg border border-line bg-card px-2 py-2 text-sm"
            aria-label="ترتيب"
          >
            {sorts.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <label className="flex items-center gap-2 rounded-lg border border-line bg-card px-3 py-2 text-sm">
            <input type="checkbox" name="lowStockOnly" value="true" defaultChecked={lowStockOnly} />
            تحت الحد
          </label>
          <button type="submit" className="rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white">
            تصفية
          </button>
        </form>
      </div>

      <div className="mt-5 overflow-x-auto rounded-xl border border-line bg-card">
        <table className="w-full text-sm">
          <thead className="bg-paper text-ink-soft">
            <tr>
              <th className="px-4 py-3 text-start font-medium">الكود</th>
              <th className="px-4 py-3 text-start font-medium">المنتج</th>
              <th className="px-4 py-3 text-start font-medium">الوحدة</th>
              <th className="px-4 py-3 text-end font-medium">سعر البيع</th>
              <th className="px-4 py-3 text-end font-medium">المخزون</th>
              <th className="px-4 py-3 text-start font-medium">الحالة</th>
              <th className="px-4 py-3 text-start font-medium">إجراء</th>
            </tr>
          </thead>
          <tbody>
            {items.map((product) => {
              const low = product.stockQty <= product.reorderLevel;
              return (
                <tr key={product.id} className="border-t border-line">
                  <td className="px-4 py-3 font-mono text-xs text-ink-soft" dir="ltr">{product.sku}</td>
                  <td className="px-4 py-3">
                    <span className="font-medium">{product.nameAr}</span>
                    {product.nameEn ? (
                      <span className="block text-xs text-ink-soft" dir="ltr">{product.nameEn}</span>
                    ) : null}
                  </td>
                  <td className="px-4 py-3 text-ink-soft">{product.unit}</td>
                  <td className="px-4 py-3 text-end">{formatMoney(product.salePrice)}</td>
                  <td className={`px-4 py-3 text-end ${low ? "font-semibold text-warn" : ""}`}>
                    {formatQuantity(product.stockQty)}
                  </td>
                  <td className="px-4 py-3">
                    {low ? (
                      <span className="rounded-full bg-amber-50 px-2 py-0.5 text-xs text-warn">تحت الحد</span>
                    ) : (
                      <span className="rounded-full bg-brand-soft px-2 py-0.5 text-xs text-brand">متوفر</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <StockAdjust productId={product.id} sku={product.sku} />
                  </td>
                </tr>
              );
            })}
            {items.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-10 text-center text-ink-soft">
                  لا توجد منتجات مطابقة.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>

      <div className="mt-4 flex items-center justify-between text-sm">
        <span className="text-ink-soft">
          صفحة {formatQuantity(page)} من {formatQuantity(pages)}
        </span>
        <div className="flex gap-2">
          {page > 1 ? (
            <Link href={pageHref(page - 1)} className="rounded-lg border border-line bg-card px-3 py-1.5">
              السابق
            </Link>
          ) : null}
          {page < pages ? (
            <Link href={pageHref(page + 1)} className="rounded-lg border border-line bg-card px-3 py-1.5">
              التالي
            </Link>
          ) : null}
        </div>
      </div>
    </section>
  );
}
