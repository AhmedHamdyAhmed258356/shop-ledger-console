import { NextResponse, type NextRequest } from "next/server";
import { clearSession, getSession, saveSession } from "@/lib/session";

const API = process.env.API_BASE_URL ?? "https://shop-ledger-api-production.up.railway.app";

/**
 * The refresh lives here, in a route handler, for one reason: this is a place where a
 * cookie can be written. A Server Component render cannot set cookies, and doing it in
 * middleware put the signing and the request plumbing in a runtime where it kept failing.
 *
 * A render that gets a 401 from the API redirects here with ?next=<path>; this rotates the
 * refresh token, writes the new pair, and sends the browser back. If the refresh itself
 * fails, the session is cleared and the user lands on /login.
 */
export async function GET(request: NextRequest) {
  const requested = request.nextUrl.searchParams.get("next") ?? "/";
  const target = requested.startsWith("/") && !requested.startsWith("/api") ? requested : "/";

  const session = await getSession();
  if (!session) return NextResponse.redirect(new URL("/login", request.url));

  const response = await fetch(`${API}/api/auth/refresh`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ refreshToken: session.refreshToken }),
    cache: "no-store",
  }).catch(() => null);

  if (!response || !response.ok) {
    await clearSession();
    return NextResponse.redirect(new URL("/login", request.url));
  }

  const tokens = (await response.json()) as {
    accessToken: string;
    refreshToken: string;
    user?: typeof session.user;
  };

  await saveSession({
    accessToken: tokens.accessToken,
    refreshToken: tokens.refreshToken,
    user: tokens.user ?? session.user,
  });

  return NextResponse.redirect(new URL(target, request.url));
}
