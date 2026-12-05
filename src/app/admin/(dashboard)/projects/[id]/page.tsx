import React from "react";
import { notFound } from "next/navigation";
import { prisma } from "@/server/prisma";
import { withTimeout } from "@/server/with-timeout";
import ProjectForm from "../ProjectForm";
import type { Project } from "@/server/definitions";

export const dynamic = "force-dynamic";

export default async function EditProjectPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id: rawId } = await params;
  const id = Number(rawId);

  if (!Number.isInteger(id) || id <= 0) {
    notFound();
  }

  let project: Project | null = null;

  try {
    const row = await withTimeout(
      prisma.project.findUnique({
        where: { id },
        include: {
          links: { orderBy: { sortOrder: "asc" } },
          images: { orderBy: { sortOrder: "asc" } },
        },
      }),
      5000,
    );

    if (row) {
      project = { ...row, createdAt: row.createdAt.getTime() };
    }
  } catch (error) {
    console.error("[projects] edit page query failed:", error);
  }

  if (!project) {
    notFound();
  }

  return <ProjectForm project={project} />;
}
