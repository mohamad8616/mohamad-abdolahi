import prisma from "./prisma";
import { items as fallbackProjects } from "./data";
import type { Project } from "./definitions";

/**
 * The page renders on the server, so a dead database must not block the
 * response. Without this bound, every request waits out the Prisma connection
 * timeout before falling back.
 */
const DB_TIMEOUT_MS = 3000;

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return Promise.race([
    promise,
    new Promise<never>((_, reject) =>
      setTimeout(
        () => reject(new Error(`Database did not respond within ${ms}ms`)),
        ms,
      ),
    ),
  ]);
}

/**
 * Server-only data access for projects.
 *
 * Replaces the /api/data route: the page renders on the server with the data
 * already in hand, so there is no client fetch, no loading gap, and no
 * BigInt-through-JSON hack. The fallback keeps the site usable when the
 * database is unreachable.
 */
export async function getProjects(): Promise<Project[]> {
  try {
    const rows = await withTimeout(
      prisma.project.findMany({ orderBy: { id: "asc" } }),
      DB_TIMEOUT_MS,
    );

    if (rows.length === 0) {
      throw new Error("No projects returned from the database");
    }

    // Prisma types createdAt as BigInt; the UI works in epoch milliseconds.
    return rows.map((row) => ({
      ...row,
      createdAt: Number(row.createdAt),
    }));
  } catch (error) {
    console.error(
      "Database query failed, serving fallback projects:",
      error instanceof Error ? error.message : error,
    );

    return fallbackProjects.map((project, index) => ({
      id: index + 1,
      ...project,
    }));
  }
}
