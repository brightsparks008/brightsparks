# BrightSparks Turbo Monorepo

Production-ready `pnpm` + `Turborepo` workspace with:

- `apps/web`: Next.js (App Router, TypeScript strict)
- `apps/mobile`: Expo React Native (TypeScript strict)
- `apps/convex`: Shared Convex backend used by web + mobile
- `packages/typescript-config`: shared strict TypeScript config
- `packages/eslint-config`: shared ESLint config
- root Prettier + Turborepo pipelines

## Prerequisites

- Node.js `>=20`
- pnpm `>=10`
- Convex account (`npx convex login`)

## Setup

1. Install dependencies:

```bash
pnpm install
```

2. Authenticate with Convex:

```bash
pnpm --filter @repo/convex exec convex login
```

3. Initialize/link your Convex project:

```bash
pnpm --filter @repo/convex dev
```

This creates `apps/convex/convex/_generated` and gives you a Convex deployment URL.

4. Configure app env files:

```powershell
Copy-Item apps/web/.env.local.example apps/web/.env.local
Copy-Item apps/mobile/.env.local.example apps/mobile/.env.local
```

```bash
cp apps/web/.env.local.example apps/web/.env.local
cp apps/mobile/.env.local.example apps/mobile/.env.local
```

Set both vars to the same Convex URL:

- `apps/web/.env.local` -> `NEXT_PUBLIC_CONVEX_URL=...`
- `apps/mobile/.env.local` -> `EXPO_PUBLIC_CONVEX_URL=...`

5. Configure EAS cloud build environments for mobile:

- Open Expo dashboard -> Project -> Environment variables.
- Create `EXPO_PUBLIC_CONVEX_URL` in each EAS environment:
  - `development` -> dev Convex deployment URL
  - `preview` -> preview/staging Convex deployment URL
  - `production` -> production Convex deployment URL
- `apps/mobile/eas.json` is already mapped to those environment names per profile.

If this value is missing, mobile startup will show a Convex setup error and EAS pre-install checks will fail.
If a preview APK opens but stays on "Loading session...", the most common causes are:

- the `preview` EAS environment is pointing at the wrong Convex deployment URL
- the target Convex deployment is unreachable from the device
- the app was built before the latest `EXPO_PUBLIC_CONVEX_URL` change and needs a new EAS build

For this app, a signed-out user should still reach the sign-in screen without waiting on a server auth query. If loading persists for more than a few seconds, verify the current `preview` value in Expo and confirm the deployment URL responds.

### Admin dashboard auth setup

For Convex-backed admin auth, set:

- `apps/convex/.env.local` -> `ADMIN_BOOTSTRAP_EMAIL=rickyblazzesystems@gmail.com`
- optional `apps/web/.env.local` -> `NEXT_PUBLIC_BOOTSTRAP_ADMIN_EMAIL=rickyblazzesystems@gmail.com`

Provision the required Convex auth signing keys on the active deployment:

```bash
pnpm --filter @repo/convex auth:setup
```

Optional for local web redirect flows:

```bash
pnpm --filter @repo/convex auth:setup -- --site-url http://localhost:3000
```

This sets `JWT_PRIVATE_KEY`, `JWKS`, and when `--site-url` is provided also sets both `SITE_URL` and `CONVEX_SITE_URL` on the linked Convex deployment. Without the key vars, password sign-in/sign-up fails with `Missing environment variable JWT_PRIVATE_KEY`.

Then:

1. Start Convex + web (`pnpm dev:web:convex`).
2. Open `/admin`.
3. Sign in with the bootstrap email and password.
4. On first use, the bootstrap admin account is created automatically behind the sign-in flow.
5. Add any additional admins from `/admin/users`.

The user account is stored in Convex Auth tables, and admin authorization is stored in the Convex `admins` table.

### Web admin progress notes (phase: Topics + Puzzle Sets)

The web admin flow now includes:

- `/admin`: dashboard shell with counts for topics and puzzle sets
- `/admin/topics`: topics CRUD (create, edit, delete) with subject filtering
- `/admin/puzzle-sets`: puzzle set CRUD, filtering, publish/unpublish
- `/admin/puzzle-sets/[id]`: puzzle set detail + drag-and-drop puzzle reorder
- `/admin/lessons`: lesson CRUD + publish/unpublish for concept/example/practice modules
- `/admin/lessons/[id]`: lesson content editor (concept, worked examples, practice questions)

Backend additions in `apps/convex/convex`:

- expanded `schema.ts` for `topics`, `puzzleSets`, `puzzles`, and `media`
- `topics.ts`, `puzzleSets.ts`, `puzzles.ts` mutations/queries
- `lessons.ts` mutations/queries for admin lesson management
- `lib/admin.ts` admin-role guard helper used by content mutations/queries

Notes:

- Delete confirmation is currently browser-native (`window.confirm`), not a custom modal yet.
- Toast notifications are not added yet; current mutation feedback is inline text.
- This phase only changed web + Convex; no mobile feature code was added.

## Run

- 1. Web + Convex:

```bash
pnpm dev:web:convex
```

- 2. Mobile + Convex:

```bash
pnpm dev:mobile:convex
```

- 3. Convex only:

```bash
pnpm dev:convex
```

- 4. All apps (web + mobile + convex):

```bash
pnpm dev
```

- Optional single-app targets:

```bash
pnpm dev:web
pnpm dev:mobile
```

## Quality Commands

```bash
pnpm lint
pnpm typecheck
pnpm format
pnpm build
```

## Deploy (Vercel)

First time only (links this repo root to your Vercel `web` project):

```bash
pnpm vercel:link
```

Preview deploy:

```bash
pnpm deploy:vercel
```

Production deploy:

```bash
pnpm deploy:vercel:prod
```

## How Next.js, Expo, and Convex stay in sync

1. Convex functions live in `apps/convex/convex`.
2. The Convex workspace exports shared function refs from `@repo/convex/functions`.
3. Both apps consume the same Convex function refs:
   - `apps/web/src/components/health-status.tsx`
   - `apps/mobile/app/_layout.tsx` and screen routes in `apps/mobile/app/**`
4. Generated API imports (`@repo/convex/api`) are required by the web admin UI.
   - Local/dev: run `pnpm --filter @repo/convex codegen` after Convex function changes when you need fresh generated refs immediately.
   - CI/build: generated files in `apps/convex/convex/_generated` are committed and reused; CI does not run Convex codegen.
   - Vercel: no Convex codegen is required during the build step.

When you add/edit Convex functions, web and mobile both update from one backend source of truth.

## Mobile Convex Troubleshooting

Symptoms:

- App shows `Missing Convex URL`.
- Build/start logs mention missing `EXPO_PUBLIC_CONVEX_URL`.

Checks:

1. Local dev: confirm `apps/mobile/.env.local` has `EXPO_PUBLIC_CONVEX_URL=...`.
2. EAS cloud build: confirm `EXPO_PUBLIC_CONVEX_URL` exists in EAS environment variables for the selected profile (`development`, `preview`, or `production`).
3. Run `pnpm --filter @repo/mobile run check:env` to validate required mobile public env vars.
