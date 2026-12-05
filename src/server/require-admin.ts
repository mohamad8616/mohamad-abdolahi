import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/server/auth";

/**
 * Authorization for Server Components. Redirects when there is no admin
 * session, so an unauthorized page never renders.
 *
 * This is the real security boundary. The middleware only checks that a
 * cookie exists and must never be relied on on its own.
 */
export async function requireAdmin() {
  const session = await auth.api.getSession({ headers: await headers() });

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
 */
export async function getAdminSession() {
  const session = await auth.api.getSession({ headers: await headers() });
  return session?.user.role === "admin" ? session : null;
}
