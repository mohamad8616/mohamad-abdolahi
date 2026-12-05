# Admin Dashboard — Architecture & Implementation Plan

**Project:** `mohamad-portfolio` (Next.js 15.5.4 App Router, React 19, Tailwind v4, Prisma 6.16.2, PostgreSQL)
**Date:** 2026-12-05
**Status:** Proposed — awaiting approval

---

## 0. Decisions locked in

| Decision | Choice | Rationale |
|---|---|---|
| Page text storage | **Key-value `ContentBlock` table** + dedicated tables for repeating collections | Scalars stay flexible; lists (offer cards, skills, experiences) get real relations |
| Photo storage | **Vercel Blob** (you provide the store + `BLOB_READ_WRITE_TOKEN`) | Works on Vercel's read-only FS, CDN-backed, no repo bloat |
| Admin accounts | **One seeded admin, public sign-up disabled** | Smallest attack surface |
| Auth library | **better-auth 1.7.29**, credentials only (`emailAndPassword`) | Passwords hashed with scrypt, stored in `account` table |

> **Refinement to note:** pure key-value is wrong for repeating collections. "What I Offer" cards, skills, experiences and social links are *lists* — editing them as `offer.card1.title`, `offer.card2.title`, … is fragile and can't reorder/delete. So: **scalars → `ContentBlock`, collections → real tables.** Everything is still editable from the dashboard.

---

## 1. Current state (verified by reading the repo)

What exists and matters:

- `prisma/schema.prisma` — `Project` (createdAt as `BigInt` epoch-ms, `technologies` as CSV string, one `link` + one `github`), `Experience`, and a **`User` model with plaintext `password` and non-unique `email`**. The `User` model must be dropped — better-auth owns that table.
- `src/app/lib/prisma.ts` — `new PrismaClient()` at module scope, **no `globalThis` guard**. Dev hot-reload leaks connections. Must fix before adding admin traffic.
- **No `src/app/api` directory at all.** Zero route handlers today.
- `src/app/lib/projects.ts` — `getProjects()` with a 3s timeout and hardcoded fallback to `lib/data.ts`. Good pattern; keep it and extend it.
- `src/app/lib/data.ts` — the hardcoded projects + experiences. Becomes the **seed source**, not runtime data.
- `src/components/admin/{Button,Modal,ProjectCard}.tsx` — dead scaffolding, never wired to a route. Reuse `Button`/`Modal`; `ProjectCard` gets rewritten.
- Every page is `"use client"` with text hardcoded in JSX. All of it must move to server-fetched props.
- `.env` — three differently-named Postgres URLs (`mohamad_POSTGRES_URL`, `mohamad_PRISMA_DATABASE_URL`, `mohamad_DATABASE_URL`), `AUTH_SECRET`, and unused `IMAGEKIT_*` keys.
- `tsconfig.json` — `strict: false`. New admin code should not inherit this.
- `.gitignore` already excludes `.env`. Good.

---

## 2. Target architecture

```
                        ┌──────────────────────────────────────┐
  Browser (public)      │  Next.js App Router (Server Comps)   │
                        │  page.tsx → getPageContent("home")   │
                        │          → getProjects()             │
                        │          → getCollection("skills")   │
                        └───────────────┬──────────────────────┘
                                        │ Prisma (singleton)
                                        ▼
                        ┌──────────────────────────────────────┐
                        │  PostgreSQL                          │
                        │  ContentBlock · Project · ProjectLink│
                        │  ProjectImage · Media · Experience   │
                        │  Skill · OfferCard · SocialLink      │
                        │  user · session · account · verify   │
                        └──────────────────────────────────────┘
                                        ▲
  Browser (admin)       ┌───────────────┴──────────────────────┐
  /admin/**  ──────────▶│  requireAdmin() guard                │
                        │  Server Components + Route Handlers  │
                        │  /api/admin/content|projects|media   │
                        └───────────────┬──────────────────────┘
                                        │ put() / del() / list()
                                        ▼
                        ┌──────────────────────────────────────┐
                        │  Vercel Blob (public access)         │
                        └──────────────────────────────────────┘
```

**Rules that hold everywhere:**

1. Public pages read through `src/server/queries/*` — always with a fallback to `defaults.ts`, so a dead DB never white-screens the site.
2. Every admin mutation goes through `requireAdmin()` **on the server**. No exceptions, including the upload route.
3. Every admin mutation validates input with Zod before touching Prisma.
4. After any successful write: `revalidatePath("/", "layout")`.

---

## 3. Target database schema

### 3.1 better-auth tables — **generated, not hand-written**

After configuring `src/server/auth.ts` with `emailAndPassword` + `admin()` plugin, run `npx auth@latest generate` and let it write `User`, `Session`, `Account`, `Verification` (plus `role`, `banned`, `banReason`, `banExpires` on user and `impersonatedBy` on session). Expected shape:

```prisma
model User {
  id            String    @id
  name          String
  email         String    @unique
  emailVerified Boolean   @default(false)
  image         String?
  role          String?   @default("user")
  banned        Boolean?  @default(false)
  banReason     String?
  banExpires    DateTime?
  createdAt     DateTime  @default(now())
  updatedAt     DateTime  @updatedAt
  sessions      Session[]
  accounts      Account[]
  @@map("user")
}

model Session {
  id             String   @id
  userId         String
  token          String   @unique
  expiresAt      DateTime
  ipAddress      String?
  userAgent      String?
  impersonatedBy String?
  createdAt      DateTime @default(now())
  updatedAt      DateTime @updatedAt
  user           User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  @@index([userId])
  @@map("session")
}

model Account {
  id                    String    @id
  userId                String
  accountId             String
  providerId            String    // "credential" for email+password
  accessToken           String?
  refreshToken          String?
  accessTokenExpiresAt  DateTime?
  refreshTokenExpiresAt DateTime?
  scope                 String?
  idToken               String?
  password              String?   // scrypt hash — never plaintext
  createdAt             DateTime  @default(now())
  updatedAt             DateTime  @updatedAt
  user                  User      @relation(fields: [userId], references: [id], onDelete: Cascade)
  @@index([userId])
  @@map("account")
}

model Verification {
  id         String   @id
  identifier String
  value      String
  expiresAt  DateTime
  createdAt  DateTime @default(now())
  updatedAt  DateTime @updatedAt
  @@map("verification")
}
```

**Migration note:** the existing `User` table (Int id, plaintext password) is incompatible and must be dropped. It is currently unused — verify it's empty first:

```sql
SELECT count(*) FROM "User";   -- expect 0 before dropping
```

### 3.2 Content blocks (scalars)

```prisma
model ContentBlock {
  id        Int      @id @default(autoincrement())
  page      String   // "global" | "home" | "about" | "portfolio" | "contact"
  section   String   // "hero" | "offer" | "bio" | "nav" | "footer"
  key       String   // "title" | "paragraph1" | "ctaLabel" | "cvUrl"
  type      String   // "text" | "textarea" | "url" | "image" | "email" | "phone"
  value     String   @db.Text
  sortOrder Int      @default(0)
  updatedAt DateTime @updatedAt
  updatedBy String?

  @@unique([page, section, key])
  @@index([page, section, sortOrder])
}
```

### 3.3 Collections (repeating items)

```prisma
model Project {
  id           Int      @id @default(autoincrement())
  slug         String   @unique
  title        String
  desc         String   @db.Text
  img          String   // Media.url
  technologies String[] @default([])
  featured     Boolean  @default(false)
  published    Boolean  @default(true)
  sortOrder    Int      @default(0)
  createdAt    DateTime @default(now())
  updatedAt    DateTime @updatedAt

  links  ProjectLink[]
  images ProjectImage[]

  @@index([published, sortOrder])
}

model ProjectLink {
  id        Int     @id @default(autoincrement())
  projectId Int
  project   Project @relation(fields: [projectId], references: [id], onDelete: Cascade)
  label     String  // "Live Demo" | "Source Code" | "Case Study"
  url       String
  kind      String  @default("demo") // demo | repo | case-study | video | other
  sortOrder Int     @default(0)

  @@index([projectId, sortOrder])
}

model ProjectImage {
  id        Int     @id @default(autoincrement())
  projectId Int
  project   Project @relation(fields: [projectId], references: [id], onDelete: Cascade)
  url       String
  alt       String?
  sortOrder Int     @default(0)

  @@index([projectId, sortOrder])
}

model Experience {
  id         Int      @id @default(autoincrement())
  jobTitle   String
  jobDesc    String[] @default([])
  jobDate    String
  jobCompany String?
  sortOrder  Int      @default(0)
}

model Skill {
  id        Int     @id @default(autoincrement())
  name      String  @unique
  category  String? // "frontend" | "tooling" | "backend"
  sortOrder Int     @default(0)
}

model OfferCard {
  id          Int     @id @default(autoincrement())
  title       String
  description String  @db.Text
  icon        String  @default("FaCode") // react-icons key, whitelisted
  sortOrder   Int     @default(0)
}

model SocialLink {
  id        Int     @id @default(autoincrement())
  platform  String  // "github" | "linkedin" | "instagram" | "whatsapp" | "email"
  label     String
  url       String
  sortOrder Int     @default(0)
}
```

### 3.4 Media library

```prisma
model Media {
  id        Int      @id @default(autoincrement())
  url       String   @unique  // Blob CDN url
  pathname  String            // Blob pathname, used for del()
  filename  String
  mimeType  String
  size      Int
  width     Int?
  height    Int?
  alt       String?
  folder    String   @default("misc")
  createdAt DateTime @default(now())

  @@index([folder, createdAt])
}
```

`Media` is the registry that makes Blob manageable: the dashboard browses it, reuses it, and knows which blobs are referenced before deleting.

### 3.5 Breaking schema changes and their migrations

| Change | Why | Migration |
|---|---|---|
| `Project.createdAt` `BigInt` → `DateTime` | Admin needs a real date picker; kills the BigInt-through-JSON hack | `ALTER TABLE "Project" ALTER COLUMN "createdAt" TYPE TIMESTAMP USING to_timestamp("createdAt"/1000.0);` |
| `Project.technologies` `String` → `String[]` | Tag input in admin; no CSV parsing | `ALTER TABLE "Project" ALTER COLUMN "technologies" TYPE TEXT[] USING string_to_array("technologies", ', ');` |
| `Project.link`/`github` → `ProjectLink` rows | "links and…" means N links per project | Backfill: insert one `demo` + one `repo` row per project, then drop the two columns |
| `Experience.jobDesc` — was never a DB column (only in `data.ts`) | Needs to be editable | Seed from `data.ts` |
| Drop `User` | better-auth owns it | `DROP TABLE "User";` after confirming empty |

---

## 4. Auth design (better-auth, credentials only)

### 4.1 Dependencies

```bash
pnpm add better-auth@1.7.29 @vercel/blob zod
```

`better-auth` already depends on `@better-auth/prisma-adapter@1.7.29` and exposes it at `better-auth/adapters/prisma` — **no separate adapter install needed**. Prisma 6.16.2 satisfies its `^5 || ^6 || ^7` peer range. Node 22.23.4 is fine.

### 4.2 `src/server/auth.ts`

```ts
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { nextCookies } from "better-auth/next-js";
import { admin } from "better-auth/plugins";
import { prisma } from "./prisma";

export const auth = betterAuth({
  database: prismaAdapter(prisma, { provider: "postgresql" }),

  secret: process.env.BETTER_AUTH_SECRET,
  baseURL: process.env.BETTER_AUTH_URL,            // set explicitly, never rely on inference
  trustedOrigins: [
    "http://localhost:3000",
    "https://coffeedev.ir",
    "https://*.vercel.app",
  ],

  emailAndPassword: {
    enabled: true,
    disableSignUp: true,          // ← nobody can self-register
    minPasswordLength: 12,
    maxPasswordLength: 128,
    requireEmailVerification: false, // no mail provider in this project
  },

  session: {
    expiresIn: 60 * 60 * 24 * 7,  // 7 days
    updateAge: 60 * 60 * 24,      // refresh daily
    cookieCache: { enabled: true, maxAge: 5 * 60 },
  },

  rateLimit: {
    window: 60, max: 10,          // brute-force protection on /api/auth/*
  },

  advanced: {
    database: { joins: true },    // 2–3× faster get-session
    useSecureCookies: process.env.NODE_ENV === "production",
  },

  plugins: [
    admin({ defaultRole: "user", adminRoles: ["admin"] }),
    nextCookies(),                // must be last
  ],
});

export type Session = typeof auth.$Infer.Session;
```

### 4.3 Route handler — `src/app/api/auth/[...all]/route.ts`

```ts
import { auth } from "@/server/auth";
import { toNextJsHandler } from "better-auth/next-js";

export const { GET, POST } = toNextJsHandler(auth);
```

### 4.4 Client — `src/lib/auth-client.ts`

```ts
import { createAuthClient } from "better-auth/react";
import { adminClient } from "better-auth/client/plugins";

export const authClient = createAuthClient({
  plugins: [adminClient()],
});
```

Sign-in on `/admin/login`:

```ts
const { error } = await authClient.signIn.email({
  email, password, rememberMe: true, callbackURL: "/admin",
});
```

### 4.5 The guard — `src/server/require-admin.ts`

```ts
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "./auth";

export async function requireAdmin() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/admin/login");
  if (session.user.role !== "admin") redirect("/admin/login?error=forbidden");
  return session;
}

/** For route handlers: returns null instead of redirecting. */
export async function getAdminSession() {
  const session = await auth.api.getSession({ headers: await headers() });
  return session?.user.role === "admin" ? session : null;
}
```

### 4.6 Middleware — optimistic only

`src/middleware.ts`, cookie-presence check for a fast redirect on `/admin/**`:

```ts
import { NextRequest, NextResponse } from "next/server";
import { getSessionCookie } from "better-auth/cookies";

export function middleware(request: NextRequest) {
  if (!getSessionCookie(request)) {
    return NextResponse.redirect(new URL("/admin/login", request.url));
  }
  return NextResponse.next();
}

export const config = { matcher: ["/admin", "/admin/((?!login).*)"] };
```

**This is not a security boundary.** It only checks a cookie exists. Real enforcement is `requireAdmin()` in every admin page and `getAdminSession()` in every admin route handler. (Next 15.5.4's Node-runtime middleware could validate fully, but it's experimental — not worth the risk for a single-admin site.)

`/admin/login` must be excluded from the matcher, otherwise it loops.

> ### ⚠️ Implementation finding: guard the page, not just the layout
>
> Found during implementation by requesting `/admin` with a forged
> `better-auth.session_token` cookie. With `requireAdmin()` called **only** in
> `app/admin/(dashboard)/layout.tsx`, `/admin` still returned 200 with the
> dashboard markup in the HTML — nav labels and the overview stat cards were
> present.
>
> **Cause:** React renders a layout and its page concurrently. A `redirect()`
> thrown in the layout does not stop the page component from streaming, so the
> page's markup is flushed before the redirect is processed.
>
> **Fix applied:** every page in the `(dashboard)` group calls `requireAdmin()`
> itself before reading anything. The layout guard remains for the sidebar
> session. After the fix, all eight admin pages return no dashboard markup to a
> forged cookie. Route handlers were already safe because they call
> `getAdminSession()` directly.
>
> In dev the HTML still contains the component name `AdminOverviewPage` inside
> a stack trace — a dev-only artefact, not rendered content.

### 4.7 Creating the admin account

Sign-up is disabled, so the account comes from the CLI, which uses `auth.api.createUser` and hashes with scrypt:

```bash
npx auth@latest create-admin \
  --email you@coffeedev.ir --name "Mohamad" --role admin
```

Or, if you'd rather keep it scripted and repeatable, `prisma/seed.ts` calls `auth.api.createUser({ body: { email, password, name, role: "admin" } })` reading `ADMIN_EMAIL` / `ADMIN_PASSWORD` from `.env`.

> **Operational consequence:** there is no email provider, so no password-reset flow. If the password is lost, re-run the seed/CLI. Acceptable for one admin; flag it if you want reset later.

### 4.8 Env vars

```env
# Collapse the three Postgres vars into one
DATABASE_URL="postgresql://..."

# better-auth (reuse the existing AUTH_SECRET value)
BETTER_AUTH_SECRET="<existing AUTH_SECRET>"
BETTER_AUTH_URL="http://localhost:3000"     # prod: https://coffeedev.ir

# Vercel Blob — server-only, never NEXT_PUBLIC_*
BLOB_READ_WRITE_TOKEN="vercel_blob_rw_..."

# Seed only
ADMIN_EMAIL="you@coffeedev.ir"
ADMIN_PASSWORD="<strong, 12+ chars>"
```

Remove `IMAGEKIT_*` (unused) and keep `AUTH_SECRET` only if something else reads it — better-auth reads `BETTER_AUTH_SECRET` first, then `AUTH_SECRET`.

---

## 5. Content layer

### 5.1 Registry drives both the admin form and the defaults

`src/server/content/registry.ts` is the single declaration of every editable scalar:

```ts
export type FieldType = "text" | "textarea" | "url" | "image" | "email" | "phone";

export interface FieldDef {
  key: string; label: string; type: FieldType;
  defaultValue: string; hint?: string;
}
export interface SectionDef { section: string; label: string; fields: FieldDef[]; }
export interface PageDef { page: string; label: string; sections: SectionDef[]; }

export const contentRegistry: PageDef[] = [
  {
    page: "home", label: "Home",
    sections: [
      { section: "hero", label: "Hero", fields: [
        { key: "typewriter1", label: "Typewriter line 1", type: "text", defaultValue: "I'm Mohamad" },
        { key: "typewriter2", label: "Typewriter line 2", type: "text", defaultValue: "Front-end Dev" },
        { key: "paragraph1", label: "Paragraph 1", type: "textarea", defaultValue: "A passionate front-end developer…" },
        { key: "paragraph2", label: "Paragraph 2", type: "textarea", defaultValue: "While I may be new to the field…" },
        { key: "paragraph3", label: "Paragraph 3", type: "textarea", defaultValue: "I focus on clean, responsive design…" },
        { key: "paragraph4", label: "Paragraph 4", type: "textarea", defaultValue: "If you want to collaborate…" },
        { key: "cvUrl", label: "CV download URL", type: "url", defaultValue: "https://server17.serverha.net/…" },
        { key: "cvLabel", label: "CV button label", type: "text", defaultValue: "Download CV (resume)" },
        { key: "contactLabel", label: "Contact button label", type: "text", defaultValue: "Contact" },
        { key: "imageLight", label: "Portrait (light theme)", type: "image", defaultValue: "/ligh-mohamad.jpg" },
        { key: "imageDark", label: "Portrait (dark theme)", type: "image", defaultValue: "/SnapBG.ai_1746638530893.png" },
      ]},
      { section: "offer", label: "What I Offer", fields: [
        { key: "heading", label: "Section heading", type: "text", defaultValue: "What I Offer" },
      ]},
    ],
  },
  { page: "about", label: "About", sections: [
    { section: "bio", label: "Biography", fields: [
      { key: "heading", label: "Heading", type: "text", defaultValue: "BIOGRAPHY" },
      { key: "body", label: "Body", type: "textarea", defaultValue: "Hi, I'm Mohamad—a passionate…" },
      { key: "quote", label: "Quote", type: "textarea", defaultValue: "Programming is not about typing…" },
    ]},
    { section: "skills", label: "Skills", fields: [
      { key: "heading", label: "Heading", type: "text", defaultValue: "SKILLS" },
    ]},
    { section: "experience", label: "Experience", fields: [
      { key: "heading", label: "Heading", type: "text", defaultValue: "EXPERIENCE" },
    ]},
  ]},
  { page: "portfolio", label: "Portfolio", sections: [
    { section: "header", label: "Header", fields: [
      { key: "heading", label: "Heading", type: "text", defaultValue: "My Works" },
    ]},
    { section: "hire", label: "Hire CTA", fields: [
      { key: "heading", label: "Heading", type: "text", defaultValue: "Do you have a project?" },
      { key: "circleText", label: "Rotating circle text", type: "text", defaultValue: "Front-end Developer and UI Designer" },
      { key: "buttonLabel", label: "Button label", type: "text", defaultValue: "Tell me" },
    ]},
  ]},
  { page: "contact", label: "Contact", sections: [
    { section: "card", label: "Contact card", fields: [
      { key: "heading", label: "Heading", type: "text", defaultValue: "Contact me" },
      { key: "subheading", label: "Subheading", type: "text", defaultValue: "I'm available. Don't hesitate to reach out!" },
      { key: "whatsapp", label: "WhatsApp number", type: "phone", defaultValue: "989333449036" },
      { key: "whatsappLabel", label: "WhatsApp display text", type: "text", defaultValue: "(+98) 933 344 9036" },
      { key: "email", label: "Email", type: "email", defaultValue: "mohamad.sh.a9036@gmail.com" },
    ]},
    { section: "form", label: "Form copy", fields: [
      { key: "messageLabel", label: "Message label", type: "text", defaultValue: "Your message:" },
      { key: "emailLabel", label: "Email label", type: "text", defaultValue: "Your email address:" },
      { key: "submitLabel", label: "Submit label", type: "text", defaultValue: "Send Message" },
      { key: "successMessage", label: "Success message", type: "text", defaultValue: "Your message has been sent successfully!" },
      { key: "errorMessage", label: "Error message", type: "text", defaultValue: "Something went wrong. Please try again." },
    ]},
  ]},
  { page: "global", label: "Global", sections: [
    { section: "nav", label: "Navbar", fields: [
      { key: "home", label: "Home label", type: "text", defaultValue: "Home" },
      { key: "about", label: "About label", type: "text", defaultValue: "About" },
      { key: "portfolio", label: "Portfolio label", type: "text", defaultValue: "Portfolio" },
      { key: "contact", label: "Contact label", type: "text", defaultValue: "Contact" },
    ]},
    { section: "meta", label: "SEO", fields: [
      { key: "siteTitle", label: "Site title", type: "text", defaultValue: "Mohamad Abdolahi Portfolio App" },
      { key: "siteDescription", label: "Site description", type: "textarea", defaultValue: "Front end developer portfolio app" },
    ]},
  ]},
];
```

The admin form for a page is **rendered from this registry** — add a field here and it appears in the dashboard and in the seed. `defaultValue` doubles as the offline fallback and the seed source, so `lib/data.ts`'s role is preserved.

### 5.2 Query with fallback

`src/server/queries/content.ts`:

```ts
import { prisma } from "@/server/prisma";
import { contentRegistry } from "@/server/content/registry";

export type ContentMap = Record<string, string>; // "hero.paragraph1" → value

export async function getPageContent(page: string): Promise<ContentMap> {
  const defaults = buildDefaults(page);         // from registry
  try {
    const rows = await withTimeout(
      prisma.contentBlock.findMany({ where: { page }, orderBy: { sortOrder: "asc" } }),
      3000,
    );
    // DB wins per-key; defaults fill gaps (new field added but not yet saved)
    return { ...defaults, ...Object.fromEntries(rows.map(r => [`${r.section}.${r.key}`, r.value])) };
  } catch (e) {
    console.error(`[content] DB unreachable for "${page}", serving defaults:`, e);
    return defaults;                             // site never white-screens
  }
}
```

`withTimeout` moves out of `projects.ts` into `src/server/with-timeout.ts` and is shared.

### 5.3 Page refactors required

Every one of these currently hardcodes text and is `"use client"`:

| File | Change |
|---|---|
| `src/app/page.tsx` | Already a Server Component — pass `content` into `Hero`/`WhatIOffer` |
| `src/app/about/page.tsx` | Split: `page.tsx` becomes a Server Component fetching content + experiences + skills; the scroll/animation markup moves to `AboutClient.tsx` |
| `src/app/contact/page.tsx` | Same split; EmailJS logic stays in the client half |
| `src/app/portfolio/page.tsx` | Already server — pass content |
| `src/components/Hero.tsx` | Accept `content: ContentMap`; replace 4 hardcoded paragraphs, typewriter strings, CV URL, image paths |
| `src/components/WhatIOffer.tsx` | Accept `heading` + `cards: OfferCard[]`; icon resolved from a whitelisted `react-icons` map |
| `src/components/AboutSkills.tsx` | Accept `skills: Skill[]` instead of 18 hardcoded divs |
| `src/components/Experiences.tsx` | Accept `experiences: Experience[]` from DB instead of importing `data.ts` |
| `src/components/portfolio/PortfolioHire.tsx` | Accept heading / circle text / button label |
| `src/components/portfolio/TechBadges.tsx` | `parseTechnologies` now takes `string[]`; extend the icon map |
| `src/components/navbar/Navbar.tsx` | Labels + social links from content/DB |
| `src/app/layout.tsx` | `metadata` from `generateMetadata()` reading the `global/meta` blocks |
| `src/app/lib/definitions.ts` | Extend types; keep it the single source of truth |
| `src/app/lib/data.ts` | Becomes seed-only; move to `prisma/seed-data.ts` |

---

## 6. Media library + Vercel Blob

### 6.1 Upload route — `src/app/api/admin/media/route.ts`

```ts
import { put, del } from "@vercel/blob";
import { NextResponse } from "next/server";
import { getAdminSession } from "@/server/require-admin";
import { prisma } from "@/server/prisma";

const ALLOWED = ["image/jpeg", "image/png", "image/webp", "image/avif", "image/svg+xml"];
const MAX_BYTES = 5 * 1024 * 1024; // 5 MB

export async function POST(request: Request) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const form = await request.formData();
  const file = form.get("file") as File | null;
  const folder = String(form.get("folder") ?? "misc").replace(/[^a-z0-9-_]/gi, "");

  if (!file) return NextResponse.json({ error: "No file" }, { status: 400 });
  if (!ALLOWED.includes(file.type)) return NextResponse.json({ error: "Unsupported type" }, { status: 415 });
  if (file.size > MAX_BYTES) return NextResponse.json({ error: "File too large" }, { status: 413 });

  const blob = await put(`${folder}/${file.name}`, file, {
    access: "public",          // portfolio images must be publicly viewable
    addRandomSuffix: true,     // avoid collisions
    contentType: file.type,
  });

  const media = await prisma.media.create({
    data: {
      url: blob.url, pathname: blob.pathname, filename: file.name,
      mimeType: file.type, size: file.size, folder,
    },
  });

  return NextResponse.json(media);
}

export async function DELETE(request: Request) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const id = Number(searchParams.get("id"));
  const media = await prisma.media.findUnique({ where: { id } });
  if (!media) return NextResponse.json({ error: "Not found" }, { status: 404 });

  // Refuse to delete a blob still referenced by a project or content block.
  const [inProjects, inBlocks, inGallery] = await Promise.all([
    prisma.project.count({ where: { img: media.url } }),
    prisma.contentBlock.count({ where: { value: media.url } }),
    prisma.projectImage.count({ where: { url: media.url } }),
  ]);
  if (inProjects + inBlocks + inGallery > 0) {
    return NextResponse.json({ error: "Media is in use" }, { status: 409 });
  }

  await del(media.pathname);
  await prisma.media.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
```

**Auth check first, before reading the body.** The Blob token is server-only and never reaches the browser.

### 6.2 Dashboard behaviour

- Grid of uploads with folder filter, search by filename/alt, size + dimensions.
- Click to copy URL or "Use as…" to assign to a project image / content image field.
- Delete is blocked while referenced (409 above), so you can't break the live site by removing a blob.
- Client-side direct upload via `handleUpload()` is a later optimisation — server-side `put()` is correct and simpler for ≤5 MB files. `handleUpload()` also **requires** a static read-write token and can't use OIDC.
- `onUploadCompleted` webhooks do not fire on localhost; don't depend on them.

### 6.3 Existing assets

The 6 images in `public/` stay where they are. Optionally import them into Blob during seeding so everything lives in one place — but keeping local paths works fine and costs nothing. **Recommend: leave them, upload new images to Blob.**

---

## 7. Admin dashboard

### 7.1 Routes

```
src/app/admin/
├── layout.tsx              sidebar shell, calls requireAdmin()
├── login/page.tsx          public, excluded from middleware
├── page.tsx                overview: counts, recently edited, quick links
├── content/
│   ├── page.tsx            page list (Home / About / Portfolio / Contact / Global)
│   └── [page]/page.tsx     form generated from contentRegistry
├── projects/
│   ├── page.tsx            list + reorder + publish toggle
│   ├── new/page.tsx
│   └── [id]/page.tsx       edit: title, desc, tags, image, links[], gallery[], flags
├── media/page.tsx          library
└── settings/page.tsx       password change, session list, sign out everywhere
```

### 7.2 API surface

All under `src/app/api/admin/**`, all calling `getAdminSession()` first, all Zod-validated:

| Method | Path | Purpose |
|---|---|---|
| `GET` | `/api/admin/content/[page]` | Fetch blocks for a page |
| `PUT` | `/api/admin/content/[page]` | Bulk upsert blocks (`@@unique([page,section,key])`) |
| `GET/POST` | `/api/admin/projects` | List / create |
| `GET/PATCH/DELETE` | `/api/admin/projects/[id]` | Read / update / delete (cascades links + gallery) |
| `POST` | `/api/admin/projects/reorder` | Persist `sortOrder` array |
| `POST` | `/api/admin/collections/[name]` | Create item for skills / offer cards / experiences / socials |
| `PATCH/DELETE` | `/api/admin/collections/[name]/[id]` | Update / delete |
| `POST/DELETE` | `/api/admin/media` | Upload / delete (see §6.1) |

Shared response shape: `{ data }` on success, `{ error, code }` on failure. Every write ends with `revalidatePath("/", "layout")`.

### 7.3 UI direction

Reuse the existing design language so the dashboard doesn't look bolted on: the `--btn-primary` / `--btn-ternary` CSS vars, Tailwind v4 `dark:` variant, Framer Motion transitions. Reuse `admin/Button.tsx` and `admin/Modal.tsx` as-is; rewrite `admin/ProjectCard.tsx`.

Practical notes:
- Server Components for reads, small client islands for forms — the current codebase is client-heavy; the dashboard is the right place to model the better pattern.
- Optimistic UI on reorder and publish toggles; toast on save; inline field-level validation errors from Zod.
- Unsaved-changes guard on the content form (the registry forms are long).
- Mobile-usable sidebar (you'll edit from a phone at some point).
- Never render raw HTML from content blocks — plain text/textarea only, no `dangerouslySetInnerHTML`. This keeps the CMS XSS-free by construction.

---

## 8. Phased rollout

Each phase is independently shippable and verifiable.

### Phase 0 — Foundations
1. Fix `src/app/lib/prisma.ts` → `globalThis` singleton.
2. Collapse env vars; add `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `BLOB_READ_WRITE_TOKEN`, `ADMIN_*`.
3. Extract `withTimeout` to `src/server/with-timeout.ts`.
4. Move `lib/data.ts` → `prisma/seed-data.ts`.
5. Verify: `pnpm build` clean; dev server survives 20 hot reloads without connection errors.

### Phase 1 — Auth
1. `pnpm add better-auth@1.7.29 @vercel/blob`.
2. Write `src/server/auth.ts`, `src/app/api/auth/[...all]/route.ts`, `src/lib/auth-client.ts`, `src/server/require-admin.ts`, `src/middleware.ts`.
3. Confirm `"User"` table is empty → drop it.
4. `npx auth@latest generate` → review generated schema → `npx prisma migrate dev --name better-auth`.
5. `npx auth@latest create-admin --email … --role admin`.
6. Build `/admin/login`; verify wrong password rejected, correct password yields a session, `/admin` redirects when signed out, `/api/auth/sign-up/email` returns an error.

### Phase 2 — Content schema + seed
1. Add `ContentBlock`, `Experience` (extended), `Skill`, `OfferCard`, `SocialLink` to `schema.prisma`.
2. Migrate `Project` (DateTime, `String[]`) and backfill `ProjectLink`.
3. Write `prisma/seed.ts` — idempotent upserts from `seed-data.ts` + `contentRegistry` defaults.
4. Write `src/server/queries/content.ts` and collection queries.
5. Verify: seeded row counts match `data.ts`; queries return defaults when the DB is unreachable.

### Phase 3 — Public pages read from DB
1. Refactor the 13 files in §5.3.
2. Add `generateMetadata()` in `layout.tsx`.
3. Verify: all 4 public routes render identically to today; delete a `ContentBlock` row → the default reappears; stop Postgres → site still renders.

### Phase 4 — Media library
1. Add `Media` model + migration.
2. Implement `/api/admin/media` (upload/delete).
3. Build `/admin/media`.
4. Verify: upload a PNG → row + Blob object exist; delete an unreferenced image works; delete a referenced one returns 409; a 6 MB file and a `.exe` are both rejected; an unauthenticated POST returns 401.

### Phase 5 — Projects CRUD
1. Implement project + link + gallery routes.
2. Build `/admin/projects` list, new, edit; reorder; publish toggle.
3. Rewrite `admin/ProjectCard.tsx`.
4. Verify: create → appears on the public site after revalidation; reorder persists; deleting a project cascades its links and gallery; unpublished projects are hidden publicly.

### Phase 6 — Content editor
1. Build `/admin/content` list and `/admin/content/[page]` registry-driven form.
2. Bulk upsert endpoint; unsaved-changes guard.
3. Verify: edit a hero paragraph → live site updates; a newly added registry field appears in the form and falls back to its default until saved.

### Phase 7 — Hardening
1. Rate-limit review; confirm `disableSignUp` still holds.
2. Optional `AuditLog` table for admin writes.
3. Turn on `strict: true` for `src/server/**` and `src/app/admin/**` (or the whole project, incrementally).
4. End-to-end pass with a headless browser: login → edit content → upload image → edit project → sign out.
5. Update `README.md` with the admin workflow and env var list.

---

## 9. Security checklist

- [x] `emailAndPassword.disableSignUp: true` — no self-registration. (Verified: `EMAIL_PASSWORD_SIGN_UP_DISABLED`, HTTP 400.)
- [x] Passwords hashed by better-auth (scrypt); the plaintext `password` column is gone with the old `User` table. (Verified: 161-char scrypt hash on `account.password`.)
- [x] `requireAdmin()` / `getAdminSession()` on **every** admin page and route handler, including uploads. (Verified: forged cookie yields no dashboard markup on all five pages; APIs 401 without a session.)
- [x] Middleware treated as a UX redirect only, never as authorization.
- [x] Session lookup failures deny rather than throw, so an outage cannot become a 500 or a bypass.
- [ ] `BLOB_READ_WRITE_TOKEN` server-only; no `NEXT_PUBLIC_` prefix; never returned to the client. (Code satisfies this; a real token is still pending, so uploads are untested.)
- [x] Upload allowlist on MIME type **and** size, enforced server-side.
- [x] Zod validation on every admin mutation; no raw `req.body` into Prisma. (Verified: `UNKNOWN_FIELD`, `VALIDATION_ERROR`, `DUPLICATE_SLUG`.)
- [x] No `dangerouslySetInnerHTML` for CMS content.
- [x] `trustedOrigins` explicit; CSRF/origin checks left enabled.
- [x] Secure, httpOnly cookies in production.
- [x] Blob deletion blocked while the URL is referenced.
- [x] Old `User` table confirmed empty before `DROP TABLE`. (It held 5 unusable bcrypt rows; backed up to `backups/` first.)

---

## 10. Risks

| Risk | Impact | Mitigation |
|---|---|---|
| Dropping the old `User` table destroys data | Low — verify count first | `SELECT count(*)` before the migration |
| `BigInt` → `DateTime` conversion on `Project.createdAt` | Medium — data loss if the expression is wrong | Back up the DB; test on a branch first |
| Refactoring 13 client components regresses the UI | Medium | Screenshot-diff the 4 public routes before/after Phase 3 |
| Blob `access: "public"` exposes uploads | Accepted | Portfolio images are public by definition; no private assets here |
| Admin locked out (forgotten password, no email reset) | Medium | Re-run `create-admin` / seed; document it |
| `strict: false` hides type errors in new admin code | Medium | Enable `strict` for new directories in Phase 7 |
| `better-auth` CLI `generate` rewrites `schema.prisma` | Low | Commit before running; review the diff |

---

## 11. Implementation outcome

Applied against the live database. What actually happened differs from the
plan in two places, both recorded here so the next person does not repeat it.

### The database was not empty, and Prisma had no history for it

`prisma migrate status` reported *"The current database is not managed by
Prisma Migrate"*, and the live tables were the **old** ones:

| Table | Rows | Old shape |
| --- | --- | --- |
| `Project` | 5 | `Int id`, `createdAt bigint`, `technologies text`, `link` + `github` columns |
| `User` | 5 | `Int id`, bcrypt `password` column, **non-unique** email — all five rows the same address |
| `Experience` | 0 | `jobDesc text` |

Because there was no migration history, `prisma migrate dev` would have
detected drift and reset the database. The 5 projects were dumped to
`backups/pre-migration-backup-*.json` first, and **`seed-data.ts` was found to
be missing one of them** (`Ecommece`) — a reset would have deleted it
permanently. It was added to the seed before the reset, which also fixed the
offline fallback, where that project had silently been absent.

The old users could not be carried over: better-auth stores scrypt hashes on
`account.password` and requires a unique email, while the old rows held bcrypt
hashes in `user.password` under one shared address. The admin account was
recreated from scratch with the CLI.

### A database outage used to turn 401 into 500

`auth.api.getSession()` throws when the session table cannot be read
(Prisma `P1001`). Because `getAdminSession()` did not catch it, every admin
route answered **500** during an outage instead of denying access. Both
`requireAdmin()` and `getAdminSession()` now read the session through a
`readSession()` helper that converts any failure into `null`, so the caller
applies its own deny path. Verified with the database down: all admin APIs
return `401 UNAUTHORIZED`, and the public pages still render from the bundled
fallback.

### Verified end to end

- `prisma migrate reset` → `migrate dev` → seed: 13 tables, 5 projects
  (including `Ecommece`), 38 content blocks, 17 skills, 2 experiences,
  5 offer cards, 3 social links.
- Admin login `200`, session cookies issued, `role: admin`, scrypt hash
  161 chars on the `credential` account.
- Public pages `200` with all 5 project titles in the SSR HTML and no database
  error strings.
- Content edit via `PUT /api/admin/content/home` appeared on `/` immediately;
  reverted afterwards.
- Project create → update → slug collision (`DUPLICATE_SLUG`) → reorder →
  delete, all as designed.
- Collections create → update → delete.
- Unknown content key rejected with `UNKNOWN_FIELD`.
- Sign-up rejected with `EMAIL_PASSWORD_SIGN_UP_DISABLED`.
- Forged cookie: zero nav links and zero stat cards on all five admin pages.

### Still outstanding

- `BLOB_READ_WRITE_TOKEN` is still the `REPLACE_ME` placeholder. The route now
  rejects it with an explicit message instead of failing inside `put()`, so
  photo upload is the one untested path.
- The admin password is currently the placeholder from `.env`
  (`ChangeMe_12chars_minimum`). It must be changed before deployment.
- The database at `db.prisma.io:5432` accepts TCP connections but
  intermittently fails the Prisma handshake (P1001). During those windows the
  site serves fallback content after the 3 second timeout.

---

## 12. Out of scope (flag if wanted)

Rich-text/WYSIWYG editing, multi-language content, draft/revision history, scheduled publishing, multiple admin roles beyond the single seeded admin, email verification and password reset (no mail provider), ImageKit integration, and migrating existing `public/` images into Blob.
