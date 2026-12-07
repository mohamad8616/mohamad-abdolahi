import { cache } from "react";
import { prisma } from "@/server/prisma";
import {
  DB_TIMEOUT_MS,
  isDbTimeout,
  withTimeout,
} from "@/server/with-timeout";
import { logOnce } from "@/server/log-once";
import { getPageDefaults } from "@/server/content/registry";

/** `section.key` -> value. */
export type ContentMap = Record<string, string>;

/**
 * Reads every editable scalar for a page.
 *
 * Defaults from the registry are merged underneath the database rows, so:
 *   - a dead database still renders the site, and
 *   - a field added to the registry shows its default until it is first saved.
 *
 * Memoised per request with React `cache()`: the root layout and
 * `generateMetadata` both read `global`, so without this every request ran the
 * same query twice.
 */
export const getPageContent = cache(
  async (page: string): Promise<ContentMap> => {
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
      // A slow link is a warning, not an error: the page still renders. Both
      // cases are reported once per process so a single condition cannot flood
      // the dev overlay or the production log.
      const slow = isDbTimeout(error);
      logOnce(
        `content:${page}:${slow ? "timeout" : "error"}`,
        slow ? "warn" : "error",
        slow
          ? `[content] database did not answer within ${DB_TIMEOUT_MS}ms for page "${page}" — serving the registry defaults. Raise DB_TIMEOUT_MS if the connection is merely slow.`
          : `[content] query failed for page "${page}" — serving the registry defaults:`,
        error instanceof Error ? error.message : error,
      );
      return defaults;
    }
  },
);

/**
 * Convenience accessor: returns a single value, or the registry default when
 * the key is missing. Keeps components free of `??` chains.
 */
export function pick(content: ContentMap, key: string, fallback = ""): string {
  return content[key] ?? fallback;
}
