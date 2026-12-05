import React from "react";
import Link from "next/link";
import { requireAdmin } from "@/server/require-admin";
import { contentRegistry } from "@/server/content/registry";
import { prisma } from "@/server/prisma";
import { withTimeout } from "@/server/with-timeout";

export const dynamic = "force-dynamic";

/** How many fields each page declares, and how many have been customised. */
async function getCounts(): Promise<Record<string, number>> {
  try {
    const rows = await withTimeout(
      prisma.contentBlock.findMany({ select: { page: true } }),
      5000,
    );

    const counts: Record<string, number> = {};
    for (const row of rows) {
      counts[row.page] = (counts[row.page] ?? 0) + 1;
    }
    return counts;
  } catch (error) {
    console.error("[content] counts failed:", error);
    return {};
  }
}

export default async function ContentIndexPage() {
  // Guard in the page as well as the layout: a layout redirect does not stop
  // this component from streaming.
  await requireAdmin();

  const counts = await getCounts();

  return (
    <div>
      <h1 className="mb-1 text-2xl font-bold text-stone-800 dark:text-stone-100">
        Page content
      </h1>
      <p className="mb-6 text-sm text-stone-500 dark:text-stone-400">
        Every editable piece of text on the public site. Changes go live as
        soon as you save.
      </p>

      <div className="grid gap-4 sm:grid-cols-2">
        {contentRegistry.map((pageDef) => {
          const fieldCount = pageDef.sections.reduce(
            (total, section) => total + section.fields.length,
            0,
          );
          const savedCount = counts[pageDef.page] ?? 0;

          return (
            <Link
              key={pageDef.page}
              href={`/admin/content/${pageDef.page}`}
              className="rounded-xl border border-stone-200 bg-white p-5 transition-colors hover:border-[#415A77] dark:border-stone-800 dark:bg-stone-900"
            >
              <h2 className="font-semibold text-stone-800 dark:text-stone-100">
                {pageDef.label}
              </h2>
              <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">
                {pageDef.description}
              </p>
              <p className="mt-3 text-xs text-stone-400">
                {fieldCount} field{fieldCount === 1 ? "" : "s"} ·{" "}
                {savedCount} saved
              </p>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
