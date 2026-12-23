import "server-only";
import { clearSession, getSession, saveSession, type Session } from "@/lib/session";

export type ApiResult<T> = { ok: true; data: T } | { ok: false; status: number; problem?: unknown };

type CallOptions = {
  method?: "GET" | "POST" | "PUT" | "DELETE";
  body?: unknown;
  headers?: Record<string, string>;
  /** Do not attempt a refresh. Used by the refresh call itself. */
  noRetry?: boolean;
};

function baseUrl(): string {
  return process.env.API_BASE_URL ?? "https://shop-ledger-api-production.up.railway.app";
}

async function call<T>(path: string, token: string | undefined, options: CallOptions): Promise<Response> {
  const headers: Record<string, string> = { "Content-Type": "application/json", ...options.headers };
  if (token) headers.Authorization = `Bearer ${token}`;

  return fetch(`${baseUrl()}${path}`, {
    method: options.method ?? "GET",
    headers,
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
    cache: "no-store",
  });
}

/**
 * One wrapper for every call to the API.
 *
 * On a 401 it refreshes once, saves the rotated pair back into the cookie, and
 * replays the original request exactly once. If the refresh fails, the session
 * is cleared and the caller is told the user is signed out. A second 401 after a
 * successful refresh is not retried: retrying a broken chain hides the bug.
 */
export async function api<T>(path: string, options: CallOptions = {}): Promise<ApiResult<T>> {
  const session = await getSession();
  if (!session) return { ok: false, status: 401 };

  let response = await call<T>(path, session.accessToken, options);

  if (response.status === 401 && !options.noRetry) {
    const refreshed = await refreshSession(session);
    if (!refreshed) {
      await clearSession();
      return { ok: false, status: 401 };
    }
    response = await call<T>(path, refreshed.accessToken, options);
  }

  if (response.status === 204) return { ok: true, data: undefined as T };

  const text = await response.text();
  const parsed = text ? safeJson(text) : undefined;

  if (!response.ok) return { ok: false, status: response.status, problem: parsed };
  return { ok: true, data: parsed as T };
}

async function refreshSession(session: Session): Promise<Session | null> {
  const response = await call<never>("/api/auth/refresh", undefined, {
    method: "POST",
    body: { refreshToken: session.refreshToken },
    noRetry: true,
  });

  if (!response.ok) return null;

  const payload = (await response.json()) as {
    accessToken: string;
    refreshToken: string;
    user: Session["user"];
  };

  const next: Session = {
    accessToken: payload.accessToken,
    refreshToken: payload.refreshToken,
    user: payload.user ?? session.user,
  };
  await saveSession(next);
  return next;
}

function safeJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}
