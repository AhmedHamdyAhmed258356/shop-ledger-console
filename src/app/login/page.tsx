"use client";

import { useActionState } from "react";
import { signIn } from "./actions";

export default function LoginPage() {
  const [error, action, pending] = useActionState(signIn, undefined);

  return (
    <main className="min-h-dvh grid place-items-center px-4">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-bold tracking-tight">دفتر المحل</h1>
          <p className="mt-2 text-sm text-ink-soft">سجّل الدخول لمتابعة المخزون والفواتير.</p>
        </div>

        <form action={action} className="rounded-xl border border-line bg-card p-6 shadow-sm">
          <label className="block text-sm font-medium" htmlFor="email">
            البريد الإلكتروني
          </label>
          <input
            id="email"
            name="email"
            type="email"
            dir="ltr"
            autoComplete="username"
            defaultValue="demo@shopledger.dev"
            className="mt-1 w-full rounded-lg border border-line px-3 py-2 text-left outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
            required
          />

          <label className="mt-4 block text-sm font-medium" htmlFor="password">
            كلمة المرور
          </label>
          <input
            id="password"
            name="password"
            type="password"
            dir="ltr"
            autoComplete="current-password"
            defaultValue="Demo@12345"
            className="mt-1 w-full rounded-lg border border-line px-3 py-2 text-left outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
            required
          />

          {error ? (
            <p role="alert" className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-danger">
              {error}
            </p>
          ) : null}

          <button
            type="submit"
            disabled={pending}
            className="mt-6 w-full rounded-lg bg-brand px-4 py-2.5 font-semibold text-white transition hover:opacity-90 disabled:opacity-60"
          >
            {pending ? "جارٍ الدخول…" : "دخول"}
          </button>

          <p className="mt-4 text-center text-xs text-ink-soft">
            حساب تجريبي جاهز: <span dir="ltr">demo@shopledger.dev</span> — كلمة المرور <span dir="ltr">Demo@12345</span>
          </p>
        </form>
      </div>
    </main>
  );
}
