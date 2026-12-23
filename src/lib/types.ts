export type Paged<T> = { items: T[]; page: number; pageSize: number; total: number };

export type Product = {
  id: string;
  sku: string;
  nameAr: string;
  nameEn: string | null;
  unit: string;
  costPrice: number;
  salePrice: number;
  stockQty: number;
  reorderLevel: number;
  isActive: boolean;
};

export type Customer = { id: string; name: string; phone: string; isActive: boolean };

export type InvoiceLine = {
  productId: string;
  description: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
};

export type Invoice = {
  id: string;
  number: number;
  status: "Draft" | "Issued" | "PartiallyPaid" | "Paid" | "Voided";
  customerId: string | null;
  customerName: string | null;
  subtotal: number;
  discount: number;
  total: number;
  paidAmount: number;
  issuedAt: string | null;
  lines: InvoiceLine[];
};

export const statusLabels: Record<Invoice["status"], string> = {
  Draft: "مسودة",
  Issued: "صادرة",
  PartiallyPaid: "مدفوعة جزئياً",
  Paid: "مدفوعة",
  Voided: "ملغاة",
};
