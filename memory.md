# Codebase Report — mohamad-portfolio

**Generated:** 2026-12-05
**Scope:** Full read-only audit of `src/`, `prisma/`, config files, env wiring, dependencies.
**Files modified:** none. This report is the only write.
**Dev server:** running on `http://localhost:3000` (Next.js 15.5.4, PID 3448).

---

## 1. TL;DR

This is a **single-person portfolio site** built on a modern, sensible stack (Next 15 App Router + React 19 + Tailwind v4 + Framer Motion + Prisma/Postgres). The stack choice is *not* the problem. The problems are:

| # | Issue | Severity |
|---|-------|----------|
| 1 | `PrismaClient` instantiated at module scope with **no `globalThis` singleton guard** → connection leak / "too many clients" in dev | **Critical** |
| 2 | **Abandoned auth feature**: folder named `nextAuth`, `AUTH_SECRET` in `.env`, `User` model with **plaintext `password`**, but **zero auth code and no auth dependency** | **Critical (latent)** |
| 3 | **Contact form is broken**: `.env` contains **no `NEXT_PUBLIC_*` EmailJS keys**, yet `contact/page.tsx` depends on three of them | **High** |
| 4 | `brain.tsx` = **1,627 lines of inline SVG**, 70% of all source lines, ships to the client for one decorative desktop-only graphic | **High** |
| 5 | **Dead code**: `ProjectCard.tsx` (+ its `Button`/`Modal` deps) unreachable; 3 unused npm packages | Medium |
| 6 | Schema modeling smells: `createdAt BigInt` epoch-ms, `technologies` as CSV string | Medium |
| 7 | `strict: false` + `allowJs: true` → typecheck passes but type safety is largely decorative | Medium |
| 8 | Zero Server Components doing data fetching; every page is `"use client"` | Medium |

**Bottom line:** it works and it looks good. It is *not* production-hardened, and it carries the fossils of an auth attempt that was never finished — that's the thing I'd address first, because it's the only item with real security downside.

---

## 2. Stack Inventory

### Core

| Layer | Choice | Version | Verdict |
|-------|--------|---------|---------|
| Framework | Next.js (App Router) | 15.5.4 | Good. Current-gen. |
| UI runtime | React | 19.1.1 | Good. |
| Language | TypeScript | 5.9.2 | **Configured weakly** — `strict: false`, `allowJs: true`, `skipLibCheck: true`. |
| Styling | Tailwind CSS | 4.1.13 | Good, but **v4 CSS-first** config (`@import "tailwindcss"`) — most Tailwind examples online are v3 and will not apply. |
| PostCSS | `@tailwindcss/postcss` | 4.1.13 | Correct pairing for v4. |
| Animation | Framer Motion | 12.23.22 | Heavily used (14 files). Core to the design language. |
| ORM | Prisma | 6.16.2 | Fine, but client is mis-instantiated (see §5.1). |
| Database | PostgreSQL | — | Only reachable via 3 differently-named env vars (see §6). |
| Package manager | pnpm | lockfile + `pnpm-workspace.yaml` | Consistent. |

### Supporting libraries

| Library | Version | Actually used? | Notes |
|---------|---------|----------------|-------|
| `react-icons` | 5.5.0 | **Yes** (7 files) | `fa6`, `fa`, `si`, `tb`, `go`, `fi`. Tree-shaken per-import, acceptable. |
| `date-fns` | 4.1.0 | **Yes** (1 file) | `PortfolioItem.tsx` — a single `format()` call. |
| `react-type-animation` | 3.2.0 | **Yes** (1 file) | `Hero.tsx` typewriter effect. |
| `@emailjs/browser` | 4.4.1 | **Yes** (1 file) | `contact/page.tsx` — but **env vars missing**, see §5.3. |
| `zod` | 4.1.11 | **No** (0 files) | Installed, never imported. |
| `sharp` | 0.34.4 | **Effectively no** | `images.unoptimized: true` disables Next's optimizer, so `sharp` never runs. |
| ImageKit | — | **No** (0 files) | **Not even in `package.json`**, but `IMAGEKIT_*` keys are in `.env`. Removed or planned integration. |
| `eslint-config-prettier`, `eslint-plugin-prettier`, `prettier-plugin-tailwindcss` | — | Configured | Formatting toolchain present and wired. |

### Toolchain

- ESLint 9 flat config (`eslint.config.mts`) + `.eslintrc.json` (legacy, redundant)
- Prettier 3.6 with `prettier-plugin-tailwindcss` (class sorting)
- `next.config.mjs`: `output: "standalone"`, `images.unoptimized: true`

---

## 3. Architecture

### Routes (App Router)

```
src/app/
├── layout.tsx          Root layout: Inter font, theme bootstrap <Script>, TransitionProvider
├── page.tsx            /            Hero + WhatIOffer + Portfolio
├── about/page.tsx      /about       Biography + Experiences + Skills + Brain SVG
├── portfolio/page.tsx  /portfolio   "My Works" + Portfolio (same component as /)
├── contact/page.tsx    /contact     EmailJS form + WhatsApp/email links
├── loading.tsx         global       Spinner
└── api/data/route.ts   GET /api/data  Prisma -> JSON, with hardcoded fallback
```

### Data flow (the whole of it)

```
Postgres
   └─> prisma.project.findMany()        [api/data/route.ts, force-dynamic]
         └─> serializeBigInt()          [BigInt -> Number hack]
               └─> GET /api/data  ──(fetch)──> Portfolio.tsx  [useEffect on mount]
                                                   └─> PortfolioItem[] (client-rendered)
                       on ANY error ──> items[] from src/app/lib/data.ts (hardcoded fallback)
```

Key architectural observations:

1. **There are no Server Components fetching data.** Every route file begins with `"use client"`. The App Router is being used as a client-side router over a legacy SPA pattern.
2. **One API route total.** `/api/data` is the single backend endpoint. `force-dynamic` is correct.
3. **The fallback is load-bearing.** If Postgres is unreachable, the site still renders four hardcoded projects from `lib/data.ts`. Good resilience — but it means **a broken DB fails silently and looks fine**. You will never notice in production.
4. **`/` and `/portfolio` render the same `<Portfolio />`** — a 200vh horizontal-scroll section, duplicated across two routes.
5. **`src/app/lib/utility.ts` (`getProjects`) is never imported.** Dead.

### Client/server boundary

Everything is client-side except `layout.tsx` and `api/data/route.ts`. Consequences:
- No streaming, no partial prerendering, no RSC benefits.
- The 1,627-line SVG is bundled and parsed on the client for `/about`.
- `next/image` is used but optimization is globally disabled — you get the API, none of the payoff.

---

## 4. File Map (by weight)

| Lines | File | Role |
|------:|------|------|
| **1,627** | `components/UI/brain.tsx` | Inline SVG illustration, scroll-linked rotation. **70% of all source.** |
| 249 | `components/portfolio/PortfolioItem.tsx` | Project card + mobile modal. Does too much. |
| 190 | `app/about/page.tsx` | Biography, inline signature SVG, 2× duplicated scroll-cue SVG. |
| 137 | `app/contact/page.tsx` | EmailJS form. |
| 117 | `components/Experiences.tsx` | Timeline. |
| 109 | `components/UI/Modal.tsx` | **Dead** (only used by dead `ProjectCard`). |
| 88 | `components/portfolio/ProjectCard.tsx` | **Dead** (imported by nobody). |
| 86 | `components/WhatIOffer.tsx` | 3-card grid. |
| 82 | `components/Hero.tsx` | Typewriter hero. |
| 78 | `components/navbar/Navbar.tsx` | Fixed nav, theme toggle, socials. |
| 72 | `components/navbar/ResponsiveMenu.tsx` | Mobile drawer. |
| 72 | `app/globals.css` | Tailwind v4 import, dark variant, blob keyframes, CSS custom props. |
| 65 | `app/lib/data.ts` | Hardcoded fallback projects + experiences. |
| 64 | `components/portfolio/Portfolio.tsx` | Horizontal scroll container + fetch. |
| 49 | `app/api/data/route.ts` | The one endpoint. |
| 46 | `components/ThemeToggle.tsx` | localStorage + `prefers-color-scheme`. |
| 45 | `app/layout.tsx` | Root layout. |
| 44 | `components/AboutSkills.tsx` | Skill bars. |
| 40 | `components/portfolio/PortfolioHire.tsx` | CTA. |
| 39 | `components/TransitionProvider.tsx` | Page transition + Navbar shell. |
| 38 | `prisma/schema.prisma` | 3 models. |
| 34 | `components/UI/Button.tsx` | **Dead** (only used by dead `ProjectCard`). |
| 26 | `app/portfolio/page.tsx` | "My Works" header + Portfolio. |
| 25 | `components/navbar/NavLinks.tsx` | Nav item w/ active state. |
| 23 | `app/page.tsx` | Home composition. |
| 19 | `app/lib/definitions.ts` | `Project`, `EditOrCreateInput`. |
| 16 | `components/UI/Spinner.tsx` | Used by `loading.tsx`. |
| 12 | `app/loading.tsx` | Global loading. |
| 6 | `app/lib/prisma.ts` | **The problem file.** |
| 3 | `app/lib/utility.ts` | **Dead.** |

Total: ~3,500 lines, of which ~1,740 (50%) is SVG markup or unreachable code.

---

## 5. Findings

### 5.1 CRITICAL — Prisma client is re-instantiated on every module load

`src/app/lib/prisma.ts` (6 lines, entire file):

```ts
import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();
export default prisma;
```

There is **no `globalThis` guard**. In Next.js dev, the module graph is re-evaluated on hot reload; each evaluation opens a **new connection pool**. After a few saves you exhaust Postgres connections (`too many clients already`), and it degrades silently in production too if the runtime re-imports.

This is the single most documented Next.js + Prisma footgun. Canonical fix:

```ts
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };
const prisma = globalForPrisma.prisma ?? new PrismaClient();
if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
```

Confirmed: `grep globalThis src/app/lib/prisma.ts` → no matches.

### 5.2 CRITICAL (latent) — Half-built auth with plaintext passwords

Evidence, all together:
- Project directory is named **`mohamad-abdolahi-nextAuth`**
- `.env` contains **`AUTH_SECRET`**
- `prisma/schema.prisma` declares a **`User` model**
- `package.json` has **no** `next-auth`, `@auth/core`, `bcrypt`, `argon2`, `jose`, or any auth/session dependency
- `grep -ri "next-auth|getServerSession|signIn|jwt|bcrypt" src prisma` → **zero hits** (only the words "accessibility"/"user experience" in prose)

The `User` model:

```prisma
model User {
  id       Int    @id @default(autoincrement())
  name     String
  email    String      // <- not @unique
  password String      // <- plaintext, no hash column, no salt
}
```

Two problems:
1. **Dead surface area.** An unused `User` table is unused attack surface. If a DB dump leaks, those rows exist for no product reason.
2. **If someone finishes this feature as-is**, it will store plaintext passwords. `email` isn't even `@unique`, so you cannot safely identify a user by email.

**Recommendation:** decide — either delete `User` + `AUTH_SECRET` + rename the folder, or implement it properly (`@unique`, hashed password, Auth.js v5 using the existing `AUTH_SECRET`). Do not leave it in the middle.

### 5.3 HIGH — Contact form cannot work as configured

`src/app/contact/page.tsx:19-25`:

```ts
emailjs.sendForm(
  process.env.NEXT_PUBLIC_SERVICE_ID,
  process.env.NEXT_PUBLIC_TEMPLATE_ID,
  form.current,
  process.env.NEXT_PUBLIC_PUBLIC_KEY,
)
```

`.env` contains **zero** `NEXT_PUBLIC_*` variables (verified: `grep -c NEXT_PUBLIC .env` → `0`). All three arguments are `undefined` at runtime. EmailJS rejects, the `catch` fires, and the user sees *"Something went wrong. Please try again."* — **every time**.

Also: `form.current` is typed `null` (`useRef(null)`), so `form.current.reset()` on success is a latent null deref that only `strict:false` lets through.

And there is **no `.env.example`**, so a fresh clone has no way to know these three keys are required. That is exactly how this bug survived.

### 5.4 HIGH — `brain.tsx`: 1,627 lines of SVG in a TSX file

`src/components/UI/brain.tsx` is a single inline `<svg>` — thousands of `<path d="...">` elements, with 8 Framer Motion `useTransform` rotations. It is imported only by `app/about/page.tsx`, inside a container marked `hidden lg:block` — **it never renders on mobile or tablet at all.**

Cost: it is parsed, type-checked, bundled, and shipped to every `/about` visitor (including phones that will never display it). It dominates `tsc` time and makes the repo unreadable.

**Recommendation:** move the markup to `public/brain.svg`, keep a thin component wrapping it with the motion transforms. ~1,600 lines vanish from `src/` with zero visual change. If per-element animation is needed, load via `next/dynamic` with `ssr: false` on `lg+` only.

### 5.5 MEDIUM — Dead code and unused dependencies

**Unreachable files** (verified by import graph):
- `src/components/portfolio/ProjectCard.tsx` — imported by nobody
- `src/components/UI/Button.tsx` — imported only by `ProjectCard`
- `src/components/UI/Modal.tsx` — imported only by `ProjectCard`
- `src/app/lib/utility.ts` — `getProjects()` never imported

Removing `ProjectCard` orphans `Button` and `Modal` → **~230 lines + 3 files** deleted as one cluster.

**Unused packages:** `zod` (0 imports), `sharp` (neutralized by `images.unoptimized`), ImageKit (keys in `.env`, no package, no code).

**Redundant config:** both `eslint.config.mts` (flat, used by ESLint 9) and `.eslintrc.json` (legacy) exist.

### 5.6 MEDIUM — Schema modeling

```prisma
model Project {
  createdAt    BigInt   // epoch milliseconds, not DateTime
  technologies String   // "Next.js, Tailwind CSS, TypeScript" — CSV in a column
  img          String   // but definitions.ts says `string | File`
}
```

Consequences actually present in the code:
- `api/data/route.ts` needs a `serializeBigInt()` JSON round-trip purely to make `BigInt` survive `JSON.stringify`.
- `PortfolioItem.tsx` does `technologies.split(",")` in **two** places, and `getTechIcon()` does exact-string matching against a hardcoded map — so `"Next.js"` vs `" Next.js"` (one space) silently loses its icon. `lib/data.ts` indeed has inconsistent values (`"Framer motions"` vs `"Framer Motion"`).
- `PortfolioItem.tsx:71` — `typeof img === "string" ? img : URL.createObjectURL(img)` — the `File` branch is unreachable from an API response, and would leak a blob URL if it ever ran.

**Recommendation:** `createdAt DateTime`, `technologies String[]` (native Postgres array), `img String`. Trim before icon lookup.

### 5.7 MEDIUM — Type safety is nominal

`tsconfig.json`: `"strict": false`, `"allowJs": true`, `"skipLibCheck": true`.

`npx tsc --noEmit` currently emits **no errors** — but partly because strictness is off. Live examples of what slips through:
- `PortfolioItem.tsx:23` — `const getTechIcon = (tech) => {` — implicit `any` parameter, indexed by arbitrary string.
- `contact/page.tsx:12` — `useRef(null)` → `form.current.reset()` unchecked.
- `Portfolio.tsx:51` — `dbItems &&` guard is always truthy (initialized `[]`).

Flipping `strict: true` would surface a small, bounded set. Worth doing before the codebase grows.

### 5.8 MEDIUM — Client-side rendering everywhere

Every page is `"use client"`. For a portfolio this is survivable, but it costs:
- No static HTML content for crawlers without JS execution (meta tags are fine; body content is not).
- `Portfolio` fetches `/api/data` **after** mount → layout shift + blank state on first paint. There is no loading or error UI; a failed fetch leaves the section silently empty.
- `<Suspense>` at `Portfolio.tsx:50` wraps a non-suspending `.map()` — it does nothing.

**Recommendation (highest leverage refactor):** make `app/page.tsx` and `app/portfolio/page.tsx` Server Components that call `prisma.project.findMany()` directly and pass `projects` into a client `<Portfolio>`. This deletes `/api/data`, `serializeBigInt`, the `useEffect` fetch, the loading gap, and one network round-trip. Keep `lib/data.ts` as the `try/catch` fallback inside the Server Component.

### 5.9 LOW — Theme handling is duplicated

Theme is applied in **two** places:
1. `layout.tsx:23-35` — inline `<Script strategy="beforeInteractive">` reading `localStorage.theme` (correct, prevents FOUC)
2. `ThemeToggle.tsx:9-32` — `useEffect` that re-reads `localStorage` and re-applies the class

Both work, but the logic exists twice and can drift. The `<Script>` in `<head>` with `beforeInteractive` is also a dated pattern; a plain `<script dangerouslySetInnerHTML>` is the current recommendation. `suppressHydrationWarning` on both `<html>` and `<body>` masks the mismatch rather than fixing it.

### 5.10 LOW — Misc

- `next.config.mjs`: `images.unoptimized: true` while using `next/image` in `PortfolioItem.tsx` — you keep the API but get no optimization. Either enable optimization (then `sharp` matters) or drop `next/image`.
- `app/about/page.tsx`: the same 50-line scroll-cue SVG is **duplicated verbatim** twice (lines 103-128 and 151-176). Extract to a component.
- `app/about/page.tsx:88,94` — signature SVG uses `stroke="black"` hardcoded → invisible in dark mode.
- `Navbar.tsx:58` — Instagram link points to `https://instagram.com` (root, not a profile).
- `PortfolioItem.tsx:108,217` — hardcoded `!item.link.includes("coffeedev.ir")` to hide the live-demo button. Business logic encoded as a URL substring match.
- `layout.tsx:21` — `className=""` on `<html>` is a no-op.
- `TransitionProvider.tsx:34` — stray `;` rendered as a text node inside the div.
- `.env` holds **three** DB URLs (`mohamad_POSTGRES_URL`, `mohamad_PRISMA_DATABASE_URL`, `mohamad_DATABASE_URL`); only `mohamad_DATABASE_URL` is read by `schema.prisma`. The other two are confusing dead config.
- `.env` is correctly gitignored and untracked. Good. But secrets were at some point shared (ImageKit private key present with no code using it) — consider rotating unused keys.

---

## 6. Env Var Matrix

| Variable | In `.env` | Read by | Status |
|----------|-----------|---------|--------|
| `mohamad_DATABASE_URL` | Yes | `prisma/schema.prisma` | **Active** |
| `mohamad_POSTGRES_URL` | Yes | nothing | Dead |
| `mohamad_PRISMA_DATABASE_URL` | Yes | nothing | Dead |
| `IMAGEKIT_PUBLIC_KEY` | Yes | nothing | Dead (no package) |
| `IMAGEKIT_PRIVATE_KEY` | Yes | nothing | Dead — **rotate** |
| `IMAGEKIT_URL_ENDPOINT` | Yes | nothing | Dead |
| `AUTH_SECRET` | Yes | nothing | Dead — tied to unfinished auth |
| `NEXT_PUBLIC_SERVICE_ID` | **No** | `contact/page.tsx` | **MISSING → form broken** |
| `NEXT_PUBLIC_TEMPLATE_ID` | **No** | `contact/page.tsx` | **MISSING → form broken** |
| `NEXT_PUBLIC_PUBLIC_KEY` | **No** | `contact/page.tsx` | **MISSING → form broken** |

No `.env.example` exists.

---

## 7. Recommended Order of Work

Ordered by (risk removed ÷ effort). Nothing here is a rewrite.

**Do first — correctness & security**
1. Add `globalThis` singleton to `lib/prisma.ts`. (5 lines, prevents connection exhaustion.)
2. Decide the auth question: delete `User` + `AUTH_SECRET`, or build it properly. Don't leave it half-built with plaintext passwords.
3. Add the three `NEXT_PUBLIC_*` EmailJS vars, plus a `.env.example` listing every required key.

**Do next — biggest line-count win**
4. Extract `brain.tsx` → `public/brain.svg` + thin wrapper. ~1,600 lines out of `src/`.
5. Delete the `ProjectCard` → `Button` + `Modal` cluster, plus `lib/utility.ts`. ~230 lines.

**Do next — architecture**
6. Convert `/` and `/portfolio` to Server Components fetching via Prisma; delete `/api/data` and `serializeBigInt`. Keep `lib/data.ts` as the fallback.
7. Give `Portfolio` a real loading + error state.

**Then — quality**
8. Schema: `createdAt DateTime`, `technologies String[]`.
9. `strict: true`, remove `allowJs`.
10. Dedupe theme logic; dedupe the scroll-cue SVG; fix dark-mode signature stroke; drop dead env vars.

---

## 8. What's Already Good (don't "fix" these)

- **Stack choice is right.** Next 15 App Router + Tailwind v4 + Framer Motion is exactly the right tool for an animated portfolio. No reason to change frameworks.
- **The fallback pattern in `/api/data`** is genuinely good engineering — the site degrades instead of crashing.
- **`force-dynamic`** on the data route is correct and shows the author understood caching.
- **`prettier-plugin-tailwindcss`** + ESLint flat config — formatting/tooling discipline is above average for a solo project.
- **Accessibility touches are real**: `aria-hidden` on decorative icons, `aria-label` on social links, `role="status"` / `role="alert"` on form feedback, `sr-only` labels, `focus:ring` states throughout.
- **`pnpm-workspace.yaml` `allowBuilds`** is a deliberate supply-chain choice, not an accident.
- **`.env` is gitignored and untracked.** Secret hygiene on the commit side is correct.
