"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { OFFER_ICON_KEYS } from "@/components/WhatIOffer";

/** Client-safe row shape shared by all four collections. */
export interface CollectionItem {
  id: number;
  sortOrder: number;
  [key: string]: unknown;
}

const COLLECTIONS = [
  { key: "skills", label: "Skills" },
  { key: "experiences", label: "Experience" },
  { key: "offers", label: "What I Offer cards" },
  { key: "socials", label: "Social links" },
] as const;

type CollectionKey = (typeof COLLECTIONS)[number]["key"];

const inputClass =
  "w-full rounded-md border border-stone-300 bg-transparent px-3 py-2 text-sm text-stone-800 focus:border-blue-500 focus:ring-2 focus:ring-blue-500 focus:outline-none dark:border-stone-700 dark:text-stone-100";

export default function CollectionsEditor({
  initial,
}: {
  initial: Record<CollectionKey, CollectionItem[]>;
}) {
  const router = useRouter();
  const [active, setActive] = useState<CollectionKey>("skills");
  const [items, setItems] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const rows = items[active];

  function setRow(id: number, patch: Record<string, unknown>) {
    setItems((prev) => ({
      ...prev,
      [active]: prev[active].map((row) =>
        row.id === id ? { ...row, ...patch } : row,
      ),
    }));
  }

  /** Turns a row back into the payload its collection's schema expects. */
  function toPayload(row: CollectionItem): Record<string, unknown> {
    switch (active) {
      case "skills":
        return {
          name: String(row.name ?? ""),
          category: row.category ? String(row.category) : null,
          sortOrder: Number(row.sortOrder) || 0,
        };
      case "experiences":
        return {
          jobTitle: String(row.jobTitle ?? ""),
          // The textarea draft is a raw string; a saved row is already an
          // array. Both are normalised to one clean bullet per line here.
          jobDesc: (
            Array.isArray(row.jobDesc)
              ? row.jobDesc
              : String(row.jobDesc ?? "").split("\n")
          )
            .map((line) => line.trim())
            .filter(Boolean),
          jobDate: String(row.jobDate ?? ""),
          jobCompany: row.jobCompany ? String(row.jobCompany) : null,
          sortOrder: Number(row.sortOrder) || 0,
        };
      case "offers":
        return {
          title: String(row.title ?? ""),
          description: String(row.description ?? ""),
          icon: String(row.icon ?? "FaCode"),
          sortOrder: Number(row.sortOrder) || 0,
        };
      case "socials":
        return {
          platform: String(row.platform ?? ""),
          label: String(row.label ?? ""),
          url: String(row.url ?? ""),
          sortOrder: Number(row.sortOrder) || 0,
        };
    }
  }

  async function saveRow(row: CollectionItem) {
    setError(null);
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/collections/${active}/${row.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(toPayload(row)),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        setError(json?.error ?? `Could not save (HTTP ${res.status})`);
        return;
      }
      router.refresh();
    } catch {
      setError("Could not save. Check your connection.");
    } finally {
      setBusy(false);
    }
  }

  async function deleteRow(row: CollectionItem) {
    setError(null);
    if (!window.confirm("Delete this item?")) return;

    setBusy(true);
    try {
      const res = await fetch(`/api/admin/collections/${active}/${row.id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        setError(json.error ?? "Could not delete");
        return;
      }
      setItems((prev) => ({
        ...prev,
        [active]: prev[active].filter((r) => r.id !== row.id),
      }));
      router.refresh();
    } catch {
      setError("Could not delete. Check your connection.");
    } finally {
      setBusy(false);
    }
  }

  async function addRow() {
    setError(null);
    setBusy(true);

    const blank: Record<CollectionKey, Record<string, unknown>> = {
      skills: { name: "New skill", category: "frontend", sortOrder: rows.length },
      experiences: {
        jobTitle: "New role",
        jobDesc: ["Responsibility"],
        jobDate: "2025",
        jobCompany: "",
        sortOrder: rows.length,
      },
      offers: {
        title: "New card",
        description: "Describe the service.",
        icon: "FaCode",
        sortOrder: rows.length,
      },
      socials: {
        platform: "github",
        label: "GitHub",
        url: "https://github.com",
        sortOrder: rows.length,
      },
    };

    try {
      const res = await fetch(`/api/admin/collections/${active}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(blank[active]),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        setError(json?.error ?? `Could not add (HTTP ${res.status})`);
        return;
      }
      if (!json?.data) {
        setError("The item was created but the response could not be read. Reload the page.");
        return;
      }
      setItems((prev) => ({
        ...prev,
        [active]: [...prev[active], json.data],
      }));
      router.refresh();
    } catch {
      setError("Could not add. Check your connection.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="max-w-4xl">
      <h1 className="mb-1 text-2xl font-bold text-stone-800 dark:text-stone-100">
        Collections
      </h1>
      <p className="mb-6 text-sm text-stone-500 dark:text-stone-400">
        Repeating items. Edit a row, then press Save on that row.
      </p>

      {/* Tabs */}
      <div className="mb-6 flex flex-wrap gap-2">
        {COLLECTIONS.map((c) => (
          <button
            key={c.key}
            type="button"
            onClick={() => {
              setActive(c.key);
              setError(null);
            }}
            className={`rounded-md px-3 py-2 text-sm ${
              active === c.key
                ? "bg-[#415A77] font-semibold text-white"
                : "bg-stone-200 text-stone-700 hover:bg-stone-300 hover:text-stone-900 dark:bg-stone-800 dark:text-stone-300"
            }`}
          >
            {c.label}
          </button>
        ))}
      </div>

      {error && (
        <p
          role="alert"
          className="mb-4 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950/50 dark:text-red-300"
        >
          {error}
        </p>
      )}

      <div className="mb-4">
        <button
          type="button"
          onClick={addRow}
          disabled={busy}
          className="rounded-md bg-[#415A77] px-4 py-2 text-sm font-semibold text-white hover:bg-[#415A77]/90 disabled:opacity-60"
        >
          Add item
        </button>
      </div>

      <div className="space-y-3">
        {rows.length === 0 && (
          <p className="rounded-xl border border-dashed border-stone-300 p-8 text-center text-sm text-stone-500 dark:border-stone-700">
            Nothing here yet.
          </p>
        )}

        {rows.map((row) => (
          <div
            key={row.id}
            className="rounded-xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900"
          >
            {active === "skills" && (
              <div className="grid gap-3 sm:grid-cols-3">
                <input
                  value={String(row.name ?? "")}
                  onChange={(e) => setRow(row.id, { name: e.target.value })}
                  placeholder="Skill name"
                  aria-label="Skill name"
                  className={inputClass}
                />
                <input
                  value={String(row.category ?? "")}
                  onChange={(e) =>
                    setRow(row.id, { category: e.target.value })
                  }
                  placeholder="Category"
                  aria-label="Category"
                  className={inputClass}
                />
                <input
                  type="number"
                  min={0}
                  value={Number(row.sortOrder) || 0}
                  onChange={(e) =>
                    setRow(row.id, { sortOrder: Number(e.target.value) })
                  }
                  aria-label="Order"
                  className={inputClass}
                />
              </div>
            )}

            {active === "experiences" && (
              <div className="space-y-3">
                <div className="grid gap-3 sm:grid-cols-2">
                  <input
                    value={String(row.jobTitle ?? "")}
                    onChange={(e) =>
                      setRow(row.id, { jobTitle: e.target.value })
                    }
                    placeholder="Job title"
                    aria-label="Job title"
                    className={inputClass}
                  />
                  <input
                    value={String(row.jobDate ?? "")}
                    onChange={(e) =>
                      setRow(row.id, { jobDate: e.target.value })
                    }
                    placeholder="2023 - 2024"
                    aria-label="Date range"
                    className={inputClass}
                  />
                </div>
                <input
                  value={String(row.jobCompany ?? "")}
                  onChange={(e) =>
                    setRow(row.id, { jobCompany: e.target.value })
                  }
                  placeholder="Company"
                  aria-label="Company"
                  className={inputClass}
                />
                <textarea
                  rows={4}
                  value={
                    Array.isArray(row.jobDesc)
                      ? row.jobDesc.join("\n")
                      : String(row.jobDesc ?? "")
                  }
                  // Kept as the raw text while editing. Splitting on "\n" and
                  // filtering empty lines here erased the newline on every
                  // keystroke, so a second bullet could never be typed; the
                  // string is turned back into an array by toPayload on save.
                  onChange={(e) => setRow(row.id, { jobDesc: e.target.value })}
                  placeholder="One bullet per line"
                  aria-label="Responsibilities"
                  className={inputClass}
                />
              </div>
            )}

            {active === "offers" && (
              <div className="space-y-3">
                <div className="grid gap-3 sm:grid-cols-2">
                  <input
                    value={String(row.title ?? "")}
                    onChange={(e) => setRow(row.id, { title: e.target.value })}
                    placeholder="Card title"
                    aria-label="Card title"
                    className={inputClass}
                  />
                  <select
                    value={String(row.icon ?? "FaCode")}
                    onChange={(e) => setRow(row.id, { icon: e.target.value })}
                    aria-label="Icon"
                    className={inputClass}
                  >
                    {OFFER_ICON_KEYS.map((key) => (
                      <option key={key} value={key}>
                        {key}
                      </option>
                    ))}
                  </select>
                </div>
                <textarea
                  rows={3}
                  value={String(row.description ?? "")}
                  onChange={(e) =>
                    setRow(row.id, { description: e.target.value })
                  }
                  aria-label="Description"
                  className={inputClass}
                />
              </div>
            )}

            {active === "socials" && (
              <div className="grid gap-3 sm:grid-cols-3">
                <input
                  value={String(row.platform ?? "")}
                  onChange={(e) =>
                    setRow(row.id, { platform: e.target.value })
                  }
                  placeholder="github"
                  aria-label="Platform"
                  className={inputClass}
                />
                <input
                  value={String(row.label ?? "")}
                  onChange={(e) => setRow(row.id, { label: e.target.value })}
                  placeholder="Label"
                  aria-label="Label"
                  className={inputClass}
                />
                <input
                  value={String(row.url ?? "")}
                  onChange={(e) => setRow(row.id, { url: e.target.value })}
                  placeholder="https://"
                  aria-label="URL"
                  className={inputClass}
                />
              </div>
            )}

            <div className="mt-3 flex gap-2">
              <button
                type="button"
                onClick={() => saveRow(row)}
                disabled={busy}
                className="rounded bg-[#415A77] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#415A77]/90 disabled:opacity-60"
              >
                Save
              </button>
              <button
                type="button"
                onClick={() => deleteRow(row)}
                disabled={busy}
                className="rounded bg-red-100 px-3 py-1.5 text-xs text-red-700 hover:bg-red-200 hover:text-red-800 disabled:opacity-50 dark:bg-red-950/60 dark:text-red-300"
              >
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
