import { prisma } from "@/server/prisma";
import { withTimeout } from "@/server/with-timeout";
import { items as fallbackProjects } from "../../../prisma/seed-data";import type { Project } from "@/server/definitions";

/**
 * Server-only data access for projects.
 *
 * The page renders on the server with the data already in hand, so there is
 * no client fetch, no loading gap, and no BigInt-through-JSON hack. The
 * fallback keeps the site usable when the database is unreachable.
 */
export async function getProjects(): Promise<Project[]> {
  try {
    const rows = await withTimeout(
      prisma.project.findMany({ orderBy: { id: "asc" } }),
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
