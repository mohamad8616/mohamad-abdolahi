import { NextResponse } from "next/server";
import { z } from "zod";

/**
 * Shared helpers for the admin route handlers.
 *
 * Every handler under /api/admin must call requireAdminApi() before reading
 * the request body, so an unauthenticated caller cannot trigger a database
 * write or a blob upload.
 */

export type ApiError = { error: string; code: string };

export function jsonError(
  error: string,
  code: string,
  status: number,
): NextResponse<ApiError> {
  return NextResponse.json({ error, code }, { status });
}

export const unauthorized = () =>
  jsonError("Authentication required", "UNAUTHORIZED", 401);

export const badRequest = (message: string, code = "BAD_REQUEST") =>
  jsonError(message, code, 400);

export const notFound = (message = "Not found") =>
  jsonError(message, "NOT_FOUND", 404);

export const serverError = (message = "Something went wrong") =>
  jsonError(message, "INTERNAL_ERROR", 500);

/** Turns a Zod failure into a single readable sentence. */
export function formatZodError(error: z.ZodError): string {
  return error.issues
    .map((issue) => {
      const path = issue.path.join(".");
      return path ? `${path}: ${issue.message}` : issue.message;
    })
    .join("; ");
}

/** Parses JSON, returning null when the body is absent or malformed. */
export async function readJson(request: Request): Promise<unknown | null> {
  try {
    return await request.json();
  } catch {
    return null;
  }
}
