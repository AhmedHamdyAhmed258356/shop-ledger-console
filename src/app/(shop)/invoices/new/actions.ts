"use server";

import { randomUUID } from "node:crypto";
import { api } from "@/lib/api";
import type { Invoice } from "@/lib/types";

export type CreateResult =
  | { ok: true; number: number; total: number; status: string }
  | { ok: false; message: string };

type Line = { productId: string; quantity: number; unitPrice: number | null };

export async function createInvoice(_previous: CreateResult | undefined, formData: FormData): Promise<CreateResult> {
  const customerId = String(formData.get("customerId") ?? "");
  const discount = Number(formData.get("discount") ?? 0) || 0;
  const rawLines = String(formData.get("lines") ?? "[]");

  let parsed: Line[];
  try {
    parsed = JSON.parse(rawLines) as Line[];
  } catch {
    return { ok: false, message: "تعذّر قراءة بنود الفاتورة." };
  }

  const lines = parsed
    .filter((line) => line.productId && line.quantity > 0)
    .map((line) => ({ productId: line.productId, quantity: line.quantity, unitPrice: line.unitPrice }));

  if (lines.length === 0) return { ok: false, message: "أضف بنداً واحداً على الأقل." };

  // The key makes a double submit return the same invoice instead of creating a second one.
  const idempotencyKey = String(formData.get("idempotencyKey") ?? "") || randomUUID();

  const result = await api<Invoice>("/api/invoices", {
    method: "POST",
    body: { customerId: customerId || null, lines, discount, issueImmediately: true },
    headers: { "Idempotency-Key": idempotencyKey },
  });

  if (!result.ok) {
    if (result.status === 401) return { ok: false, message: "انتهت الجلسة. سجّل الدخول من جديد." };
    if (result.status === 400) return { ok: false, message: "البيانات غير صحيحة: تحقّق من الكميات والأسعار." };
    if (result.status === 409) return { ok: false, message: "الكمية غير متوفرة في المخزون، أو أن المنتج تغيّر. أعد المحاولة." };
    return { ok: false, message: "تعذّر إنشاء الفاتورة." };
  }

  return { ok: true, number: result.data.number, total: result.data.total, status: result.data.status };
}
