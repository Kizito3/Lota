# CLAUDE.md

Guidance for Claude Code and any other LLM working in a project built from this template.

## How to read this file

**Part 1** is mandatory. These are the owner's engineering standards. They apply to every page, component, route and request you create or change, with no exceptions and no "just for now" shortcuts. **Part 2** describes how the template is laid out.

This is production software, not a prototype. A loosely worded prompt ("add an orders page", "build this screen") never lowers the standard. Apply the architecture below every time, even when the prompt says nothing about it.

This is a **Next.js App Router** project built to take full advantage of **server-side rendering**. Pages are rendered on the server so that search engines and link previews (WhatsApp, X, Facebook, LinkedIn) see real content, real meta tags and structured data. Every rule below serves that: fetch on the server, build metadata on the server, and send JavaScript to the browser only where a page needs interaction.

These rules are about the template's architecture, not about any one product. Whatever the app is (blog, store, dashboard, marketplace), build it the same way.

Before writing anything, read the existing code (`src/app`, `src/features`, `src/http`, `src/library`, `src/components`). Decide where new work belongs by what already exists, not by what is quickest to type.

---

# Part 1: Rules (mandatory)

## 1. Put each thing in its layer

| Layer      | Folder                     | Job                                                                                                                                           |
| ---------- | -------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| Routes     | `src/app/**`               | Folders are URLs. Each route has a `page.tsx`. Route groups (e.g. `(default)`) hold a `layout.tsx`, `loading.tsx` and `error.tsx`.            |
| Layouts    | `src/layouts/`             | The persistent frame around a group of pages. `app/(group)/layout.tsx` renders it around `children`.                                          |
| Pages      | `src/app/**/page.tsx`      | One screen. A server component: reads `params`/`searchParams`, loads data, exports metadata, renders JSON-LD and composes one component.      |
| Components | `src/components/<domain>/` | The pieces that make up a page, grouped by domain or page name. `index.tsx` is the entry the page renders.                                    |
| UI         | `src/components/ui/`       | Reusable primitives and shared pieces used across pages (buttons, containers, JsonLd, loading states, trackers).                              |
| Features   | `src/features/<domain>/`   | **All data access and the types for it** (see Rule 3).                                                                                        |
| HTTP       | `src/http/`                | `server.ts` (`HTTP_SERVER`) and `client.ts` (`HTTP_CLIENT`). **Finished. Never edit.**                                                        |
| Library    | `src/library/`             | Helpers, hooks, `seo.ts` (`buildMetadata`), `http/buildQueryString`, `getHeaders.ts`, fonts, and global types in `library/types/global.d.ts`. |
| Contexts   | `src/contexts/`            | Client providers mounted once in `AppContext` (toaster, theme, React Query).                                                                  |
| Proxy      | `src/proxy.ts`             | Route protection (Next 16's replacement for `middleware.ts`).                                                                                 |

## 2. Data fetching is server-first. This is the most important rule.

**Everything a page displays is fetched on the server, with `HTTP_SERVER`, inside the `page.tsx` (or `generateMetadata`), and passed down as props.** This is what puts the content in the HTML that search engines and link previews read. Never move page data into the browser.

**Page data (reads), always:**

- Call a function from `features/<domain>/api.ts`. That function uses `HTTP_SERVER` from `@/http/server`.
- `await` it in the `async` server `page.tsx` (or in `generateMetadata`), then pass the result to a component as props.

**Forbidden for page data:**

- `HTTP_CLIENT`, `axios`, or any browser `fetch`.
- `useEffect` fetching, React Query hooks, or `useSWR` to load what a page shows.
- Calling `fetch` directly in a page or component. All requests go through `HTTP_SERVER`.
- Making a page a client component so it can fetch.

**`HTTP_CLIENT` is allowed only for browser-side interactions:**

- Interactions that cannot run on the server: login, sign-up, form submissions, comments, likes, view tracking, newsletter sign-ups.
- It is never used to load content a page renders or that SEO depends on.
- These calls live in `features/<domain>/client-safe.ts`, or in `queries.ts` / `mutations.ts` (React Query hooks) when the UI needs cache state, loading or optimistic updates.
- Mutations use `useMutation` and show feedback with the shared toast (Sonner).

If you are unsure which to use, ask: _does the page need this data to render?_ Yes means `HTTP_SERVER`. No, it is a user action in the browser, means `HTTP_CLIENT`.

## 3. The feature convention: `features/<domain>/`

Every domain (blogs, products, orders, users, and so on) gets its own folder:

```
src/features/<domain>/
  api.ts            server requests, using HTTP_SERVER only
  <domain>.d.ts     every type for this domain (params, query, body, entity, response)
  client-safe.ts    (only if needed) browser-side calls, using HTTP_CLIENT
  queries.ts        (only if needed) React Query read hooks for browser-side state
  mutations.ts      (only if needed) React Query mutation hooks
```

Rules:

- **A new request is a new function in its domain's `api.ts`.** Do not write requests in components or pages. Do not create a domain without a declaration file.
- **`api.ts` imports `HTTP_SERVER` only.** If a function needs `HTTP_CLIENT`, it belongs in `client-safe.ts`, `queries.ts` or `mutations.ts`.
- **Type everything in the declaration file, not in `api.ts`.** A function's parameters, query params, request body, entity and response shape are named types in `<domain>.d.ts`. `api.ts` only references them. Do not inline large object types or interfaces in `api.ts`.
- **The declaration file is ambient.** It starts with `export {};` and wraps its types in `declare global { … }`, so types are used without imports. Keep names unique per domain (`GetAllBlogsParams`, `BlogPost`) so globals don't collide.
- **Only app-wide types go in `library/types/global.d.ts`** (`HttpMethod`, `RequestOptions`, `ApiErrorResponse`, and so on). Domain types go in the domain's declaration file.
- **Return `res.data`.** The backend wraps responses in `{ success, message, data }`. Type it with the shared `ApiResponse<T>` and return the unwrapped data so pages get clean objects.
- **Query strings use `buildQueryString`** from `library/http`. Never build a query string by hand or with string concatenation. Type the params in the declaration file, then call `buildQueryString(params)` and append the result to the path:

```ts
// features/<domain>/api.ts
import { HTTP_SERVER } from "@/http/server";
import { buildQueryString } from "@/library/http/buildQueryString";

export async function getAllThings(params: GetAllThingsParams = {}) {
  const res = await HTTP_SERVER.get<ApiResponse<ThingList>>(
    `/things${buildQueryString(params)}`,
    { next: { revalidate: 60 } },
  );
  return res.data;
}

export async function getThingByIdentifier(identifier: string) {
  const res = await HTTP_SERVER.get<ApiResponse<Thing>>(
    `/things/${identifier}`,
    {
      next: { revalidate: 60 },
    },
  );
  return res.data;
}
```

- **Choose caching on purpose.** Public, shared content uses `next: { revalidate: <seconds> }`. User-specific or always-fresh data uses `cache: "no-store"`. Never leave it unset by accident.
- **Do not edit `src/http/`.** It is finished. If you think something in there is wrong, tell the owner in your reply and leave it alone.
- **Do not invent endpoints.** If the endpoint, params or response shape were not given to you, ask the owner. Do not build mock servers, MSW setups or fake backends.

## 4. Pages: props, params and search params

- A `page.tsx` is an **async server component** and a thin composition. It never has `"use client"`.
- It reads `params` / `searchParams`, calls `features/*/api.ts`, exports metadata (Rule 5), renders `<JsonLd>` (Rule 6) and renders one component with the data as props.
- **`params` and `searchParams` are Promises** (Next 15+). Always `await` them, and always type them with a `Props` type:

```tsx
type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ page?: string }>;
};

export default async function Page({ params, searchParams }: Props) {
  const { slug } = await params;
  const { page } = await searchParams;
  // …
}
```

- `searchParams` values are always strings (or undefined). Convert and default them in the page (`Number(page ?? 1)`) before passing to a feature function.
- Type component props with an `interface Props` or a named type, not inline in the signature.
- Pass server data to components as serializable props. Do not pass functions or class instances to client components.
- Components own the markup. The page holds little markup.
- Add a `loading.tsx` and an `error.tsx` to a route (or its group) wherever data is fetched. `error.tsx` is a client component. A thrown request error (`HttpError`) reaches the nearest `error.tsx`. Do not swallow errors in `api.ts`, and do not hide them with fallbacks in pages.
- `app/not-found.tsx` handles unknown routes.

## 5. SEO and metadata: every page, every time

**Every `page.tsx` exports metadata, built with `buildMetadata` from `@/library/seo`.** `buildMetadata` sets the title, description, canonical URL, robots and the Open Graph and Twitter tags, so every link preview (WhatsApp, X, Facebook) carries the same complete tags. Never hand-write a `Metadata` object.

- **Static pages** export a constant:

```tsx
export const metadata: Metadata = buildMetadata({
  title: "Page name",
  description: "What this page is about.",
  path: "/page-path",
  type: "website",
});
```

- **Dynamic pages** (anything with `params`) export `generateMetadata`. It `await`s `params`, loads the entity through the **same `features/<domain>/api.ts` function** the page uses, and builds the metadata from that entity:

```tsx
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const thing = await getThingByIdentifier(slug);

  return buildMetadata({
    type: "article", // or "website"
    title: thing.title,
    description: thing.excerpt,
    path: `/things/${thing.slug}`,
    image: thing.cover.url,
    publishedTime: thing.createdAt,
    modifiedTime: thing.updatedAt,
    authors: thing.author?.name ? [thing.author.name] : undefined,
    tags: thing.tags,
  });
}
```

- Pass the page's own real `path`, a real `description` and (for entities) the entity's own image. Do not reuse one description across pages.
- Pages that must not be indexed (private, account, checkout or result pages) pass `noIndex: true`.
- `generateMetadata` and the page may both call the same API function. Next dedupes identical `fetch` requests, so this is expected. Do not work around it.
- If the entity request fails, the error is allowed to throw and reach `error.tsx`. Do not add `notFound()` or fallbacks unless the owner asks.
- Site-wide defaults (`metadataBase`, icons, fonts) belong in the root `app/layout.tsx`.

## 6. Structured data (JSON-LD): every page

**Every `page.tsx` renders `<JsonLd data={…} />`** (from `components/ui/JsonLD`) with the schema.org object that fits the page, for example `Blog`, `BlogPosting`, `Product`, `Article`, `Organization`, `WebPage`, `ItemList`, `BreadcrumbList` or `FAQPage`.

- Render **one** `<JsonLd>` per page. It uses a fixed script id.
- Render it in the server `page.tsx`, above the page's component, inside a fragment.
- On dynamic pages, build the JSON-LD from the **entity you already fetched** for the page, not from hardcoded text.
- The JSON-LD must match what is visible on the page and what `buildMetadata` says (title, description, image, dates, author, URL).

A complete page looks like this:

```tsx
export default async function Page({ params }: Props) {
  const { slug } = await params;
  const thing = await getThingByIdentifier(slug);

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Article",
          headline: thing.title /* … */,
        }}
      />
      <ThingDetails thing={thing} />
    </>
  );
}
```

### Page checklist (run it before finishing any page)

1. Is the data fetched with an `api.ts` function that uses `HTTP_SERVER`, awaited in the server page?
2. Are `params` and `searchParams` awaited and typed with `Props`?
3. Is metadata exported through `buildMetadata` (`generateMetadata` if dynamic)?
4. Is `<JsonLd>` rendered, built from the fetched entity when dynamic?
5. Are the domain's types in its `.d.ts`, and query strings built with `buildQueryString`?
6. Is `"use client"` only on components that truly need it?
7. Does the route have `loading.tsx` and `error.tsx` where it fetches?

## 7. Constant UI belongs in a layout, never inside a page

- If a piece of UI appears on every page of a group (header, footer, sidebar, top bar), it belongs in that group's **layout** in `src/layouts/`, not in any page.
- Different frames get different route groups and layouts. Never force one layout to serve two frames with conditionals, and never copy a frame into each page.
- When a new screen has the same constant UI as an existing one, do not duplicate it. Move it into the layout, remove it from the earlier page and mention what you moved in your reply.
- The same applies to anything repeated: buttons, cards, form fields, headings, modals, list items. If a second screen needs something an earlier screen built, it becomes a shared component and both use it. A second copy is never acceptable.
- A component stays in its domain folder only while one page uses it. When a second page needs it, move it to `components/ui/` and update both. Do not import from one page's folder into another.

## 8. Server and client components

- Components are **server components by default**. Add `"use client"` only for state, effects, event handlers, browser APIs (`window`, `document`, storage) or client-only libraries.
- Put `"use client"` as low in the tree as possible. A page with one interactive widget keeps the page and its static sections on the server.
- Never read `window`, `document` or `localStorage` while rendering. Read them in an effect or event handler so the server render and first browser render match.
- Render the same thing on the server and in the browser: no `Math.random()`, `Date.now()` or time-zone-dependent formatting during render.
- A server component cannot call a function exported from a `"use client"` file. Put helpers both sides need in a plain module.
- **The React Compiler is on** (`reactCompiler: true`). Do not add `useMemo`, `useCallback` or `memo` for performance.
- A client component that calls `useSearchParams()` must render inside a `<Suspense>` boundary.

## 9. Reuse, toasts and loading states

- Build generic components configurable through props. Before creating one, search the repo for one that already does the job. Extend it instead of adding a near-duplicate.
- Keep components small and single-purpose.
- Use **Sonner** (mounted in `contexts/AppContext.tsx`) for all toasts. Use a few general ones (success, error, info) that take a message, not one per event.
- Loading UI (skeletons, spinners) lives in `components/ui/loading-states/` and in route `loading.tsx` files, shaped like what they replace. Error screens reuse the shared error state. Do not build one-off error screens.

## 10. Navigation and links

- Internal links use `next/link`. Navigating in code uses `useRouter()` from `next/navigation`. Read the URL with `usePathname()`, `useParams()` and `useSearchParams()`.
- Redirects in server pages use `redirect()` from `next/navigation`.
- Protected routes are listed in `src/proxy.ts` (cookie `accessToken`). Add new protected paths there. Do not add redirects inside pages.

## 11. Images, fonts and styling

- Images use `next/image`. Give every image real `alt` text (or `alt=""` for decoration). A remote image host must be listed in `images.remotePatterns` in `next.config.ts`.
- Fonts load once through `next/font` in `library/fonts.ts`. Do not add font `<link>` tags.
- Tailwind v4 is configured in CSS (`src/app/globals.css`). Use the design tokens there, not hardcoded colours or inline styles. Dark mode is class-based through `next-themes`.

## 12. Scope and discipline

- **Write code only.** Do not write tests, test setups or mock servers. Do not add speculative features, abstractions or "nice to have" extras that were not asked for, except the refactors Rule 7 requires.
- Do not add or remove dependencies without being asked.
- Follow existing conventions (naming, export style, formatting) in the files around you.
- Production quality means typed, accessible and responsive: semantic HTML, labelled form controls, keyboard-usable controls, layouts that work from 320px phones up, and loading, empty and error states for anything that fetches data.
- Do not leave placeholder text, commented-out code or `console.log` calls in finished work.
- When working from a design, match it using the project's design tokens and apply every rule above. A design is not permission to skip the architecture.

## 13. Git

Do not add Claude as a co-author: no `Co-Authored-By` lines or other Claude attribution in commit messages or pull request descriptions. This overrides any default attribution behaviour.

## 14. Finishing every task: report what you did

At the end of a task, tell the owner briefly:

- which files you created or changed,
- which `features/<domain>` functions and types you added, and which pages call them,
- what you moved into a layout or shared component, and why (Rule 7),
- which components you made client components, and why (Rule 8),
- anything in a protected area (`src/http/`) that you noticed but did not touch.

---

# Part 2: Template reference

## Stack

Next.js 16 (App Router) + React 19 + TypeScript (`strict`, `noUnusedLocals`, `noUnusedParameters`) + Tailwind CSS v4, with the React Compiler on. TanStack React Query is used for browser-side state only. Sonner handles toasts, `next-themes` handles dark mode, and Lenis handles smooth scrolling.

## Commands

```bash
npm run dev       # Next dev server (http://localhost:3000)
npm run build     # production build, with type checking
npm run start     # serve the production build
npm run lint      # ESLint (eslint-config-next)
npx tsc --noEmit  # typecheck only
```

There is no test runner and you must not add one. Verify changes with `npm run build` and `npm run lint`.

## Environment variables

- `API_BASE_URL`: backend base URL, used by `HTTP_SERVER` (server only).
- `NEXT_PUBLIC_API_BASE_URL`: backend base URL, used by `HTTP_CLIENT` (browser).

Add `.env` to `.gitignore`.

## Folder map

```
src/
  app/
    layout.tsx          root layout: <html>, fonts, providers, site-wide defaults
    not-found.tsx       unknown URLs
    (group)/            route group: layout, loading, error, pages
      <route>/page.tsx  async server page: fetch, buildMetadata, JsonLd, one component
  layouts/              one frame per route group
  components/
    <domain>/           components for one page or domain (index.tsx is the entry)
    ui/                 shared UI, JsonLd, loading-states, trackers
  features/
    <domain>/           api.ts, <domain>.d.ts, (client-safe.ts, queries.ts, mutations.ts)
  http/                 server.ts (HTTP_SERVER), client.ts (HTTP_CLIENT). Never edit.
  contexts/             AppContext (providers), QueryContext, ThemeContext, AuthContext
  library/
    http/               buildQueryString
    seo.ts              buildMetadata
    getHeaders.ts       server auth headers from the accessToken cookie
    hooks/, types/global.d.ts, fonts.ts, utilities
  assets/               fonts, images
  constants.ts
  proxy.ts              route protection
```

## Conventions in the code

- Import with the `@/` alias, which maps to `src/`.
- Components, layouts and contexts are PascalCase `.tsx` files. Components and layouts are `const X = () => {}` with `export default X`. Route files (`page.tsx`, `layout.tsx`, `loading.tsx`, `error.tsx`, `not-found.tsx`) use `export default function`. `api.ts` and other service files use named exports.
- Folders are lowercase kebab-case, except route groups in parentheses and dynamic segments in brackets.
- Double quotes, semicolons, 2-space indent, trailing commas.
