"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Project } from "@/server/definitions";

function formatDate(ms: number): string {
  const date = new Date(ms);
  return isNaN(date.getTime())
    ? "—"
    : date.toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
}

export default function ProjectList({
  initialProjects,
}: {
  initialProjects: Project[];
}) {
  const router = useRouter();
  const [projects, setProjects] = useState(initialProjects);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [reordering, setReordering] = useState(false);

  async function togglePublished(project: Project) {
    setError(null);
    setBusyId(project.id);

    try {
      const res = await fetch(`/api/admin/projects/${project.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: project.title,
          slug: project.slug,
          desc: project.desc,
          img: project.img,
          technologies: project.technologies,
          featured: project.featured,
          published: !project.published,
          sortOrder: project.sortOrder,
          links: project.links.map((l) => ({
            label: l.label,
            url: l.url,
            kind: l.kind,
            sortOrder: l.sortOrder,
          })),
          images: project.images.map((i) => ({
            url: i.url,
            alt: i.alt ?? null,
            sortOrder: i.sortOrder,
          })),
        }),
      });

      const json = await res.json().catch(() => null);
      if (!res.ok) {
        setError(json?.error ?? "Could not update");
        return;
      }

      setProjects((prev) =>
        prev.map((p) => (p.id === project.id ? { ...p, published: !p.published } : p)),
      );
      router.refresh();
    } catch {
      setError("Could not update. Check your connection.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(project: Project) {
    setError(null);
    if (!window.confirm(`Delete "${project.title}"? This cannot be undone.`)) {
      return;
    }

    setBusyId(project.id);
    try {
      const res = await fetch(`/api/admin/projects/${project.id}`, {
        method: "DELETE",
      });
      const json = await res.json().catch(() => ({}));

      if (!res.ok) {
        setError(json.error ?? "Could not delete");
        return;
      }

      setProjects((prev) => prev.filter((p) => p.id !== project.id));
      router.refresh();
    } catch {
      setError("Could not delete. Check your connection.");
    } finally {
      setBusyId(null);
    }
  }

  async function move(index: number, direction: -1 | 1) {
    // One reorder in flight at a time: two overlapping requests each send a
    // full id list, and whichever lands last wins — which is not necessarily
    // the order shown here.
    if (reordering) return;

    const target = index + direction;
    if (target < 0 || target >= projects.length) return;

    setError(null);
    setReordering(true);

    const next = [...projects];
    [next[index], next[target]] = [next[target], next[index]];
    setProjects(next);

    try {
      const res = await fetch("/api/admin/projects/reorder", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids: next.map((p) => p.id) }),
      });

      if (!res.ok) {
        const json = await res.json().catch(() => null);
        setError(json?.error ?? "Could not save the order");
        setProjects(projects); // revert
        return;
      }

      router.refresh();
    } catch {
      setError("Could not save the order.");
      setProjects(projects);
    } finally {
      setReordering(false);
    }
  }

  return (
    <div>
      <div className="mb-6 flex items-start justify-between gap-4">
        <div>
          <h1 className="mb-1 text-2xl font-bold text-stone-800 dark:text-stone-100">
            Projects
          </h1>
          <p className="text-sm text-stone-500 dark:text-stone-400">
            Order here is the order shown on the site. Unpublished projects are
            hidden from visitors.
          </p>
        </div>
        <Link
          href="/admin/projects/new"
          className="shrink-0 rounded-md bg-[#415A77] px-4 py-2 text-sm font-semibold text-white hover:bg-[#415A77]/90"
        >
          New project
        </Link>
      </div>

      {error && (
        <p
          role="alert"
          className="mb-4 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950/50 dark:text-red-300"
        >
          {error}
        </p>
      )}

      {projects.length === 0 ? (
        <p className="rounded-xl border border-dashed border-stone-300 p-10 text-center text-sm text-stone-500 dark:border-stone-700">
          No projects yet.
        </p>
      ) : (
        <div className="space-y-3">
          {projects.map((project, index) => (
            <div
              key={project.id}
              className="flex flex-col gap-3 rounded-xl border border-stone-200 bg-white p-4 sm:flex-row sm:items-center dark:border-stone-800 dark:bg-stone-900"
            >
              <div className="flex gap-1">
                <button
                  type="button"
                  onClick={() => move(index, -1)}
                  disabled={reordering || index === 0}
                  aria-label={`Move ${project.title} up`}
                  className="rounded border border-stone-300 px-2 py-1 text-xs disabled:opacity-40 dark:border-stone-700"
                >
                  ↑
                </button>
                <button
                  type="button"
                  onClick={() => move(index, 1)}
                  disabled={reordering || index === projects.length - 1}
                  aria-label={`Move ${project.title} down`}
                  className="rounded border border-stone-300 px-2 py-1 text-xs disabled:opacity-40 dark:border-stone-700"
                >
                  ↓
                </button>
              </div>

              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={project.img}
                alt=""
                className="h-14 w-24 shrink-0 rounded object-cover"
              />

              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold text-stone-800 dark:text-stone-100">
                  {project.title}
                </p>
                <p className="truncate text-xs text-stone-500 dark:text-stone-400">
                  {project.technologies.join(", ") || "No technologies"}
                </p>
                <p className="text-xs text-stone-400">
                  {formatDate(project.createdAt)} · {project.links.length} link
                  {project.links.length === 1 ? "" : "s"}
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={() => togglePublished(project)}
                  disabled={busyId === project.id}
                  aria-pressed={project.published}
                  aria-label={`Toggle visibility for ${project.title}`}
                  className={`rounded-full px-3 py-1 text-xs font-medium ${
                    project.published
                      ? "bg-green-100 text-green-800 dark:bg-green-950/60 dark:text-green-300"
                      : "bg-stone-200 text-stone-600 dark:bg-stone-800 dark:text-stone-400"
                  }`}
                >
                  {project.published ? "Published" : "Hidden"}
                </button>
                <Link
                  href={`/admin/projects/${project.id}`}
                  className="rounded bg-stone-200 px-3 py-1 text-xs text-stone-700 hover:bg-stone-300 hover:text-stone-900 dark:bg-stone-800 dark:text-stone-300"
                >
                  Edit
                </Link>
                <button
                  type="button"
                  onClick={() => handleDelete(project)}
                  disabled={busyId === project.id}
                  className="rounded bg-red-100 px-3 py-1 text-xs text-red-700 hover:bg-red-200 hover:text-red-800 disabled:opacity-50 dark:bg-red-950/60 dark:text-red-300"
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
