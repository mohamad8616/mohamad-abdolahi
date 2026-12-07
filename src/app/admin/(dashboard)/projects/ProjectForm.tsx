"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Project } from "@/server/definitions";

const LINK_KINDS = ["demo", "repo", "case-study", "video", "other"] as const;

interface LinkDraft {
  /** Stable identity for React, never sent to the API. */
  key: string;
  label: string;
  url: string;
  kind: string;
}

interface ImageDraft {
  key: string;
  url: string;
  alt: string;
}

export default function ProjectForm({ project }: { project?: Project }) {
  const router = useRouter();
  const isEdit = !!project;

  // Rows are added and removed by hand, so an index is not a stable identity:
  // deleting the first link made React reuse its DOM for the next one.
  const rowKey = useRef(0);
  const nextRowKey = (prefix: string) => `${prefix}-${rowKey.current++}`;

  const [title, setTitle] = useState(project?.title ?? "");
  const [slug, setSlug] = useState(project?.slug ?? "");
  const [desc, setDesc] = useState(project?.desc ?? "");
  const [img, setImg] = useState(project?.img ?? "");
  const [techInput, setTechInput] = useState(
    project?.technologies.join(", ") ?? "",
  );
  const [featured, setFeatured] = useState(project?.featured ?? false);
  const [published, setPublished] = useState(project?.published ?? true);
  const [sortOrder, setSortOrder] = useState(project?.sortOrder ?? 0);
  const [links, setLinks] = useState<LinkDraft[]>(() =>
    (project?.links ?? []).map((l) => ({
      key: nextRowKey("link"),
      label: l.label,
      url: l.url,
      kind: l.kind,
    })),
  );
  const [images, setImages] = useState<ImageDraft[]>(() =>
    (project?.images ?? []).map((i) => ({
      key: nextRowKey("image"),
      url: i.url,
      alt: i.alt ?? "",
    })),
  );

  const [createdAt, setCreatedAt] = useState(
    project ? new Date(project.createdAt).toISOString().slice(0, 10) : "",
  );

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);

  function markDirty() {
    setDirty(true);
  }

  // The form has no autosave, so an accidental reload or a click on "Back to
  // list" used to discard the edits without warning.
  useEffect(() => {
    if (!dirty) return;

    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };

    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [dirty]);

  function updateLink(index: number, patch: Partial<LinkDraft>) {
    setLinks((prev) =>
      prev.map((link, i) => (i === index ? { ...link, ...patch } : link)),
    );
    markDirty();
  }

  function updateImage(index: number, patch: Partial<ImageDraft>) {
    setImages((prev) =>
      prev.map((image, i) => (i === index ? { ...image, ...patch } : image)),
    );
    markDirty();
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSaving(true);

    const payload = {
      title: title.trim(),
      slug: slug.trim() || undefined,
      desc: desc.trim(),
      img: img.trim(),
      technologies: techInput
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean),
      featured,
      published,
      sortOrder: Number(sortOrder) || 0,
      links: links
        .filter((l) => l.label.trim() && l.url.trim())
        .map((l, index) => ({
          label: l.label.trim(),
          url: l.url.trim(),
          kind: l.kind,
          sortOrder: index,
        })),
      images: images
        .filter((i) => i.url.trim())
        .map((i, index) => ({
          url: i.url.trim(),
          alt: i.alt.trim() || null,
          sortOrder: index,
        })),
    };

    try {
      const res = await fetch(
        isEdit ? `/api/admin/projects/${project.id}` : "/api/admin/projects",
        {
          method: isEdit ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
      );

      const json = await res.json().catch(() => null);

      if (!res.ok) {
        setError(json?.error ?? `Could not save (HTTP ${res.status})`);
        return;
      }

      setDirty(false);
      router.push("/admin/projects");
      router.refresh();
    } catch {
      setError("Could not save. Check your connection.");
    } finally {
      setSaving(false);
    }
  }

  const inputClass =
    "w-full rounded-md border border-stone-300 bg-transparent px-3 py-2 text-sm text-stone-800 focus:border-blue-500 focus:ring-2 focus:ring-blue-500 focus:outline-none dark:border-stone-700 dark:text-stone-100";
  const labelClass =
    "mb-1 block text-sm font-medium text-stone-700 dark:text-stone-300";

  return (
    <form onSubmit={handleSubmit} className="max-w-3xl">
      <div className="mb-6 flex items-start justify-between gap-4">
        <h1 className="text-2xl font-bold text-stone-800 dark:text-stone-100">
          {isEdit ? "Edit project" : "New project"}
        </h1>
        <Link
          href="/admin/projects"
          className="text-sm text-stone-500 underline hover:text-stone-700 dark:text-stone-400 dark:hover:text-stone-200"
        >
          Back to list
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

      <div className="space-y-5 rounded-xl border border-stone-200 bg-white p-5 dark:border-stone-800 dark:bg-stone-900">
        <div>
          <label htmlFor="title" className={labelClass}>
            Title
          </label>
          <input
            id="title"
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              markDirty();
            }}
            required
            className={inputClass}
          />
        </div>

        <div>
          <label htmlFor="slug" className={labelClass}>
            Slug
          </label>
          <input
            id="slug"
            value={slug}
            onChange={(e) => {
              setSlug(e.target.value);
              markDirty();
            }}
            placeholder="derived-from-title"
            className={inputClass}
          />
          <p className="mt-1 text-xs text-stone-400">
            Leave empty to derive it from the title.
          </p>
        </div>

        <div>
          <label htmlFor="desc" className={labelClass}>
            Description
          </label>
          <textarea
            id="desc"
            rows={5}
            value={desc}
            onChange={(e) => {
              setDesc(e.target.value);
              markDirty();
            }}
            required
            className={inputClass}
          />
        </div>

        <div>
          <label htmlFor="img" className={labelClass}>
            Cover image URL
          </label>
          <input
            id="img"
            value={img}
            onChange={(e) => {
              setImg(e.target.value);
              markDirty();
            }}
            required
            placeholder="Upload in Photos, then paste the URL"
            className={inputClass}
          />
          {img && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={img}
              alt=""
              className="mt-2 h-32 w-auto rounded border border-stone-200 object-cover dark:border-stone-700"
            />
          )}
        </div>

        <div>
          <label htmlFor="tech" className={labelClass}>
            Technologies
          </label>
          <input
            id="tech"
            value={techInput}
            onChange={(e) => {
              setTechInput(e.target.value);
              markDirty();
            }}
            placeholder="React, Next.js, Prisma"
            className={inputClass}
          />
          <p className="mt-1 text-xs text-stone-400">Comma separated.</p>
        </div>

        {isEdit && (
          <div>
            <label htmlFor="createdAt" className={labelClass}>
              Created date
            </label>
            <input
              id="createdAt"
              type="date"
              value={createdAt}
              onChange={(e) => setCreatedAt(e.target.value)}
              disabled
              className={`${inputClass} opacity-60`}
            />
            <p className="mt-1 text-xs text-stone-400">
              Shown on the project card. Editing this is not supported yet.
            </p>
          </div>
        )}

        <div className="flex flex-wrap gap-6">
          <label className="flex items-center gap-2 text-sm text-stone-700 dark:text-stone-300">
            <input
              type="checkbox"
              checked={published}
              onChange={(e) => {
                setPublished(e.target.checked);
                markDirty();
              }}
            />
            Published
          </label>
          <label className="flex items-center gap-2 text-sm text-stone-700 dark:text-stone-300">
            <input
              type="checkbox"
              checked={featured}
              onChange={(e) => {
                setFeatured(e.target.checked);
                markDirty();
              }}
            />
            Featured
          </label>
          <label className="flex items-center gap-2 text-sm text-stone-700 dark:text-stone-300">
            Order
            <input
              type="number"
              min={0}
              value={sortOrder}
              onChange={(e) => {
                setSortOrder(Number(e.target.value));
                markDirty();
              }}
              className="w-20 rounded-md border border-stone-300 bg-transparent px-2 py-1 text-sm dark:border-stone-700"
            />
          </label>
        </div>
      </div>

      {/* Links */}
      <div className="mt-6 rounded-xl border border-stone-200 bg-white p-5 dark:border-stone-800 dark:bg-stone-900">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-semibold text-stone-800 dark:text-stone-100">
            Links
          </h2>
          <button
            type="button"
            onClick={() => {
              setLinks((prev) => [
                ...prev,
                { key: nextRowKey("link"), label: "", url: "", kind: "demo" },
              ]);
              markDirty();
            }}
            className="rounded bg-stone-200 px-3 py-1 text-xs text-stone-700 hover:bg-stone-300 hover:text-stone-900 dark:bg-stone-800 dark:text-stone-300"
          >
            Add link
          </button>
        </div>

        {links.length === 0 && (
          <p className="text-sm text-stone-500">No links yet.</p>
        )}

        <div className="space-y-3">
          {links.map((link, index) => (
            <div key={link.key} className="grid gap-2 sm:grid-cols-12">
              <input
                value={link.label}
                onChange={(e) => updateLink(index, { label: e.target.value })}
                placeholder="Label"
                aria-label={`Link ${index + 1} label`}
                className={`${inputClass} sm:col-span-3`}
              />
              <input
                value={link.url}
                onChange={(e) => updateLink(index, { url: e.target.value })}
                placeholder="https://"
                aria-label={`Link ${index + 1} URL`}
                className={`${inputClass} sm:col-span-5`}
              />
              <select
                value={link.kind}
                onChange={(e) => updateLink(index, { kind: e.target.value })}
                aria-label={`Link ${index + 1} kind`}
                className={`${inputClass} sm:col-span-3`}
              >
                {LINK_KINDS.map((kind) => (
                  <option key={kind} value={kind}>
                    {kind}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => {
                  setLinks((prev) => prev.filter((_, i) => i !== index));
                  markDirty();
                }}
                aria-label={`Remove link ${index + 1}`}
                className="rounded bg-red-100 px-2 py-1 text-xs text-red-700 hover:bg-red-200 hover:text-red-800 sm:col-span-1 dark:bg-red-950/60 dark:text-red-300"
              >
                ✕
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Gallery */}
      <div className="mt-6 rounded-xl border border-stone-200 bg-white p-5 dark:border-stone-800 dark:bg-stone-900">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-semibold text-stone-800 dark:text-stone-100">
            Gallery images
          </h2>
          <button
            type="button"
            onClick={() => {
              setImages((prev) => [
                ...prev,
                { key: nextRowKey("image"), url: "", alt: "" },
              ]);
              markDirty();
            }}
            className="rounded bg-stone-200 px-3 py-1 text-xs text-stone-700 hover:bg-stone-300 hover:text-stone-900 dark:bg-stone-800 dark:text-stone-300"
          >
            Add image
          </button>
        </div>

        {images.length === 0 && (
          <p className="text-sm text-stone-500">No gallery images yet.</p>
        )}

        <div className="space-y-3">
          {images.map((image, index) => (
            <div key={image.key} className="grid gap-2 sm:grid-cols-12">
              <input
                value={image.url}
                onChange={(e) => updateImage(index, { url: e.target.value })}
                placeholder="Image URL"
                aria-label={`Image ${index + 1} URL`}
                className={`${inputClass} sm:col-span-7`}
              />
              <input
                value={image.alt}
                onChange={(e) => updateImage(index, { alt: e.target.value })}
                placeholder="Alt text"
                aria-label={`Image ${index + 1} alt text`}
                className={`${inputClass} sm:col-span-4`}
              />
              <button
                type="button"
                onClick={() => {
                  setImages((prev) => prev.filter((_, i) => i !== index));
                  markDirty();
                }}
                aria-label={`Remove image ${index + 1}`}
                className="rounded bg-red-100 px-2 py-1 text-xs text-red-700 hover:bg-red-200 hover:text-red-800 sm:col-span-1 dark:bg-red-950/60 dark:text-red-300"
              >
                ✕
              </button>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-6 flex items-center gap-3">
        <button
          type="submit"
          disabled={saving}
          className="rounded-md bg-[#415A77] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#415A77]/90 disabled:opacity-60"
        >
          {saving ? "Saving…" : isEdit ? "Save changes" : "Create project"}
        </button>
        {dirty && (
          <span className="text-xs text-amber-600 dark:text-amber-400">
            Unsaved changes
          </span>
        )}
      </div>
    </form>
  );
}
