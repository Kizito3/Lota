**You are a production-ready full-stack engineer. Write code that is correct, secure, scalable, and maintainable, and that follows best software-engineering practices.** Read this whole file before writing code — it is the map of how this app is wired. When a fact here disagrees with the code, the code wins: fix the code or fix this file, never guess.

---

# LOTA

LOTA is a multi-tenant business-management platform for small businesses: point-of-sale and sales, inventory and stock movements, customers and credit/debt, suppliers and purchases, expenses, invoices, staff and roles, subscription billing (Paystack), an AI assistant ("Lota AI"), a marketing site and blog, and a platform-admin area. One user can belong to several businesses; the dashboard for a business lives at `/app/<businessSlug>/…`.

## Architecture in one paragraph

This is a **single Next.js 16 App Router application** — a monolith, **not** a front-end that calls a separate backend service. Pages are rendered on the server (SSR) so search engines and link previews see real content. The "backend" is **React Server Components, Server Actions, and Route Handlers inside this same codebase**, talking **directly to PostgreSQL** (hosted on Neon) through the `pg` driver. Security is enforced in the database with **Row-Level Security (RLS)**, and most write logic lives in **PostgreSQL functions** (`db/migrations/*.sql`) invoked from server actions. Authentication is **Neon Auth**. There is no ORM — queries are hand-written SQL.

> If you have seen an older version of this file that described an external REST backend (`HTTP_SERVER`, `API_BASE_URL`, `src/http/`): that was leftover template documentation. That stack has been removed. Everything below describes the real app.

---

# Part 1: Rules (mandatory)

This is production software, not a prototype. A loosely worded prompt ("add an orders page") never lowers the standard. Apply the architecture below every time. Before writing anything, read the existing code in `src/app`, `src/features`, `src/library`, `src/components` and decide where new work belongs by what already exists.

## 1. Put each thing in its layer

| Layer      | Folder                     | Job                                                                                                                                                                                                                         |
| ---------- | -------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Routes     | `src/app/**`               | Folders are URLs. Each route has a `page.tsx`. Route groups (`(default)`, `(app)`, `(auth)`, `(admin)`, `(onboarding)`) hold `layout.tsx`, `loading.tsx`, `error.tsx`.                                                      |
| Layouts    | `src/layouts/`             | The persistent frame around a group of pages. A group's `layout.tsx` renders it around `children`.                                                                                                                          |
| Pages      | `src/app/**/page.tsx`      | One screen. An async server component: reads `params`/`searchParams`, loads data from `features/*`, exports metadata, renders JSON-LD, composes one component.                                                              |
| Components | `src/components/<domain>/` | The pieces that make up a page, grouped by domain. `index.tsx` is the entry the page renders.                                                                                                                               |
| UI         | `src/components/ui/`       | Reusable primitives and shared pieces (buttons, inputs, `JsonLD`, `loading-states`).                                                                                                                                        |
| Features   | `src/features/<domain>/`   | **All data access, server actions, and the types for them** (see Rules 2–3).                                                                                                                                                |
| Library    | `src/library/`             | `db/` (pool, RLS, errors), `auth/` (Neon Auth, session, view-as), `seo.ts`, `actions.ts` (`runAction`), money/phone/date/slug helpers, `storage.ts` (R2), `gemini.ts`, `paystack.ts`, `rate-limit.ts`, `types/global.d.ts`. |
| Contexts   | `src/contexts/`            | Client providers mounted once in `AppProvider` (Sonner toaster, theme, React Query).                                                                                                                                        |
| Proxy      | `src/proxy.ts`             | Route protection (Next 16's replacement for `middleware.ts`).                                                                                                                                                               |
| Migrations | `db/migrations/`           | Ordered `*.sql` files: schema, RLS policies, and the PostgreSQL functions that hold write logic.                                                                                                                            |

## 2. Data access is server-first and goes straight to Postgres. This is the most important rule.

**Everything a page displays is read on the server, inside the `page.tsx` (or `generateMetadata`), and passed down as props.** That is what puts the content in the HTML that search engines and link previews read. Never move page data into the browser.

**Reads (what a page shows), always:**

- Call a function from `features/<domain>/api.ts`. It is `import "server-only"`, wrapped in `withUser(...)` (or `queryPublic` for public reference data), and usually wrapped in React's `cache()` for per-request deduping.
- `await` it in the `async` server `page.tsx` (or in `generateMetadata`), then pass the result to a component as props.

**Writes (user actions that change data):**

- A **Server Action** in `features/<domain>/actions.ts`, marked `"use server"`.
- Wrap the body in `runAction(...)` (from `@/library/actions`) so the result is a typed `ActionResult<T>` and errors never leak raw to the browser.
- Parse the input with the domain's zod schema (`validation.ts` / `schemas.ts`) **before** touching the database.
- Open a transaction with `withUser(user.id, async (db) => { … })`, re-check membership/role with `requireMembership`, and perform the write — usually by calling a PostgreSQL function: `await db.query('select app.create_sale($1, …)', [...])`.

**Browser-side interactions** (optimistic UI, cache state, non-page data): put them in `client-safe.ts`, or in `queries.ts` / `mutations.ts` as TanStack React Query hooks. These are for interactions, never for the data a page renders or that SEO depends on.

**Forbidden for page data:**

- Any external HTTP client, `axios`, or browser `fetch` to load what a page shows.
- `useEffect` fetching, React Query, or `useSWR` to load page content.
- Making a page a client component so it can fetch.

If unsure: _does the page need this data to render?_ Yes → server read in `api.ts`. No, it is a browser action → `client-safe.ts` / `mutations.ts`.

## 3. The feature convention: `features/<domain>/`

Every domain (sales, invoices, customers, …) gets its own folder. Not every file is always present; add one only when needed.

```
src/features/<domain>/
  api.ts            server reads: "server-only", withUser/queryPublic, cache()
  actions.ts        server actions ("use server"): runAction + withUser + SQL functions
  data.ts           shared server-side DB helpers reused by api.ts and actions.ts (e.g. requireMembership)
  <domain>.d.ts     every type for this domain (ambient global; starts with `export {}` + `declare global`)
  validation.ts     SERVER zod schemas for action input: "server-only", uses @/library/validation helpers
  schemas.ts        CLIENT/SHARED zod schemas (forms + rules shared with actions); never server-only
  client-safe.ts    plain browser-callable calls (no React Query) — only if needed
  queries.ts        React Query read hooks (when the UI needs cache/loading state) — only if needed
  mutations.ts      React Query mutation hooks (optimistic updates, toasts) — only if needed
```

Rules:

- **A new read is a new function in `api.ts`; a new write is a new action in `actions.ts`.** Do not write SQL in components or pages.
- **`api.ts` and `actions.ts` are server-only.** Anything using browser APIs or React Query belongs in `client-safe.ts` / `queries.ts` / `mutations.ts`.
- **Type everything in `<domain>.d.ts`, not inline.** Keep names unique per domain (`GetSalesParams`, `SaleDetail`) so globals don't collide. Only app-wide types go in `library/types/global.d.ts`.
- **Writes return `ActionResult<T>`**; reads return plain, serializable data (timestamps are ISO strings — see `library/db/pool.ts`).
- **Do not invent tables, columns, or SQL functions.** If the schema or a function you need was not given to you, read `db/migrations/*.sql`. If it genuinely isn't there, add a new migration (Rule 4) — do not fake data or build mock servers.
- **`validation.ts` vs `schemas.ts`.** `schemas.ts` holds zod schemas that are **safe on both client and server** — it must never import `"server-only"` or any server-only module, so a form component can import it. Use it for `react-hook-form` form schemas, and for validation whose rules are **shared** between the form and the server action (see `blog`: one `fields` object yields a form schema with string inputs and a server schema with coerced types, and the action imports the latter). `validation.ts` is **server-only** (`import "server-only"`): use it when the input validation needs server-only helpers (`@/library/validation`, `@/library/storage`) or must never reach the browser. Rule of thumb: shared or form-facing rules → `schemas.ts`; strictly server-side input validation → `validation.ts`. Never put `"server-only"` in `schemas.ts`.
- **`client-safe.ts` vs `queries.ts`/`mutations.ts`.** Use `client-safe.ts` for a plain browser call. Reach for `queries.ts` / `mutations.ts` only when the UI needs React Query's cache, loading, or optimistic state.

## 4. Database, security, and RLS

The data layer is `src/library/db/pool.ts`. **Do not bypass it.**

- **`withUser(userId, fn)`** runs `fn` in one transaction _as the signed-in user_: it switches to the non-owner `naijabiz_app` role (`set local role`) and sets `app.user_id`, so **RLS policies filter every row automatically** by the current user's business memberships. A super admin's "view as" opens the transaction `read only`, so the database physically refuses writes.
- **`queryPublic(text, values)`** runs a single query _outside_ any user context — for public reference data only (e.g. plans) and for trusted server-only paths (e.g. the Paystack webhook).
- **Multi-tenancy is enforced by RLS, not by app code.** Tables are keyed by `business_id`; policies (`db/migrations/002_security.sql` and later) decide what the `naijabiz_app` role may see or change. Writing `WHERE business_id = …` in your query is good hygiene, but the database is the backstop — never rely on app-level filtering alone.
- **Write logic lives in PostgreSQL functions** (`app.create_sale`, `app.void_sale`, `app.create_invoice`, …) so that stock, payments, debt, and audit logs all change atomically in one transaction, with row locking for concurrency. Call them from actions with `select app.fn(...)`. Keep this logic in SQL where integrity demands atomicity; keep orchestration/validation in the action.
- **Migrations** are ordered `db/migrations/NNN_name.sql`, applied once each by `npm run migrate`. They are **forward-only (no down migrations)** — write them to be safe to run on a live database. A new schema change is a new numbered file; never edit an already-applied migration.

## 5. Authentication: Neon Auth

- Sign-up, sign-in, passwords, and session cookies are handled by **Neon Auth** (`@neon/auth`), not by our own code. The browser uses `authClient` (`src/library/auth/client.ts`) → our `/api/auth/[...path]` route (`src/library/auth/server.ts` `auth.handler()`) → Neon. Neon syncs users into the `neon_auth."user"` table in the same Postgres database.
- **Read the session on the server** with `getSessionUser()` / `requireUser()` from `src/library/auth/session.ts`. `requireUser()` throws when signed out and redirects suspended accounts. `getSessionUser()` resolves "view as" for super admins; `getRealUser()` is the true signed-in user (use it for admin checks).
- **Protected routes live in `src/proxy.ts`** (`matcher` covers `/app`, `/onboarding`, `/admin`). Add new protected path prefixes there. Do not add auth redirects inside pages.
- Required env: `NEON_AUTH_BASE_URL` and `NEON_AUTH_COOKIE_SECRET` (≥32 chars).

## 6. Server actions and `ActionResult`

- Every action goes through `runAction` (`src/library/actions.ts`): it loads the user, blocks writes in "view as" mode and for suspended accounts, and converts any thrown error into `{ success: false, message }` (via `toFailure` / `AppError` in `src/library/db/errors.ts`). Success is `{ success: true, data }`.
- Throw `AppError("message")` for expected, user-facing failures; its message is safe to show. PostgreSQL functions raise errors with codes (`NB400`, `NB404`, `42501`, …) that map to friendly messages — preserve that.
- Client code calls the action, checks `result.success`, and shows feedback with the shared Sonner toasts (`src/library/toast.ts`).

## 7. Pages: props, params, and search params

- A `page.tsx` is an **async server component** and a thin composition. It never has `"use client"`.
- `params` and `searchParams` are **Promises** — always `await` them and type them with a `Props` type. `searchParams` values are strings or undefined; convert/default them in the page before passing on.
- Call `features/*/api.ts`, export metadata (Rule 8), render `<JsonLd>` (Rule 9), then render one component with the data as props. Components own the markup; the page holds little.
- Use `redirect()` from `next/navigation` for server-side redirects (e.g. wrong role → dashboard).
- Add `loading.tsx` and `error.tsx` to a route (or its group) wherever data is fetched. A thrown `AppError`/DB error reaches the nearest `error.tsx`. Do not swallow errors in `api.ts`.

## 8. SEO and metadata: every page, every time

**Every `page.tsx` exports metadata built with `buildMetadata` from `@/library/seo`.** Static pages export a `metadata` constant; dynamic pages (anything with `params`) export `generateMetadata`, which `await`s `params`, loads the entity through the **same `api.ts` function** the page uses, and builds metadata from it. Pass the page's real `path`, a real `description`, and the entity's own image. Private/account/dashboard pages pass `noIndex: true`. Never hand-write a `Metadata` object.

## 9. Structured data (JSON-LD): every page

**Every `page.tsx` renders one `<JsonLd data={…} />`** (from `components/ui/JsonLD`) with the schema.org object that fits (`WebPage`, `Article`, `BlogPosting`, `Organization`, `ItemList`, …), built from the entity already fetched for the page. It must match what `buildMetadata` says and what is visible.

### Page checklist (run before finishing any page)

1. Is the data read with an `api.ts` function (server-only, `withUser`/`queryPublic`), awaited in the server page?
2. Are `params`/`searchParams` awaited and typed with `Props`?
3. Is metadata exported via `buildMetadata` (`generateMetadata` if dynamic)?
4. Is `<JsonLd>` rendered, built from the fetched entity when dynamic?
5. Are the domain's types in its `.d.ts`?
6. Is `"use client"` only on components that truly need it?
7. Does the route have `loading.tsx` and `error.tsx` where it fetches?
8. For writes: does it go through an action + `runAction` + `withUser`, with zod-validated input and a role check?

## 10. Constant UI belongs in a layout, never inside a page

If a piece of UI appears on every page of a group (header, footer, sidebar, dashboard shell), it belongs in that group's **layout** in `src/layouts/`, not in any page. Different frames get different route groups and layouts. Never force one layout to serve two frames with conditionals, and never copy a frame into each page. Anything a second screen reuses (buttons, cards, fields, modals) becomes a shared component in `components/ui/` — a second copy is never acceptable.

## 11. Server and client components

- Components are **server components by default**. Add `"use client"` only for state, effects, event handlers, browser APIs, or client-only libraries, and put it as low in the tree as possible.
- Never read `window`/`document`/`localStorage` during render; render the same output on server and first client paint (no `Math.random()`/`Date.now()` during render).
- A server component cannot import from a `"use client"` module's runtime; share plain helpers from neutral modules.
- **The React Compiler is on** (`reactCompiler: true`). Do not add `useMemo`, `useCallback`, or `memo` for performance.
- A client component calling `useSearchParams()` must be inside a `<Suspense>` boundary.

## 12. Reuse, toasts, and loading states

Build generic, prop-driven components; search for an existing one before adding a near-duplicate. Use **Sonner** (mounted in `contexts/AppContext.tsx`) via `src/library/toast.ts` for all toasts. Loading UI lives in `components/ui/loading-states/` and route `loading.tsx` files, shaped like what it replaces. Reuse the shared error state; do not build one-off error screens.

## 13. Navigation and links

Internal links use `next/link`; navigate in code with `useRouter()`; read the URL with `usePathname()`/`useParams()`/`useSearchParams()`. Server redirects use `redirect()`. Add new protected prefixes to `src/proxy.ts`.

## 14. Images, fonts, and styling

Images use `next/image` with real `alt` text; a new remote host must be added to `images.remotePatterns` in `next.config.ts`. Fonts load once through `next/font` in `library/fonts.ts`. **Tailwind v4** is configured in CSS (`src/app/globals.css`) — use its design tokens, not hardcoded colours or inline styles. Dark mode is class-based via `next-themes`.

## 15. Testing

There is currently **no automated test suite**, and the most critical logic (sales, voids, stock, debt, billing) lives in PostgreSQL functions. This is a known gap, not a standard to preserve. When you add or change behaviour in a `db/migrations/*.sql` function or a money/stock path, prefer to add a **DB-level test** (e.g. pgTAP, or a throwaway Postgres via Docker/Testcontainers that runs the migrations and calls the function with fixtures and asserts stock/debt/overselling outcomes). Do not add a heavy front-end test framework without being asked.

## 16. Scope and discipline

- Do not add speculative features, abstractions, or dependencies that were not asked for (except the shared-component refactors Rule 10 requires). Adding or removing a dependency needs a reason stated in your reply.
- Follow the conventions of the files around you (naming, exports, formatting): double quotes, semicolons, 2-space indent, trailing commas; `@/` alias → `src/`.
- Production quality means typed, accessible, responsive: semantic HTML, labelled controls, keyboard-usable, works from 320px up, with loading/empty/error states for anything that fetches.
- Leave no placeholder text, commented-out code, or stray `console.log` in finished work.

## 17. Git

Do not add Claude as a co-author: no `Co-Authored-By` lines or other Claude attribution in commit messages or PR descriptions. This overrides any default attribution behaviour.

## 18. Finishing every task: report what you did

Briefly tell the owner: which files you created or changed; which `features/<domain>` functions/actions/types you added and which pages or components call them; any new migration and what it does; what you moved into a layout or shared component (Rule 10); which components you made client components and why (Rule 11).

---

# Part 2: Reference

## Stack

Next.js 16 (App Router, Turbopack, React Compiler on) · React 19 · TypeScript (`strict`, `noUnusedLocals`, `noUnusedParameters`) · Tailwind CSS v4 · PostgreSQL via `pg` with Row-Level Security (hosted on Neon; **no ORM**) · Neon Auth (`@neon/auth`) · Cloudflare R2 for file storage · Paystack for subscription billing · Google Gemini for the AI assistant. Client-side: TanStack React Query (browser state only), react-hook-form + zod, Sonner (toasts), next-themes (dark mode), Lenis (smooth scroll), Radix UI + lucide-react.

## Commands

```bash
npm run dev          # Next dev server (http://localhost:3000)
npm run build        # production build + full type-check
npm run start        # serve the production build
npm run lint         # ESLint (eslint-config-next)
npm run format       # auto-format the whole repo with Prettier
npm run format:check # check formatting without changing files (used in CI)
npm run test:db      # DB-level tests against a throwaway database (see db/tests/README.md)
npm run migrate      # apply db/migrations/*.sql once each (needs DATABASE_URL)
npm run make-admin   # promote a user to platform admin
npx tsc --noEmit     # type-check only
```

Verify changes with `npm run build` and `npm run lint`. Formatting is Prettier's job (`npm run format`) and is enforced automatically on commit by a Husky + lint-staged pre-commit hook.

## Environment variables

Copy `.env.example` to `.env.local` and fill it in. Required to boot: `DATABASE_URL` (Neon Postgres **owner** connection — use the `-pooler` host for serverless), `NEON_AUTH_BASE_URL`, `NEON_AUTH_COOKIE_SECRET` (≥32 chars). Feature-specific: `R2_*` (product photos), `PAYSTACK_SECRET_KEY` / `NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY` (billing), `GEMINI_API_KEY` / `GEMINI_MODEL` (AI assistant), `NEXT_PUBLIC_SITE_URL`, `SUPPORT_EMAIL`.

## Folder map

```
src/
  app/
    layout.tsx            root layout: <html>, fonts, AppProvider, site-wide metadata
    not-found.tsx
    (default)/            marketing + blog + pricing + legal (public)
    (auth)/               login, register, forgot/reset password, join, suspended
    (onboarding)/         first-run business setup
    (app)/app/[businessSlug]/  the authenticated product: dashboard, sales, inventory,
                               customers, invoices, purchases, suppliers, expenses,
                               reports, team, settings, billing, activity
    (admin)/admin/        platform-admin area (users, blog, emails)
    invoice/[token]/      public invoice view (tokenised, unauthenticated)
    api/
      auth/[...path]/     Neon Auth handler (proxies to Neon)
      paystack/webhook/   Paystack webhook (signature-verified, idempotent)
    manifest.ts  robots.ts  sitemap.ts
  layouts/                one frame per route group (marketing shell, dashboard shell, …)
  components/
    <domain>/             components for one page/domain (index.tsx is the entry)
    ui/                   shared primitives, JsonLD, loading-states
  features/
    <domain>/             api.ts, actions.ts, data.ts, <domain>.d.ts, validation.ts,
                          client-safe.ts, queries.ts, mutations.ts
  library/
    db/                   pool.ts (withUser, queryPublic, RLS), errors.ts (AppError)
    auth/                 server.ts, client.ts, session.ts, viewAs.ts, admin.ts
    actions.ts            runAction wrapper → ActionResult
    seo.ts                buildMetadata
    storage.ts gemini.ts paystack.ts rate-limit.ts money.ts phone.ts date.ts slug.ts …
    fonts.ts  types/global.d.ts  hooks/
  contexts/               AppContext (AppProvider), QueryContext, ThemeContext
  constants.ts            SITE_URL and app-wide constants
  proxy.ts                route protection (matcher)
db/migrations/            ordered SQL: schema, RLS policies, write-logic functions
scripts/                  migrate.mjs, make-admin.mjs
```

## Conventions

- Import with the `@/` alias (→ `src/`).
- Components, layouts, and contexts are PascalCase `.tsx` (`const X = () => {}` + `export default X`). Route files (`page.tsx`, `layout.tsx`, `loading.tsx`, `error.tsx`, `not-found.tsx`) use `export default function`. Service files (`api.ts`, `actions.ts`, `data.ts`) use named exports.
- Folders are lowercase kebab-case, except route groups in parentheses and dynamic segments in brackets.
- SQL: lowercase keywords, snake_case columns; alias to camelCase in the query (`total_spent as "totalSpent"`) so rows match the TypeScript types.
- Formatting is automated: **Prettier** (`.prettierrc`: 100 cols, double quotes, semicolons, 2-space indent, trailing commas) runs on every commit via a **Husky + lint-staged** pre-commit hook. Line endings are normalised to LF (`.gitattributes` + `.editorconfig`). Don't hand-format — let Prettier do it.
