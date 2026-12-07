/**
 * Bounds a promise so a dead database cannot stall a server render.
 *
 * Every public page reads through a query helper that races the Prisma call
 * against this timeout and falls back to the bundled defaults. Without the
 * bound, each request would wait out the full Prisma connection timeout before
 * the fallback kicks in — the difference between a slow page and a page that
 * never paints.
 *
 * The default is deliberately generous. The database is reached through Prisma
 * Accelerate, so the first query in a process pays query-engine start-up plus a
 * TLS round trip, and a page issues several queries at once. A 3 s bound turned
 * that ordinary cost into "Database did not respond within 3000ms" on every
 * page load for anyone on a high-latency link, which then served fallback
 * content instead of the real content. Past 10 s it is a genuine outage;
 * override with DB_TIMEOUT_MS if this connection needs a different budget.
 */
export const DB_TIMEOUT_MS = (() => {
  const configured = Number(process.env.DB_TIMEOUT_MS);
  return Number.isFinite(configured) && configured > 0 ? configured : 10_000;
})();

/** Distinguishes "too slow" from "the query failed", for logging. */
export class DbTimeoutError extends Error {
  readonly code = "DB_TIMEOUT";

  constructor(ms: number) {
    super(`Database did not respond within ${ms}ms`);
    this.name = "DbTimeoutError";
  }
}

/** Duck-typed on purpose: `instanceof` breaks across dev module reloads. */
export function isDbTimeout(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    (error as { code?: unknown }).code === "DB_TIMEOUT"
  );
}

export function withTimeout<T>(
  promise: Promise<T>,
  ms: number = DB_TIMEOUT_MS,
): Promise<T> {
  // The timer is cleared when the race settles: left armed it kept the event
  // loop alive for the full window after every successful query.
  let timer: ReturnType<typeof setTimeout> | undefined;

  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new DbTimeoutError(ms)), ms);
  });

  return Promise.race([promise, timeout]).finally(() => {
    if (timer) clearTimeout(timer);
  });
}
