import { prisma } from "@/server/prisma";
import { withTimeout } from "@/server/with-timeout";
import { getPageDefaults } from "@/server/content/registry";

/** `section.key` -> value. */
export type ContentMap = Record<string, string>;

/**
 * Reads every editable scalar for a page.
 *
 * Defaults from the registry are merged underneath the database rows, so:
 *   - a dead database still renders the site, and
 *   - a field added to the registry shows its default until it is first saved.
 */
export async function getPageContent(page: string): Promise<ContentMap> {
  const defaults = getPageDefaults(page);

  try {
    const rows = await withTimeout(
      prisma.contentBlock.findMany({
        where: { page },
        orderBy: { sortOrder: "asc" },
      }),
    );

    const fromDb: ContentMap = {};
    for (const row of rows) {
      fromDb[`${row.section}.${row.key}`] = row.value;
    }

    return { ...defaults, ...fromDb };
  } catch (error) {
    console.error(
      `[content] Database unreachable for page "${page}", serving defaults:`,
      error instanceof Error ? error.message : error,
    );
    return defaults;
  }
}

/**
 * Convenience accessor: returns a single value, or the registry default when
 * the key is missing. Keeps components free of `??` chains.
 */
export function pick(content: ContentMap, key: string, fallback = ""): string {
  return content[key] ?? fallback;
}
