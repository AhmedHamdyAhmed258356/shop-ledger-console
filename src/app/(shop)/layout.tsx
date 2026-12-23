import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { signOut } from "@/app/login/actions";

const links = [
  { href: "/dashboard", label: "اللوحة" },
  { href: "/products", label: "المنتجات" },
  { href: "/invoices/new", label: "فاتورة جديدة" },
];

export default async function ShopLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session) redirect("/login");

  return (
    <div className="min-h-dvh">
      <header className="border-b border-line bg-card">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-4 px-4 py-3">
          <Link href="/dashboard" className="text-lg font-bold">
            دفتر المحل
          </Link>
          <span className="rounded-full bg-brand-soft px-3 py-1 text-xs font-medium text-brand">
            {session.user.shopName}
          </span>

          <nav className="flex items-center gap-1 text-sm">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="rounded-lg px-3 py-1.5 text-ink-soft transition hover:bg-brand-soft hover:text-brand"
              >
                {link.label}
              </Link>
            ))}
          </nav>

          <div className="ms-auto flex items-center gap-3 text-sm">
            <span className="text-ink-soft">{session.user.displayName}</span>
            <form action={signOut}>
              <button type="submit" className="rounded-lg border border-line px-3 py-1.5 transition hover:bg-paper">
                خروج
              </button>
            </form>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6">{children}</main>
    </div>
  );
}
