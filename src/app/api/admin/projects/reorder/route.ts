import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getAdminSession } from "@/server/require-admin";
import { prisma } from "@/server/prisma";
import {
  unauthorized,
  badRequest,
  serverError,
  formatZodError,
  readJson,
} from "@/server/api";
import { reorderSchema } from "@/server/validation/project";

/**
 * Persists a new display order. The client sends the full ordered id list, so
 * the server does not have to guess which rows moved.
 */
export async function POST(request: Request) {
  const session = await getAdminSession();
  if (!session) return unauthorized();

  const body = await readJson(request);
  if (body === null) return badRequest("Invalid JSON body");

  const parsed = reorderSchema.safeParse(body);
  if (!parsed.success) {
    return badRequest(formatZodError(parsed.error), "VALIDATION_ERROR");
  }

  const { ids } = parsed.data;

  try {
    await prisma.$transaction(
      ids.map((id, index) =>
        prisma.project.update({
          where: { id },
          data: { sortOrder: index },
        }),
      ),
    );

    revalidatePath("/", "layout");
    return NextResponse.json({ data: { ids } });
  } catch (error) {
    console.error("[projects] reorder failed:", error);
    return serverError("Could not save the new order");
  }
}
