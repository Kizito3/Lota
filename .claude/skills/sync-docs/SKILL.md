---
name: sync-docs
description: Keep CLAUDE.md, README.md and db/tests/README.md in sync with code changes. Use after making code changes (or when the doc-sync Stop hook nudges) to find claims the change made outdated and update them. Also invokable manually as /sync-docs.
---

# sync-docs

Keep the project's documentation truthful after code changes. The goal: **no doc claim contradicts the current code.** Update docs to match reality — never change code to match a doc. (This mirrors CLAUDE.md's own rule: when a fact disagrees with the code, the code wins.)

## When this runs

- Automatically nudged by the `Stop` doc-sync hook (`.claude/hooks/doc-sync-check.ps1`) when code files changed in a turn but no `.md` did.
- Manually via `/sync-docs`.

## Scope of docs to keep in sync

- `CLAUDE.md` — the architecture map: the Stack line, the layer table, route groups, the `features/<domain>` convention, the API routes, the folder map, the Commands block, the env-var list, and the Database / RLS / Auth design notes.
- `README.md` — the setup steps, Scripts block, env-var table, and project-structure block.
- `db/tests/README.md` — the "What the tests cover" list and how to run the tests.
- Do **not** touch `AGENTS.md` (it is only a pointer to CLAUDE.md), or anything under `node_modules/` or `.next/`.

## Procedure

1. **See what changed.** Look only at what this turn/session touched:
   - `git status --porcelain` for the working-tree change set.
   - `git diff` (and `git diff --staged`) for the actual edits.
     Focus on changes under `src/`, `db/migrations/`, `scripts/`, `package.json`, `next.config.ts`.

2. **Map each code change to the doc claims it could falsify.** Common triggers:
   - `package.json` deps/scripts → the **Stack** line and **Commands** block in CLAUDE.md, and the **Scripts** + stack in README.md.
   - New/removed route under `src/app/api/**` → the API-route entries in CLAUDE.md's folder map.
   - New route group `src/app/(...)` → the route-group list in the layer table and folder map.
   - New `src/features/<domain>/`, or a new file _kind_ in one (e.g. a feature's first `queries.ts`) → the **feature convention** (Rule 3) if it changes the described layout.
   - Changes to `src/library/db/` (pool, RLS) → the **Database, security, and RLS** section.
   - Changes to `src/library/auth/` or `src/proxy.ts` → the **Authentication (Neon Auth)** section and the protected-route list.
   - A new migration in `db/migrations/` that adds/renames a SQL function the docs name, or changes the migration/RLS approach → the DB section.
   - A new or changed test under `db/tests/` → the **"What the tests cover"** list in `db/tests/README.md`.
   - `next.config.ts` (image hosts, React Compiler) → the matching notes in CLAUDE.md.

3. **Verify before editing — never trust the old doc text.** Confirm the current truth from the code itself (grep/read), the same way you'd verify any claim. If a doc says "there is no X" but X now exists, the doc is stale — fix the doc, not the code.

4. **Apply the edits.** Make the docs match the code. Keep the existing voice and structure. Prefer surgical edits over rewrites.

5. **Summarize.** End with a short list: which docs changed and the one-line reason for each. If you concluded **no doc needed updating**, say so explicitly and why — that is a valid outcome; the hook only asks you to _check_.

## Guardrails

- **Docs follow code, not the reverse.** If a doc and the code disagree, the code is the source of truth.
- **Don't over-edit.** A one-line internal helper rename usually needs no doc change. Bias toward accuracy, not churn.
- **Don't invent status.** Only state "deployed to production" if the user said so or the evidence is in the repo.
- Keep commit / push / PR behavior unchanged — this routine only edits documentation.
