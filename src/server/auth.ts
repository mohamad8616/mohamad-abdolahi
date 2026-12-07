import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { nextCookies } from "better-auth/next-js";
import { admin } from "better-auth/plugins";
import { prisma } from "@/server/prisma";

/**
 * Better Auth — credentials only.
 *
 * Public sign-up is disabled: the only account is the seeded admin, created by
 * `npx auth@latest create-admin` or `prisma/seed.ts`. Anyone hitting
 * /api/auth/sign-up/email gets an error, so the dashboard cannot be
 * self-registered into.
 */
export const auth = betterAuth({
  database: prismaAdapter(prisma, { provider: "postgresql" }),

  // Better Auth reads BETTER_AUTH_SECRET, then AUTH_SECRET. Set explicitly so
  // a missing secret fails loudly rather than falling back to a default.
  secret: process.env.BETTER_AUTH_SECRET ?? process.env.AUTH_SECRET,
  baseURL: process.env.BETTER_AUTH_URL,
  // Only origins this deployment actually serves. `https://*.vercel.app` used
  // to be here, which trusted *every* deployment on the platform — anyone can
  // publish one — as a valid origin for auth requests. Preview deployments can
  // opt back in by naming their origin explicitly.
  trustedOrigins: [
    ...(process.env.BETTER_AUTH_URL ? [process.env.BETTER_AUTH_URL] : []),
    ...(process.env.BETTER_AUTH_TRUSTED_ORIGIN
      ? [process.env.BETTER_AUTH_TRUSTED_ORIGIN]
      : []),
    ...(process.env.NODE_ENV === "production" ? [] : ["http://localhost:3000"]),
  ],

  emailAndPassword: {
    enabled: true,
    disableSignUp: true,
    minPasswordLength: 12,
    maxPasswordLength: 128,
    // No mail provider in this project, so verification and password reset
    // are not wired up. Recovery is re-running create-admin / the seed.
    requireEmailVerification: false,
  },

  session: {
    expiresIn: 60 * 60 * 24 * 7, // 7 days
    updateAge: 60 * 60 * 24, // refresh the cookie once a day
    cookieCache: { enabled: true, maxAge: 5 * 60 },
  },

  rateLimit: {
    window: 60,
    max: 10,
  },

  advanced: {
    // Joins cut get-session round trips roughly 2-3x.
    database: { joins: true },
    useSecureCookies: process.env.NODE_ENV === "production",
  },

  plugins: [
    admin({ defaultRole: "user", adminRoles: ["admin"] }),
    // Must stay last: it applies Set-Cookie headers to server action responses.
    nextCookies(),
  ],
});

export type Session = typeof auth.$Infer.Session;
