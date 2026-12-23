import { NextResponse, type NextRequest } from "next/server";

const COOKIE = "sl_session";
const API = process.env.API_BASE_URL ?? "https://shop-ledger-api-production.up.railway.app";

type Session = { accessToken: string; refreshToken: string; user: unknown };

function base64urlToJson<T>(value: string): T | null {
  try {
    // atob gives Latin-1, which mangles Arabic in the payload; decode the bytes as UTF-8.
    const binary = atob(value.replace(/-/g, "+").replace(/_/g, "/"));
    const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
    return JSON.parse(new TextDecoder().decode(bytes)) as T;
  } catch {
    return null;
  }
}

function jsonToBase64url(value: unknown): string {
  return btoa(JSON.stringify(value)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

async function sign(payload: string, secret: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(payload));
  return btoa(String.fromCharCode(...new Uint8Array(signature)))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

/** Seconds until the JWT expires, without verifying it — verification is the API's job. */
function expiresAt(token: string): number | null {
  const payload = token.split(".")[1];
  if (!payload) return null;
  const claims = base64urlToJson<{ exp?: number }>(payload);
  return claims?.exp ?? null;
}

export async function middleware(request: NextRequest) {
  const raw = request.cookies.get(COOKIE)?.value;
  if (!raw) return tagged(NextResponse.next(), "no-cookie");

  const [payload, signature] = raw.split(".");
  if (!payload || !signature) return NextResponse.next();

  const secret = process.env.SESSION_SECRET;
  if (!secret) return tagged(NextResponse.next(), "no-secret");

  // A cookie someone edited is dropped rather than trusted.
  if ((await sign(payload, secret)) !== signature) {
    const cleared = NextResponse.next();
    cleared.cookies.delete(COOKIE);
    return cleared;
  }

  const session = base64urlToJson<Session>(payload);
  if (!session) return NextResponse.next();

  const exp = expiresAt(session.accessToken);
  const stillFresh = exp !== null && exp * 1000 > Date.now() + 5_000;
  if (stillFresh) return tagged(NextResponse.next(), "fresh");

  // The access token is spent. Rotate it here, where the cookie can be written:
  // a Server Component render cannot set cookies, which is why this lives in middleware.
  const refreshed = await fetch(`${API}/api/auth/refresh`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ refreshToken: session.refreshToken }),
    cache: "no-store",
  }).catch(() => null);

  if (!refreshed || !refreshed.ok) {
    const cleared = NextResponse.next();
    cleared.cookies.delete(COOKIE);
    return cleared;
  }

  const tokens = (await refreshed.json()) as { accessToken: string; refreshToken: string; user?: unknown };
  const next = jsonToBase64url({
    accessToken: tokens.accessToken,
    refreshToken: tokens.refreshToken,
    user: tokens.user ?? session.user,
  });

  const value = `${next}.${await sign(next, secret)}`;

  // A render cannot see a cookie this response sets, and Next's request-mutation form
  // threw a 500 here. One redirect costs a round trip and is the version that works:
  // the browser re-requests with the rotated session and renders normally.
  const response = NextResponse.redirect(request.nextUrl);
  response.cookies.set(COOKIE, value, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
  return response;
}

/** A visible marker so one curl says whether middleware ran and which branch it took. */
function tagged(response: NextResponse, branch: string): NextResponse {
  response.headers.set("x-sl-middleware", branch);
  return response;
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico).*)"],
};
