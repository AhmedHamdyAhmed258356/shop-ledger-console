"use server";

import { revalidatePath } from "next/cache";
import { api } from "@/lib/api";

export type ActionResult = { ok: boolean; message: string };

const reasons: Record<string, string> = {
  Purchase: "Purchase",
  Sale: "Sale",
  Adjustment: "Adjustment",
  Return: "Return",
};

export async function adjustStock(_previous: ActionResult | undefined, formData: FormData): Promise<ActionResult> {
  const productId = String(formData.get("productId") ?? "");
  const delta = Number(formData.get("delta") ?? 0);
  const reason = reasons[String(formData.get("reason") ?? "Adjustment")] ?? "Adjustment";
  const note = String(formData.get("note") ?? "").trim();

  if (!productId) return { ok: false, message: "منتج غير معروف." };
  if (!Number.isInteger(delta) || delta === 0) return { ok: false, message: "أدخل كمية موجبة أو سالبة، وليست صفراً." };

  const result = await api<{ id: string; stockQty: number }>(`/api/products/${productId}/stock`, {
    method: "POST",
    body: { delta, reason, note: note || null },
  });

  if (!result.ok) {
    if (result.status === 401) return { ok: false, message: "انتهت الجلسة. سجّل الدخول من جديد." };
    if (result.status === 400) return { ok: false, message: "الكمية غير مسموحة: لا يمكن أن يصبح المخزون أقل من صفر." };
    if (result.status === 409) return { ok: false, message: "المنتج تغيّر أثناء الحفظ. أعد المحاولة." };
    return { ok: false, message: "تعذّر تعديل المخزون." };
  }

  revalidatePath("/products");
  return { ok: true, message: `تم. المخزون الآن ${result.data.stockQty}.` };
}
