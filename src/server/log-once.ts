/**
 * Logs a handled degradation at most once per process, per key.
 *
 * The query helpers fall back to bundled defaults when the database is slow or
 * unreachable. That is a designed outcome, not a crash — but it was logged on
 * every request, so the dev overlay showed the same three red errors on each
 * page load and production logs filled with duplicates of one condition.
 *
 * Real failures still reach `console.error`; they are just not repeated. The
 * key includes the failure kind, so a different error still gets reported.
 */
const reported = new Set<string>();

export function logOnce(
  key: string,
  level: "warn" | "error",
  message: string,
  detail?: unknown,
): void {
  if (reported.has(key)) return;
  reported.add(key);

  if (detail === undefined) {
    if (level === "error") console.error(message);
    else console.warn(message);
    return;
  }

  if (level === "error") console.error(message, detail);
  else console.warn(message, detail);
}
