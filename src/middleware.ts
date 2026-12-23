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

  // Refresh no longer happens here. It moved to /session/refresh, a route handler, because
  // this runtime kept throwing on the refresh branch and a route handler can write cookies
  // without any of that plumbing. Middleware keeps one job: drop a cookie that was edited.
  const exp = expiresAt(session.accessToken);
  const stillFresh = exp !== null && exp * 1000 > Date.now() + 5_000;
  return tagged(NextResponse.next(), stillFresh ? "fresh" : "expired-pass-through");
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico).*)"],
};
