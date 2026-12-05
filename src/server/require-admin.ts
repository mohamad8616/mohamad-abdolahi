import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/server/auth";

/**
 * Authorization for Server Components. Redirects when there is no admin
 * session, so an unauthorized page never renders.
 *
 * This is the real security boundary. The middleware only checks that a
 * cookie exists and must never be relied on on its own.
 *
 * Fails closed: if the session lookup itself errors (database unreachable,
 * for instance) the caller is treated as unauthenticated and redirected,
 * rather than being shown a 500 that may leak a stack trace.
 */
export async function requireAdmin() {
  const session = await readSession();

  if (!session) {
    redirect("/admin/login");
  }

  if (session.user.role !== "admin") {
    redirect("/admin/login?error=forbidden");
  }

  return session;
}

/**
 * Authorization for route handlers. Returns null instead of redirecting so
 * the caller can answer with a 401/403 JSON body.
 *
 * Fails closed on lookup errors for the same reason as `requireAdmin`: a
 * database outage must not become an authorization bypass or a 500.
 */
export async function getAdminSession() {
  const session = await readSession();
  return session?.user.role === "admin" ? session : null;
}

/**
 * Reads the session, converting any failure into `null`.
 *
 * Better Auth throws when the session table cannot be read (e.g. Prisma
 * P1001 while the database is unreachable). Letting that escape would turn
 * "unauthenticated" into "500", so every caller sees a missing session
 * instead and applies its own deny path.
 */
async function readSession() {
  try {
    return await auth.api.getSession({ headers: await headers() });
  } catch (error) {
    console.error("[auth] session lookup failed:", error);
    return null;
  }
}
