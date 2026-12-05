/**
 * Bounds a promise so a dead database cannot stall a server render.
 *
 * Every public page reads through a query helper that races the Prisma call
 * against this timeout and falls back to the bundled defaults. Without the
 * bound, each request waits out the full Prisma connection timeout before the
 * fallback kicks in — which is the difference between a slow page and a
 * page that never paints.
 */
export const DB_TIMEOUT_MS = 3000;

export function withTimeout<T>(
  promise: Promise<T>,
  ms: number = DB_TIMEOUT_MS,
): Promise<T> {
  return Promise.race([
    promise,
    new Promise<never>((_, reject) =>
      setTimeout(
        () => reject(new Error(`Database did not respond within ${ms}ms`)),
        ms,
      ),
    ),
  ]);
}
