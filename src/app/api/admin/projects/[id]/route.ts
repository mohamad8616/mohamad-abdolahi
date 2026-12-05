import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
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
import { projectInputSchema } from "@/server/validation/project";

/** Parses the `[id]` segment, rejecting anything that is not a positive int. */
function parseId(raw: string): number | null {
  const id = Number(raw);
  return Number.isInteger(id) && id > 0 ? id : null;
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const session = await getAdminSession();
  if (!session) return unauthorized();

  const id = parseId((await context.params).id);
  if (id === null) return badRequest("Invalid id", "INVALID_ID");

  try {
    const project = await prisma.project.findUnique({
      where: { id },
      include: {
        links: { orderBy: { sortOrder: "asc" } },
        images: { orderBy: { sortOrder: "asc" } },
      },
    });

    if (!project) return notFound("Project not found");
    return NextResponse.json({ data: project });
  } catch (error) {
    console.error("[projects] read failed:", error);
    return serverError("Could not load project");
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const session = await getAdminSession();
  if (!session) return unauthorized();

  const id = parseId((await context.params).id);
  if (id === null) return badRequest("Invalid id", "INVALID_ID");

  const body = await readJson(request);
  if (body === null) return badRequest("Invalid JSON body");

  const parsed = projectInputSchema.safeParse(body);
  if (!parsed.success) {
    return badRequest(formatZodError(parsed.error), "VALIDATION_ERROR");
  }

  const input = parsed.data;

  try {
    const current = await prisma.project.findUnique({ where: { id } });
    if (!current) return notFound("Project not found");

    if (input.slug && input.slug !== current.slug) {
      const clash = await prisma.project.findUnique({
        where: { slug: input.slug },
      });
      if (clash) {
        return badRequest(
          `A project with slug "${input.slug}" already exists`,
          "DUPLICATE_SLUG",
        );
      }
    }

    // Links and gallery are replaced wholesale inside one transaction, so a
    // failure part-way cannot leave a project with half its links.
    const project = await prisma.$transaction(async (tx) => {
      await tx.projectLink.deleteMany({ where: { projectId: id } });
      await tx.projectImage.deleteMany({ where: { projectId: id } });

      return tx.project.update({
        where: { id },
        data: {
          title: input.title,
          slug: input.slug ?? current.slug,
          desc: input.desc,
          img: input.img,
          technologies: input.technologies,
          featured: input.featured,
          published: input.published,
          sortOrder: input.sortOrder,
          links: {
            create: input.links.map((link, index) => ({
              ...link,
              sortOrder: link.sortOrder ?? index,
            })),
          },
          images: {
            create: input.images.map((image, index) => ({
              ...image,
              sortOrder: image.sortOrder ?? index,
            })),
          },
        },
        include: {
          links: { orderBy: { sortOrder: "asc" } },
          images: { orderBy: { sortOrder: "asc" } },
        },
      });
    });

    revalidatePath("/", "layout");
    return NextResponse.json({ data: project });
  } catch (error) {
    console.error("[projects] update failed:", error);
    return serverError("Could not update project");
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const session = await getAdminSession();
  if (!session) return unauthorized();

  const id = parseId((await context.params).id);
  if (id === null) return badRequest("Invalid id", "INVALID_ID");

  try {
    const existing = await prisma.project.findUnique({ where: { id } });
    if (!existing) return notFound("Project not found");

    // Links and gallery rows cascade via the schema's onDelete: Cascade.
    await prisma.project.delete({ where: { id } });

    revalidatePath("/", "layout");
    return NextResponse.json({ data: { id } });
  } catch (error) {
    console.error("[projects] delete failed:", error);
    return serverError("Could not delete project");
  }
}
