import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getAdminSession } from "@/server/require-admin";
import { prisma } from "@/server/prisma";
import {
  unauthorized,
  badRequest,
  notFound,
  serverError,
  formatZodError,
  readJson,
} from "@/server/api";
import { getPageDef } from "@/server/content/registry";

/**
 * Bulk upsert of a page's content blocks.
 *
 * Only keys that exist in the registry are accepted, so a crafted request
 * cannot write arbitrary rows into the table.
 */

const blockSchema = z.object({
  section: z.string().trim().min(1).max(60),
  key: z.string().trim().min(1).max(80),
  value: z.string().max(20000),
});

const bodySchema = z.object({
  blocks: z.array(blockSchema).max(200),
});

export async function GET(
  _request: Request,
  context: { params: Promise<{ page: string }> },
) {
  const session = await getAdminSession();
  if (!session) return unauthorized();

  const { page } = await context.params;
  if (!getPageDef(page)) return notFound(`Unknown page "${page}"`);

  try {
    const blocks = await prisma.contentBlock.findMany({
      where: { page },
      orderBy: { sortOrder: "asc" },
    });
    return NextResponse.json({ data: blocks });
  } catch (error) {
    console.error("[content] read failed:", error);
    return serverError("Could not load content");
  }
}

export async function PUT(
  request: Request,
  context: { params: Promise<{ page: string }> },
) {
  const session = await getAdminSession();
  if (!session) return unauthorized();

  const { page } = await context.params;
  const pageDef = getPageDef(page);
  if (!pageDef) return notFound(`Unknown page "${page}"`);

  const body = await readJson(request);
  if (body === null) return badRequest("Invalid JSON body");

  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) {
    return badRequest(formatZodError(parsed.error), "VALIDATION_ERROR");
  }

  // Build the set of keys this page actually declares.
  const allowed = new Map<string, { type: string; sortOrder: number }>();
  let sortOrder = 0;
  for (const section of pageDef.sections) {
    for (const field of section.fields) {
      allowed.set(`${section.section}.${field.key}`, {
        type: field.type,
        sortOrder: sortOrder++,
      });
    }
  }

  // Rows for fields the registry no longer declares are dropped rather than
  // rejected. Renaming or removing a field leaves its old rows behind, and a
  // 400 for those made the whole page unsavable until the row was deleted by
  // hand. Dropping still guarantees a crafted request cannot write a row for
  // an arbitrary key.
  const ignored: string[] = [];
  const writes = parsed.data.blocks.filter((block) => {
    const id = `${block.section}.${block.key}`;
    if (!allowed.has(id)) {
      ignored.push(id);
      return false;
    }
    return true;
  });

  if (ignored.length > 0) {
    console.warn(
      `[content] ignored ${ignored.length} field(s) not declared for page "${page}": ${ignored.join(", ")}`,
    );
  }

  try {
    // One transaction so a partially applied save cannot leave the page in a
    // mixed state.
    await prisma.$transaction(
      writes.map((block) => {
        const meta = allowed.get(`${block.section}.${block.key}`)!;
        return prisma.contentBlock.upsert({
          where: {
            page_section_key: {
              page,
              section: block.section,
              key: block.key,
            },
          },
          update: { value: block.value, type: meta.type },
          create: {
            page,
            section: block.section,
            key: block.key,
            type: meta.type,
            value: block.value,
            sortOrder: meta.sortOrder,
          },
        });
      }),
    );

    revalidatePath("/", "layout");
    return NextResponse.json({
      data: { page, updated: writes.length, ignored },
    });
  } catch (error) {
    console.error("[content] save failed:", error);
    return serverError("Could not save content");
  }
}
