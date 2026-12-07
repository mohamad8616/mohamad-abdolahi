import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/server/require-admin";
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
  // Guard in the page as well as the layout: a layout redirect does not stop
  // this component from streaming.
  await requireAdmin();

  const { id: rawId } = await params;
  const id = Number(rawId);

  if (!Number.isInteger(id) || id <= 0) {
    notFound();
  }

  let project: Project | null = null;
  let loadFailed = false;

  try {
    const row = await withTimeout(
      prisma.project.findUnique({
        where: { id },
        include: {
          links: { orderBy: { sortOrder: "asc" } },
          images: { orderBy: { sortOrder: "asc" } },
        },
      }),
    );

    if (row) {
      project = { ...row, createdAt: row.createdAt.getTime() };
    }
  } catch (error) {
    console.error("[projects] edit page query failed:", error);
    loadFailed = true;
  }

  // A query that timed out used to fall through to notFound(), so a slow
  // database told the admin the project did not exist.
  if (loadFailed) {
    return (
      <div className="max-w-3xl rounded-xl border border-amber-300 bg-amber-50 p-6 dark:border-amber-900 dark:bg-amber-950/40">
        <h1 className="mb-2 text-lg font-semibold text-amber-900 dark:text-amber-200">
          Could not load this project
        </h1>
        <p className="text-sm text-amber-800 dark:text-amber-300">
          The database did not respond in time. The project has not been deleted
          — try again in a moment.
        </p>
        <Link
          href="/admin/projects"
          className="mt-4 inline-block text-sm underline"
        >
          Back to the list
        </Link>
      </div>
    );
  }

  if (!project) {
    notFound();
  }

  return <ProjectForm project={project} />;
}
