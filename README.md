# LOTA

LOTA is a multi-tenant business-management platform for small businesses — point-of-sale and sales, inventory, customers and credit, suppliers and purchases, expenses, invoices, staff and roles, subscription billing, and an AI assistant ("Lota AI") — with a public marketing site, blog, and a platform-admin area. One user can own or belong to several businesses; each business's dashboard lives at `/app/<businessSlug>/…`.

## Architecture at a glance

This is a **single Next.js 16 (App Router) application**, server-rendered, that talks **directly to PostgreSQL** — there is no separate backend service and no ORM.

- **Frontend & backend:** React Server Components, Server Actions, and Route Handlers in one Next.js app.
- **Database:** PostgreSQL (hosted on Neon) via the `pg` driver, with **Row-Level Security** enforcing tenant isolation. Most write logic lives in PostgreSQL functions under `db/migrations/`.
- **Auth:** Neon Auth (`@neon/auth`).
- **Storage:** Cloudflare R2 (product photos). **Billing:** Paystack. **AI:** Google Gemini.
- **UI:** Tailwind CSS v4, Radix UI, TanStack React Query (browser state only), react-hook-form + zod, Sonner, next-themes, Lenis. React Compiler is on.

New to the codebase? Read **[`CLAUDE.md`](./CLAUDE.md)** — it is the full map of how the app is wired and the engineering rules.

## Prerequisites

- **Node.js 20+** (developed on Node 24) and npm.
- A **PostgreSQL database** — a [Neon](https://neon.tech) project is expected (used for both the database and Neon Auth).
- Optional, per feature: a **Cloudflare R2** bucket, a **Paystack** account, and a **Google Gemini** API key.

## Getting started

```bash
# 1. Install dependencies
npm install

# 2. Create your local env file and fill it in (see "Environment variables" below)
cp .env.example .env.local        # Windows PowerShell: Copy-Item .env.example .env.local

# 3. Apply database migrations (needs DATABASE_URL set)
npm run migrate

# 4. Start the dev server
npm run dev                       # http://localhost:3000
```

To run a production build locally: `npm run build` then `npm run start`. Note that `npm run build` prerenders public pages (e.g. `/pricing`) that read from the database, so **`DATABASE_URL` must point at a reachable database for the build to complete**.

## Environment variables

Copy `.env.example` to `.env.local` and fill it in. Minimum needed to boot:

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection (the database **owner** connection; use the Neon `-pooler` host for serverless). |
| `NEON_AUTH_BASE_URL` | Neon Auth endpoint (Neon console → Auth → Configuration). |
| `NEON_AUTH_COOKIE_SECRET` | Session cookie secret, ≥32 chars. Generate with `openssl rand -base64 32`. |
| `NEXT_PUBLIC_SITE_URL` | Public site URL, for canonical URLs and link previews. |

Feature-specific (set when you use that feature): `R2_ACCOUNT_ID` / `R2_ACCESS_KEY_ID` / `R2_SECRET_ACCESS_KEY` / `R2_BUCKET` / `R2_PUBLIC_URL` (product photos), `PAYSTACK_SECRET_KEY` / `NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY` (billing), `GEMINI_API_KEY` / `GEMINI_MODEL` (AI assistant), `SUPPORT_EMAIL` (shown on legal pages).

> `.env.local` is git-ignored. Never commit real secrets.

## Scripts

```bash
npm run dev        # Next dev server (http://localhost:3000)
npm run build      # production build + full type-check
npm run start      # serve the production build
npm run lint       # ESLint
npm run migrate    # apply db/migrations/*.sql once each (needs DATABASE_URL)
npm run make-admin # promote a user to platform admin
```

## Project structure

```
src/
  app/          routes (App Router). Route groups: (default) public site, (auth),
                (onboarding), (app)/app/[businessSlug] product, (admin). Plus api/ handlers.
  layouts/      the persistent frame per route group
  components/   UI, grouped by domain; components/ui for shared primitives
  features/     all data access & server actions, per domain (api.ts, actions.ts, data.ts, *.d.ts, …)
  library/      db/ (pool, RLS), auth/ (Neon Auth), seo, actions (runAction), helpers
  contexts/     client providers (toaster, theme, React Query)
  proxy.ts      route protection
db/migrations/  ordered SQL: schema, RLS policies, write-logic functions
scripts/        migrate.mjs, make-admin.mjs
```

See **[`CLAUDE.md`](./CLAUDE.md)** for the detailed architecture, conventions, and rules.

## Database & security notes

- Every authenticated request runs its queries inside a transaction that switches to a limited role and sets the current user id, so **Row-Level Security filters every row** by the user's business memberships (`src/library/db/pool.ts`).
- Money/stock operations (sales, voids, invoices, purchases) are implemented as **atomic PostgreSQL functions** in `db/migrations/` and invoked from server actions.
- Migrations are **forward-only**. Add a new numbered file; never edit one that has already been applied.
