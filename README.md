# Shop Ledger Console · لوحة دفتر المحل

The screen for [shop-ledger-api](https://github.com/AhmedHamdyAhmed258356/shop-ledger-api): an Arabic-first console for a small shop's stock and invoices. Next.js 15 (App Router), TypeScript, Tailwind 4, talking to the live API — not a mock.

**Live:** _pending first deploy_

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

- `next build` passes, including the TypeScript check, on Next 15.5.7 / React 19.2.0.
- With the dev server running against the live API: `/login` returns 200 with the Arabic shell; `/` and `/products` redirect to `/login` when there is no session (307); `POST /api/auth/login` through the console's proxy returns the demo shop; `GET /api/products` with that token returns the 24 seeded products in Arabic.

**Not verified yet:** the browser flow end to end (clicking through the screens), the access-token expiry proof, and any test suite. There is no unit test in this repo yet — the auth wrapper is the first thing that needs one, and it will get it before this README claims it.

## Layout

```
src/app/layout.tsx            RTL document, fonts, tokens
src/app/login/                the sign-in screen and its server action
src/app/(shop)/               the signed-in shell: products, invoice builder, dashboard
src/app/actions.ts            stock adjustment server action
src/lib/session.ts            the signed httpOnly cookie
src/lib/api.ts                the one fetch wrapper: refresh once, retry once
src/lib/format.ts             ar-EG money, quantity and date formatting
```
