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
import {
  projectInputSchema,
  slugFromTitle,
} from "@/server/validation/project";

export async function GET() {
  const session = await getAdminSession();
  if (!session) return unauthorized();

  try {
    const projects = await prisma.project.findMany({
      orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
      include: {
        links: { orderBy: { sortOrder: "asc" } },
        images: { orderBy: { sortOrder: "asc" } },
      },
    });
    return NextResponse.json({ data: projects });
  } catch (error) {
    console.error("[projects] list failed:", error);
    return serverError("Could not load projects");
  }
}

export async function POST(request: Request) {
  const session = await getAdminSession();
  if (!session) return unauthorized();

  const body = await readJson(request);
  if (body === null) return badRequest("Invalid JSON body");

  const parsed = projectInputSchema.safeParse(body);
  if (!parsed.success) {
    return badRequest(formatZodError(parsed.error), "VALIDATION_ERROR");
  }

  const input = parsed.data;
  const slug = input.slug || slugFromTitle(input.title);

  if (!slug) {
    return badRequest("Could not derive a slug from the title", "INVALID_SLUG");
  }

  try {
    const existing = await prisma.project.findUnique({ where: { slug } });
    if (existing) {
      return badRequest(`A project with slug "${slug}" already exists`, "DUPLICATE_SLUG");
    }

    const project = await prisma.project.create({
      data: {
        title: input.title,
        slug,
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

    revalidatePath("/", "layout");
    return NextResponse.json({ data: project }, { status: 201 });
  } catch (error) {
    console.error("[projects] create failed:", error);
    return serverError("Could not create project");
  }
}
