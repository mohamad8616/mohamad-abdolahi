"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { PageDef } from "@/server/content/registry";

/** `section.key` -> current value. */
type Values = Record<string, string>;

export default function ContentEditor({
  pageDef,
  initialValues,
}: {
  pageDef: PageDef;
  initialValues: Values;
}) {
  const router = useRouter();
  const [values, setValues] = useState<Values>(initialValues);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const dirty = Object.keys(values).some(
    (key) => values[key] !== initialValues[key],
  );

  // Nothing autosaves here, so warn before a reload or a tab close discards
  // the edits — `dirty` was already tracked but never acted on.
  useEffect(() => {
    if (!dirty) return;

    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };

    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [dirty]);

  function setField(id: string, value: string) {
    setValues((prev) => ({ ...prev, [id]: value }));
    setSaved(false);
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSaved(false);
    setSaving(true);

    // Only the fields this page still declares. `values` is seeded from every
    // row the database holds for the page, including rows left behind by a
    // field that has since been renamed or removed from the registry; posting
    // those back made the route reject the entire save, so one stale row could
    // make a page permanently unsavable from here.
    const declared = new Set(
      pageDef.sections.flatMap((section) =>
        section.fields.map((field) => `${section.section}.${field.key}`),
      ),
    );

    const blocks = Object.entries(values)
      .filter(([id]) => declared.has(id))
      .map(([id, value]) => {
        const [section, ...rest] = id.split(".");
        return { section, key: rest.join("."), value };
      });

    try {
      const res = await fetch(`/api/admin/content/${pageDef.page}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ blocks }),
      });

      // Parsed defensively: a 5xx with an HTML body makes res.json() throw,
      // which used to be reported as "check your connection".
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        setError(json?.error ?? `Could not save (HTTP ${res.status})`);
        return;
      }

      setSaved(true);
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
        <div>
          <h1 className="mb-1 text-2xl font-bold text-stone-800 dark:text-stone-100">
            {pageDef.label} content
          </h1>
          <p className="text-sm text-stone-500 dark:text-stone-400">
            {pageDef.description}
          </p>
        </div>
        <Link
          href="/admin/content"
          className="shrink-0 text-sm text-stone-500 underline hover:text-stone-700 dark:text-stone-400 dark:hover:text-stone-200"
        >
          All pages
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
      {saved && (
        <p
          role="status"
          className="mb-4 rounded-md bg-green-50 px-3 py-2 text-sm text-green-700 dark:bg-green-950/50 dark:text-green-300"
        >
          Saved. The public site is updated.
        </p>
      )}

      <div className="space-y-6">
        {pageDef.sections.map((section) => (
          <section
            key={section.section}
            className="rounded-xl border border-stone-200 bg-white p-5 dark:border-stone-800 dark:bg-stone-900"
          >
            <h2 className="mb-4 font-semibold text-stone-800 dark:text-stone-100">
              {section.label}
            </h2>

            <div className="space-y-4">
              {section.fields.map((field) => {
                const id = `${section.section}.${field.key}`;
                const value = values[id] ?? "";
                const inputId = `field-${section.section}-${field.key}`;

                return (
                  <div key={id}>
                    <label htmlFor={inputId} className={labelClass}>
                      {field.label}
                    </label>

                    {field.type === "textarea" ? (
                      <textarea
                        id={inputId}
                        rows={4}
                        value={value}
                        onChange={(e) => setField(id, e.target.value)}
                        className={inputClass}
                      />
                    ) : (
                      <input
                        id={inputId}
                        type={
                          field.type === "email"
                            ? "email"
                            : field.type === "url"
                              ? "url"
                              : "text"
                        }
                        value={value}
                        onChange={(e) => setField(id, e.target.value)}
                        className={inputClass}
                      />
                    )}

                    {field.hint && (
                      <p className="mt-1 text-xs text-stone-400">{field.hint}</p>
                    )}

                    {field.type === "image" && value && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={value}
                        alt=""
                        className="mt-2 h-28 w-auto rounded border border-stone-200 object-cover dark:border-stone-700"
                      />
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        ))}
      </div>

      <div className="mt-6 flex items-center gap-3">
        <button
          type="submit"
          disabled={saving}
          className="rounded-md bg-[#415A77] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#415A77]/90 disabled:opacity-60"
        >
          {saving ? "Saving…" : "Save changes"}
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
