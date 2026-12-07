import { prisma } from "@/server/prisma";
import {
  DB_TIMEOUT_MS,
  isDbTimeout,
  withTimeout,
} from "@/server/with-timeout";
import { logOnce } from "@/server/log-once";
import { items as fallbackProjects } from "../../../prisma/seed-data";
import type { Project, ProjectSeed } from "@/server/definitions";

const LINK_INCLUDE = {
  links: { orderBy: { sortOrder: "asc" } },
  images: { orderBy: { sortOrder: "asc" } },
} as const;

/** The seed file keeps the flat link/github shape; the UI wants a links array. */
function seedToProject(seed: ProjectSeed, index: number): Project {
  return {
    id: index + 1,
    slug: slugify(seed.title),
    title: seed.title,
    desc: seed.desc,
    img: seed.img,
    technologies: seed.technologies
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean),
    featured: false,
    published: true,
    sortOrder: index,
    createdAt: seed.createdAt,
    links: [
      { label: "Live Demo", url: seed.link, kind: "demo", sortOrder: 0 },
      { label: "Source Code", url: seed.github, kind: "repo", sortOrder: 1 },
    ],
    images: [],
  };
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/**
 * Server-only data access for projects.
 *
 * The page renders on the server with the data already in hand, so there is
 * no client fetch and no loading gap. The seed fallback is for a *failed* read
 * only: an empty result is a legitimate state (every project unpublished or
 * deleted) and must render as empty.
 */
export async function getProjects(): Promise<Project[]> {
  try {
    const rows = await withTimeout(
      prisma.project.findMany({
        where: { published: true },
        orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
        include: LINK_INCLUDE,
      }),
    );

    // No empty-result check here on purpose. Throwing when the table held zero
    // published rows dropped the request into the catch block below, so
    // unpublishing or deleting every project made the seed projects reappear
    // on the public site with no way to get rid of them.

    // The DB column is DateTime; the UI works in epoch milliseconds.
    return rows.map((row) => ({
      ...row,
      createdAt: row.createdAt.getTime(),
    }));
  } catch (error) {
    const slow = isDbTimeout(error);
    logOnce(
      `projects:list:${slow ? "timeout" : "error"}`,
      slow ? "warn" : "error",
      slow
        ? `[projects] database did not answer within ${DB_TIMEOUT_MS}ms — serving the bundled seed projects. Raise DB_TIMEOUT_MS if the connection is merely slow.`
        : "[projects] query failed — serving the bundled seed projects:",
      error instanceof Error ? error.message : error,
    );

    return fallbackProjects.map(seedToProject);
  }
}

/** Admin list: includes unpublished projects. */
export async function getAllProjects(): Promise<Project[]> {
  const rows = await prisma.project.findMany({
    orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
    include: LINK_INCLUDE,
  });

  return rows.map((row) => ({
    ...row,
    createdAt: row.createdAt.getTime(),
  }));
}
