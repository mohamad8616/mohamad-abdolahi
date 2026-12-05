import React from "react";
import { prisma } from "@/server/prisma";
import { withTimeout } from "@/server/with-timeout";
import ProjectList from "./ProjectList";
import type { Project } from "@/server/definitions";

export const dynamic = "force-dynamic";

export default async function ProjectsPage() {
  let projects: Project[] = [];

  try {
    const rows = await withTimeout(
      prisma.project.findMany({
        orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
        include: {
          links: { orderBy: { sortOrder: "asc" } },
          images: { orderBy: { sortOrder: "asc" } },
        },
      }),
      5000,
    );

    projects = rows.map((row) => ({ ...row, createdAt: row.createdAt.getTime() }));
  } catch (error) {
    console.error("[projects] page query failed:", error);
  }

  return <ProjectList initialProjects={projects} />;
}
