import { NextResponse } from "next/server";

/**
 * Deliberately empty.
 *
 * Session refresh lives in /session/refresh, a route handler, which is a place where a
 * cookie can be written. The session cookie is httpOnly and SameSite=Lax and is read only
 * on the server, so there is nothing here worth verifying twice. An earlier version checked
 * the signature in the Edge runtime and threw MIDDLEWARE_INVOCATION_FAILED on an expired
 * token, taking the whole page down with it. The fix was to stop doing work here.
 */
export function middleware() {
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico).*)"],
};
