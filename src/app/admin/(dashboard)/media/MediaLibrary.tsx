"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import type { Media } from "@/server/media-types";

const ALLOWED_ACCEPT = "image/jpeg,image/png,image/webp,image/avif,image/svg+xml";

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

/**
 * Decodes the image in the browser to record its intrinsic size. SVG has no
 * meaningful pixel size here, and a decode failure is not worth blocking an
 * upload over, so both fall back to null.
 */
async function readDimensions(
  file: File,
): Promise<{ width: number | null; height: number | null }> {
  if (!file.type.startsWith("image/") || file.type === "image/svg+xml") {
    return { width: null, height: null };
  }
  try {
    const bitmap = await createImageBitmap(file);
    const size = { width: bitmap.width, height: bitmap.height };
    bitmap.close?.();
    return size;
  } catch {
    return { width: null, height: null };
  }
}

export default function MediaLibrary({
  initialMedia,
}: {
  initialMedia: Media[];
}) {
  const [media, setMedia] = useState<Media[]>(initialMedia);
  const [folder, setFolder] = useState("misc");
  const [alt, setAlt] = useState("");
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Search and folder are separate filters. Sharing one piece of state made a
  // search term hide every row, because no folder matched the typed text.
  const [query, setQuery] = useState("");
  const [folderFilter, setFolderFilter] = useState("");

  // Ids, so a confirm dialog never goes stale against a refreshed list.
  const [confirmingId, setConfirmingId] = useState<number | null>(null);
  const [editingAltId, setEditingAltId] = useState<number | null>(null);
  const [altDraft, setAltDraft] = useState("");
  const fileInput = useRef<HTMLInputElement>(null);

  const folders = Array.from(new Set(media.map((m) => m.folder))).sort();
  const totalBytes = media.reduce((sum, item) => sum + item.size, 0);

  const refresh = useCallback(async () => {
    const res = await fetch("/api/admin/media");
    if (res.ok) {
      const json = await res.json();
      setMedia(json.data);
    }
  }, []);

  // Clear transient messages so a stale success banner does not linger.
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 3000);
    return () => clearTimeout(timer);
  }, [notice]);

  async function handleUpload(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    const files = Array.from(fileInput.current?.files ?? []);
    if (files.length === 0) {
      setError("Choose at least one file.");
      return;
    }

    setUploading(true);
    const uploaded: Media[] = [];
    const failures: string[] = [];

    try {
      for (const [index, file] of files.entries()) {
        setProgress(`Uploading ${index + 1} of ${files.length} — ${file.name}`);

        const form = new FormData();
        form.append("file", file);
        form.append("folder", folder);
        if (alt.trim()) form.append("alt", alt.trim());

        const { width, height } = await readDimensions(file);
        if (width && height) {
          form.append("width", String(width));
          form.append("height", String(height));
        }

        try {
          const res = await fetch("/api/admin/media", {
            method: "POST",
            body: form,
          });
          const json = await res.json();

          if (!res.ok) {
            failures.push(`${file.name}: ${json.error ?? "upload failed"}`);
            continue;
          }
          uploaded.push(json.data);
        } catch {
          failures.push(`${file.name}: network error`);
        }
      }

      if (uploaded.length > 0) {
        setMedia((prev) => [...uploaded.reverse(), ...prev]);
        setAlt("");
        if (fileInput.current) fileInput.current.value = "";
      }

      if (failures.length > 0) {
        setError(failures.join(" · "));
      } else {
        setNotice(
          uploaded.length === 1 ? "Uploaded." : `Uploaded ${uploaded.length} images.`,
        );
      }
    } finally {
      setUploading(false);
      setProgress(null);
    }
  }

  async function handleDelete(item: Media) {
    setError(null);

    const res = await fetch(`/api/admin/media?id=${item.id}`, {
      method: "DELETE",
    });

    if (!res.ok) {
      const json = await res.json().catch(() => ({}));
      setError(json.error ?? "Delete failed");
      setConfirmingId(null);
      return;
    }

    setMedia((prev) => prev.filter((m) => m.id !== item.id));
    setConfirmingId(null);
    setNotice("Deleted.");
  }

  async function saveAlt(item: Media) {
    const next = altDraft.trim();
    setError(null);

    const res = await fetch(`/api/admin/media?id=${item.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ alt: next === "" ? null : next }),
    });

    const json = await res.json().catch(() => ({}));

    if (!res.ok) {
      setError(json.error ?? "Could not save alt text");
      return;
    }

    setMedia((prev) => prev.map((m) => (m.id === item.id ? json.data : m)));
    setEditingAltId(null);
    setNotice("Alt text saved.");
  }

  async function copyUrl(url: string) {
    try {
      await navigator.clipboard.writeText(url);
      setNotice("URL copied.");
    } catch {
      setError("Could not copy — select the URL manually.");
    }
  }

  const visible = media.filter((item) => {
    const matchesFolder = folderFilter === "" || item.folder === folderFilter;
    const q = query.trim().toLowerCase();
    const matchesQuery =
      q === "" ||
      item.filename.toLowerCase().includes(q) ||
      (item.alt ?? "").toLowerCase().includes(q) ||
      item.folder.toLowerCase().includes(q);
    return matchesFolder && matchesQuery;
  });

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="mb-1 text-2xl font-bold text-stone-800 dark:text-stone-100">
            Media
          </h1>
          <p className="text-sm text-stone-500 dark:text-stone-400">
            Uploaded images live in Vercel Blob. Copy a URL to use it in a
            project or a content field.
          </p>
        </div>
        <p className="text-xs text-stone-500 dark:text-stone-400">
          {media.length} {media.length === 1 ? "file" : "files"} ·{" "}
          {formatBytes(totalBytes)}
        </p>
      </div>

      {/* Upload */}
      <form
        onSubmit={handleUpload}
        className="mb-8 rounded-xl border border-stone-200 bg-white p-5 dark:border-stone-800 dark:bg-stone-900"
      >
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label
              htmlFor="file"
              className="mb-1 block text-sm font-medium text-stone-700 dark:text-stone-300"
            >
              Images
            </label>
            <input
              id="file"
              ref={fileInput}
              type="file"
              multiple
              accept={ALLOWED_ACCEPT}
              className="w-full text-sm text-stone-600 file:mr-3 file:rounded-md file:border-0 file:bg-[#415A77] file:px-3 file:py-1.5 file:text-white dark:text-stone-300"
            />
            <p className="mt-1 text-xs text-stone-400">
              JPG, PNG, WebP, AVIF or SVG. Max 5 MB each. Select several to
              upload them together.
            </p>
          </div>

          <div>
            <label
              htmlFor="folder"
              className="mb-1 block text-sm font-medium text-stone-700 dark:text-stone-300"
            >
              Folder
            </label>
            <input
              id="folder"
              type="text"
              value={folder}
              onChange={(e) => setFolder(e.target.value)}
              placeholder="projects"
              className="w-full rounded-md border border-stone-300 bg-transparent px-3 py-2 text-sm text-stone-800 focus:border-blue-500 focus:ring-2 focus:ring-blue-500 focus:outline-none dark:border-stone-700 dark:text-stone-100"
            />
          </div>

          <div>
            <label
              htmlFor="alt"
              className="mb-1 block text-sm font-medium text-stone-700 dark:text-stone-300"
            >
              Alt text
            </label>
            <input
              id="alt"
              type="text"
              value={alt}
              onChange={(e) => setAlt(e.target.value)}
              placeholder="Describe the image"
              className="w-full rounded-md border border-stone-300 bg-transparent px-3 py-2 text-sm text-stone-800 focus:border-blue-500 focus:ring-2 focus:ring-blue-500 focus:outline-none dark:border-stone-700 dark:text-stone-100"
            />
            <p className="mt-1 text-xs text-stone-400">
              Applied to every file in this batch. Editable per image below.
            </p>
          </div>
        </div>

        <button
          type="submit"
          disabled={uploading}
          className="mt-4 rounded-md bg-[#415A77] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#415A77]/90 disabled:opacity-60"
        >
          {uploading ? "Uploading…" : "Upload"}
        </button>

        {progress && (
          <p role="status" className="mt-3 text-xs text-stone-500 dark:text-stone-400">
            {progress}
          </p>
        )}
        {error && (
          <p
            role="alert"
            className="mt-3 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950/50 dark:text-red-300"
          >
            {error}
          </p>
        )}
        {notice && (
          <p
            role="status"
            className="mt-3 rounded-md bg-green-50 px-3 py-2 text-sm text-green-700 dark:bg-green-950/50 dark:text-green-300"
          >
            {notice}
          </p>
        )}
      </form>

      {/* Filters */}
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search filename, alt text or folder"
          className="w-full max-w-xs rounded-md border border-stone-300 bg-transparent px-3 py-2 text-sm text-stone-800 focus:border-blue-500 focus:ring-2 focus:ring-blue-500 focus:outline-none dark:border-stone-700 dark:text-stone-100"
        />
        <div className="flex flex-wrap gap-1">
          <button
            type="button"
            onClick={() => setFolderFilter("")}
            className={`rounded-full px-3 py-1 text-xs ${
              folderFilter === ""
                ? "bg-[#415A77] text-white"
                : "bg-stone-200 text-stone-700 dark:bg-stone-800 dark:text-stone-300"
            }`}
          >
            All
          </button>
          {folders.map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFolderFilter(f)}
              className={`rounded-full px-3 py-1 text-xs ${
                folderFilter === f
                  ? "bg-[#415A77] text-white"
                  : "bg-stone-200 text-stone-700 dark:bg-stone-800 dark:text-stone-300"
              }`}
            >
              {f}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={refresh}
          className="ml-auto text-xs text-stone-500 underline hover:text-stone-700 dark:text-stone-400 dark:hover:text-stone-200"
        >
          Refresh
        </button>
      </div>

      {/* Grid */}
      {visible.length === 0 ? (
        <p className="rounded-xl border border-dashed border-stone-300 p-10 text-center text-sm text-stone-500 dark:border-stone-700">
          {media.length === 0
            ? "No media yet. Upload an image to get started."
            : "Nothing matches this filter."}
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((item) => (
            <figure
              key={item.id}
              className="overflow-hidden rounded-xl border border-stone-200 bg-white dark:border-stone-800 dark:bg-stone-900"
            >
              <div className="aspect-video w-full overflow-hidden bg-stone-100 dark:bg-stone-800">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={item.url}
                  alt={item.alt ?? item.filename}
                  className="h-full w-full object-cover"
                  loading="lazy"
                />
              </div>
              <figcaption className="p-3">
                <p
                  className="truncate text-sm font-medium text-stone-800 dark:text-stone-100"
                  title={item.filename}
                >
                  {item.filename}
                </p>
                <p className="text-xs text-stone-500 dark:text-stone-400">
                  {formatBytes(item.size)} · {item.folder}
                  {item.width && item.height ? ` · ${item.width}×${item.height}` : ""}
                </p>

                {typeof item.usage === "number" && item.usage > 0 && (
                  <p className="mt-1 inline-block rounded bg-amber-100 px-1.5 py-0.5 text-[11px] font-medium text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                    In use ({item.usage})
                  </p>
                )}

                {/* Alt text — editable, because it is set blind at upload time */}
                {editingAltId === item.id ? (
                  <div className="mt-2 flex gap-2">
                    <input
                      type="text"
                      value={altDraft}
                      autoFocus
                      onChange={(e) => setAltDraft(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") saveAlt(item);
                        if (e.key === "Escape") setEditingAltId(null);
                      }}
                      placeholder="Describe the image"
                      className="min-w-0 flex-1 rounded border border-stone-300 bg-transparent px-2 py-1 text-xs text-stone-800 focus:border-blue-500 focus:outline-none dark:border-stone-700 dark:text-stone-100"
                    />
                    <button
                      type="button"
                      onClick={() => saveAlt(item)}
                      className="rounded bg-[#415A77] px-2 py-1 text-xs text-white"
                    >
                      Save
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingAltId(null)}
                      className="rounded bg-stone-200 px-2 py-1 text-xs text-stone-700 dark:bg-stone-800 dark:text-stone-300"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <p className="mt-2 truncate text-xs text-stone-500 dark:text-stone-400">
                    {item.alt ? (
                      item.alt
                    ) : (
                      <span className="italic text-stone-400">No alt text</span>
                    )}
                  </p>
                )}

                <div className="mt-2 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => copyUrl(item.url)}
                    className="rounded bg-stone-200 px-2 py-1 text-xs text-stone-700 hover:bg-stone-300 hover:text-stone-900 dark:bg-stone-800 dark:text-stone-300"
                  >
                    Copy URL
                  </button>
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded bg-stone-200 px-2 py-1 text-xs text-stone-700 hover:bg-stone-300 hover:text-stone-900 dark:bg-stone-800 dark:text-stone-300"
                  >
                    Open
                  </a>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingAltId(item.id);
                      setAltDraft(item.alt ?? "");
                    }}
                    className="rounded bg-stone-200 px-2 py-1 text-xs text-stone-700 hover:bg-stone-300 hover:text-stone-900 dark:bg-stone-800 dark:text-stone-300"
                  >
                    {item.alt ? "Edit alt" : "Add alt"}
                  </button>

                  {confirmingId === item.id ? (
                    <>
                      <button
                        type="button"
                        onClick={() => handleDelete(item)}
                        className="rounded bg-red-600 px-2 py-1 text-xs font-semibold text-white hover:bg-red-700"
                      >
                        Confirm delete
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmingId(null)}
                        className="rounded bg-stone-200 px-2 py-1 text-xs text-stone-700 dark:bg-stone-800 dark:text-stone-300"
                      >
                        Cancel
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmingId(item.id)}
                      className="rounded bg-red-100 px-2 py-1 text-xs text-red-700 hover:bg-red-200 hover:text-red-800 dark:bg-red-950/60 dark:text-red-300"
                    >
                      Delete
                    </button>
                  )}
                </div>
              </figcaption>
            </figure>
          ))}
        </div>
      )}
    </div>
  );
}
