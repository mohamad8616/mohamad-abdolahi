"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import type { Media } from "@/server/media-types";

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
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
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [filter, setFilter] = useState("");
  const fileInput = useRef<HTMLInputElement>(null);

  const folders = Array.from(new Set(media.map((m) => m.folder))).sort();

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

    const file = fileInput.current?.files?.[0];
    if (!file) {
      setError("Choose a file first.");
      return;
    }

    setUploading(true);
    try {
      const form = new FormData();
      form.append("file", file);
      form.append("folder", folder);
      if (alt.trim()) form.append("alt", alt.trim());

      const res = await fetch("/api/admin/media", { method: "POST", body: form });
      const json = await res.json();

      if (!res.ok) {
        setError(json.error ?? "Upload failed");
        return;
      }

      setMedia((prev) => [json.data, ...prev]);
      setAlt("");
      if (fileInput.current) fileInput.current.value = "";
      setNotice("Uploaded.");
    } catch {
      setError("Upload failed. Check your connection.");
    } finally {
      setUploading(false);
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
      return;
    }

    setMedia((prev) => prev.filter((m) => m.id !== item.id));
    setNotice("Deleted.");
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
    const matchesFolder = filter === "" || item.folder === filter;
    const matchesQuery =
      filter === "" ||
      item.filename.toLowerCase().includes(filter.toLowerCase()) ||
      (item.alt ?? "").toLowerCase().includes(filter.toLowerCase());
    return matchesFolder && matchesQuery;
  });

  return (
    <div>
      <h1 className="mb-1 text-2xl font-bold text-stone-800 dark:text-stone-100">
        Photos
      </h1>
      <p className="mb-6 text-sm text-stone-500 dark:text-stone-400">
        Uploaded images go to Vercel Blob. Copy a URL to use it in a project or
        a content field.
      </p>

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
              Image
            </label>
            <input
              id="file"
              ref={fileInput}
              type="file"
              accept={ALLOWED_ACCEPT}
              className="w-full text-sm text-stone-600 file:mr-3 file:rounded-md file:border-0 file:bg-[#415A77] file:px-3 file:py-1.5 file:text-white dark:text-stone-300"
            />
            <p className="mt-1 text-xs text-stone-400">
              JPG, PNG, WebP, AVIF or SVG. Max 5 MB.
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
          </div>
        </div>

        <button
          type="submit"
          disabled={uploading}
          className="mt-4 rounded-md bg-[#415A77] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#415A77]/90 disabled:opacity-60"
        >
          {uploading ? "Uploading…" : "Upload"}
        </button>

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

      {/* Filter */}
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <input
          type="search"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          placeholder="Filter by filename or alt text"
          className="w-full max-w-xs rounded-md border border-stone-300 bg-transparent px-3 py-2 text-sm text-stone-800 focus:border-blue-500 focus:ring-2 focus:ring-blue-500 focus:outline-none dark:border-stone-700 dark:text-stone-100"
        />
        <div className="flex flex-wrap gap-1">
          <button
            type="button"
            onClick={() => setFilter("")}
            className={`rounded-full px-3 py-1 text-xs ${
              filter === ""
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
              onClick={() => setFilter(f)}
              className={`rounded-full px-3 py-1 text-xs ${
                filter === f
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
          className="ml-auto text-xs text-stone-500 underline hover:text-stone-700 dark:text-stone-400"
        >
          Refresh
        </button>
      </div>

      {/* Grid */}
      {visible.length === 0 ? (
        <p className="rounded-xl border border-dashed border-stone-300 p-10 text-center text-sm text-stone-500 dark:border-stone-700">
          No photos yet.
        </p>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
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
                </p>
                <div className="mt-2 flex gap-2">
                  <button
                    type="button"
                    onClick={() => copyUrl(item.url)}
                    className="rounded bg-stone-200 px-2 py-1 text-xs text-stone-700 hover:bg-stone-300 dark:bg-stone-800 dark:text-stone-300"
                  >
                    Copy URL
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(item)}
                    className="rounded bg-red-100 px-2 py-1 text-xs text-red-700 hover:bg-red-200 dark:bg-red-950/60 dark:text-red-300"
                  >
                    Delete
                  </button>
                </div>
              </figcaption>
            </figure>
          ))}
        </div>
      )}
    </div>
  );
}

const ALLOWED_ACCEPT =
  "image/jpeg,image/png,image/webp,image/avif,image/svg+xml";
