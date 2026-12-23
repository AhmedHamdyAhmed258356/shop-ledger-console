# Shop Ledger Console · لوحة دفتر المحل

The screen for [shop-ledger-api](https://github.com/AhmedHamdyAhmed258356/shop-ledger-api): an Arabic-first console for a small shop's stock and invoices. Next.js 15 (App Router), TypeScript, Tailwind 4, talking to the live API — not a mock.

**Live:** <https://shop-ledger-console.vercel.app> — sign in with `demo@shopledger.dev` / `Demo@12345`.

Sign in with the seeded demo shop: `demo@shopledger.dev` / `Demo@12345`.

## What it does

Five screens, one job each:

| Screen | What it does |
| --- | --- |
| Login | Signs in against the API and opens a session. The demo credentials are prefilled so a reviewer is inside in one click. |
| Products | Server-side search, sort and paging over the catalogue, with a low-stock filter and the Arabic name above the English one. |
| Stock adjustment | A per-row drawer: delta, reason (شراء / بيع / جرد / مرتجع), note. 400 (would go below zero) and 409 (the row changed under you) are shown as different Arabic messages, because they need different actions. |
| Invoice builder | Customer, lines, quantities and prices, with a running subtotal. The total that counts is computed on the server. Each form carries an `Idempotency-Key`, so a double submit returns the same invoice instead of creating a second one. |
| Dashboard | Today's sales, invoice count, collected and unpaid, the last six invoices and the five lowest-stock products — all from real API calls filtered to today in Cairo. |

## How the auth works

This is the part worth reading.

- The browser never calls the API directly. `next.config.mjs` rewrites `/api/*` to the deployed API, so every request is same-origin: no CORS surface, and no token in `localStorage` for an XSS to read.
- One httpOnly, `SameSite=Lax` cookie holds the session — access token, refresh token and the user. It is signed with HMAC-SHA256 and verified with a constant-time compare, so a client cannot edit its own role or shop.
- Every API call goes through one wrapper (`src/lib/api.ts`). On a `401` it refreshes **once**, saves the rotated pair back into the cookie, and replays the original request **once**.
- If the refresh itself fails, the session is cleared and the user lands on `/login`.
- A second `401` after a successful refresh is **not** retried. Retrying a broken chain hides the bug; logging out shows it.

The API rotates refresh tokens and revokes the family on reuse, so this wrapper is also what keeps a stolen refresh token from being useful for long: the first replay kills the chain for both parties.

## Run it

```bash
npm install
SESSION_SECRET="at-least-32-characters-of-your-own" \
API_BASE_URL="https://shop-ledger-api-production.up.railway.app" \
npm run dev
```

`SESSION_SECRET` is required — the app refuses to start without it, rather than signing cookies with a default. `API_BASE_URL` defaults to the live API.

```bash
npm run build     # production build, type-checked
npm start         # serve the build
```

## Arabic and numbers

`<html lang="ar" dir="rtl">`, IBM Plex Sans Arabic, and logical CSS properties (`ms-auto`, `text-start`, `padding-inline`) so nothing is left-aligned by accident when the direction flips. Money and dates go through `Intl` with `ar-EG`: Egyptian month names, and Latin digits for amounts (`1,250.00 ج.م`) because that is what an Egyptian shopkeeper reads fastest. Codes and phone numbers are marked `dir="ltr"` so they do not get reordered.

## Verified

Against the deployed app, in a browser, not on a local build:

- `/login` renders the Arabic shell with `dir="rtl"`; `/` and `/products` redirect to `/login` with no session (307).
- Signing in with the demo credentials lands on `/products`, which lists the 24 seeded products with Arabic names, English subtitles, prices in `ج.م` and stock.
- Creating an invoice through the builder — one line, quantity 3, 34.00 each — returns invoice #1 for **102.00 ج.م** with status `Issued`.
- The dashboard then reports مبيعات اليوم 102.00, عدد الفواتير 1, المحصّل 0.00, غير محصّل 102.00, and lists the invoice with its Cairo timestamp. That one flow exercises the form, the server action, the API, PostgreSQL and the read-back.
- `next build` passes, including the TypeScript check, on Next 15.5.7 / React 19.2.0.

**The access-token expiry path is verified, and it took three attempts to get right.** With the API's token lifetime cut to 60 seconds: sign in, leave the page alone past expiry, then click a link — the page renders normally, with data, and no login prompt. What that proves is the whole chain: a render gets a 401, redirects to `/session/refresh`, the route handler rotates the refresh token against the API, writes the new pair into the httpOnly cookie, and sends the browser back.

The first two designs failed and are worth knowing about, because they are the obvious ones: refreshing inside a Server Component throws, because a render may not set cookies; and doing it in middleware threw `MIDDLEWARE_INVOCATION_FAILED` in the Edge runtime on exactly the expired path. The version that works is the route handler, and `src/middleware.ts` is now deliberately empty.

**Tests:** sixteen, `npm test`:

- `src/app/session/refresh/route.test.ts` — the refresh route: it rotates the pair and sends the browser back; it clears the session and goes to `/login` when the refresh is refused; it clears when the API is unreachable; it goes to `/login` with no session; and it refuses to bounce back to an `/api` path.
- `src/lib/session.test.ts` — the cookie round-trips with Arabic intact, a changed signature is rejected, a payload edited after signing is rejected, a malformed cookie is rejected, and signing refuses a missing or short secret.
- `src/lib/format.test.ts` — the Cairo day window (an invoice at 21:18 Cairo must fall inside it), the Cairo date near midnight, and timestamps rendering in Cairo time whatever timezone the server runs in. Those two were real bugs that shipped; the tests exist so they cannot ship again.

Two bugs this deployment caught, both fixed: the dashboard sent a bare date as its upper bound, which the API reads as midnight and which silently excluded the whole day; and dates rendered in the server's timezone, so 21:18 Cairo displayed as 18:07.

## Layout

```
src/app/layout.tsx            RTL document, fonts, tokens
src/app/login/                the sign-in screen and its server action
src/app/(shop)/               the signed-in shell: products, invoice builder, dashboard
src/app/session/refresh/      the route handler that rotates the session
src/app/actions.ts            stock adjustment server action
src/lib/session.ts            the signed httpOnly cookie
src/lib/api.ts                the one fetch wrapper: refresh once, retry once
src/lib/format.ts             ar-EG money, quantity and date formatting
```
