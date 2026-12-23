"use server";

import { redirect } from "next/navigation";
import { saveSession, clearSession } from "@/lib/session";

const apiBase = process.env.API_BASE_URL ?? "https://shop-ledger-api-production.up.railway.app";

export async function signIn(_previous: string | undefined, formData: FormData): Promise<string | undefined> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  if (!email || !password) return "أدخل البريد وكلمة المرور.";

  const response = await fetch(`${apiBase}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
    cache: "no-store",
  });

  if (response.status === 429) return "محاولات كثيرة. انتظر دقيقة ثم حاول مرة أخرى.";
  if (!response.ok) return "البريد أو كلمة المرور غير صحيحة.";

  const payload = (await response.json()) as {
    accessToken: string;
    refreshToken: string;
    user: { id: string; email: string; displayName: string; shopId: string; shopName: string; role: string };
  };

  await saveSession({
    accessToken: payload.accessToken,
    refreshToken: payload.refreshToken,
    user: payload.user,
  });

  redirect("/products");
}

export async function signOut(): Promise<void> {
  await clearSession();
  redirect("/login");
}
