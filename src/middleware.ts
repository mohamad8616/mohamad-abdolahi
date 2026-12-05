import { NextRequest, NextResponse } from "next/server";
import { getSessionCookie } from "better-auth/cookies";

/**
 * Optimistic redirect only — NOT a security boundary.
 *
 * getSessionCookie merely checks that a cookie is present; it does not
 * validate the signature or the session row. Anyone can forge a cookie and
 * get past this. Real enforcement lives in requireAdmin() (pages) and
 * getAdminSession() (route handlers).
 *
 * The point of this file is UX: send a signed-out visitor to the login page
 * without a database round trip on every request.
 */
export function middleware(request: NextRequest) {
  if (!getSessionCookie(request)) {
    const loginUrl = new URL("/admin/login", request.url);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  // Covers /admin exactly plus everything beneath it, while the negative
  // lookahead excludes /admin/login — otherwise the redirect loops.
  matcher: ["/admin", "/admin/((?!login).*)"],
};
