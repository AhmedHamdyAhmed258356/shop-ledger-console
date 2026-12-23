import "server-only";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";

export type ApiResult<T> = { ok: true; data: T } | { ok: false; status: number; problem?: unknown };

type CallOptions = {
  method?: "GET" | "POST" | "PUT" | "DELETE";
  body?: unknown;
  headers?: Record<string, string>;
};

function baseUrl(): string {
  return process.env.API_BASE_URL ?? "https://shop-ledger-api-production.up.railway.app";
}

/**
 * The one place the app talks to the API.
 *
 * Refreshing happens in middleware, before the render, because a Server Component cannot
 * write cookies and a rotated refresh token has to be stored somewhere. By the time a call
 * reaches here the access token is fresh, so a 401 means the session is genuinely dead and
 * the caller sends the user to /login rather than retrying into a loop.
 */
export async function api<T>(path: string, options: CallOptions = {}): Promise<ApiResult<T>> {
  const session = await getSession();
  if (!session) return { ok: false, status: 401 };

  const headers: Record<string, string> = { "Content-Type": "application/json", ...options.headers };
  headers.Authorization = `Bearer ${session.accessToken}`;

  const response = await fetch(`${baseUrl()}${path}`, {
    method: options.method ?? "GET",
    headers,
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
    cache: "no-store",
  });

  // A 401 during a render cannot be fixed in place: a render may not write cookies. Send the
  // browser to the route handler that can rotate the session, then come back to this page.
  if (response.status === 401) {
    redirect(`/session/refresh?next=${encodeURIComponent(path)}`);
  }
  if (response.status === 204) return { ok: true, data: undefined as T };

  const text = await response.text();
  const parsed = text ? safeJson(text) : undefined;

  if (!response.ok) return { ok: false, status: response.status, problem: parsed };
  return { ok: true, data: parsed as T };
}

function safeJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}
