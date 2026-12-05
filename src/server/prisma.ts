import { PrismaClient } from "@prisma/client";

/**
 * A single PrismaClient per process.
 *
 * Next.js re-evaluates modules on every hot reload in dev. Without this guard
 * each evaluation opens a fresh connection pool, and after a handful of saves
 * Postgres rejects new connections with "too many clients already". The
 * instance is cached on globalThis in dev and left alone in production, where
 * the module graph is evaluated once per server process.
 */
const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient;
};

export const prisma = globalForPrisma.prisma ?? new PrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}

export default prisma;
