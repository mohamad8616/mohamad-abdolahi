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
  isUniqueViolation,
  jsonError,
  readJson,
} from "@/server/api";

/**
 * Item-level update and delete for the collections.
 *
 * Explicit branches per collection, for the same reason as the collection
 * route: a union of Prisma delegates is not callable.
 */

const skillSchema = z.object({
  name: z.string().trim().min(1).max(60),
  category: z.string().trim().max(40).nullable().optional(),
  sortOrder: z.number().int().min(0).default(0),
});

const experienceSchema = z.object({
  jobTitle: z.string().trim().min(1).max(160),
  jobDesc: z.array(z.string().trim().max(500)).max(20).default([]),
  jobDate: z.string().trim().min(1).max(80),
  jobCompany: z.string().trim().max(120).nullable().optional(),
  sortOrder: z.number().int().min(0).default(0),
});

const offerSchema = z.object({
  title: z.string().trim().min(1).max(120),
  description: z.string().trim().min(1).max(2000),
  icon: z.string().trim().max(40).default("FaCode"),
  sortOrder: z.number().int().min(0).default(0),
});

const socialSchema = z.object({
  platform: z.string().trim().min(1).max(40),
  label: z.string().trim().min(1).max(80),
  url: z.string().trim().url().max(2000),
  sortOrder: z.number().int().min(0).default(0),
});

const COLLECTIONS = ["skills", "experiences", "offers", "socials"] as const;
type CollectionName = (typeof COLLECTIONS)[number];

const isCollection = (name: string): name is CollectionName =>
  (COLLECTIONS as readonly string[]).includes(name);

class ValidationError extends Error {
  constructor(public zodError: z.ZodError) {
    super("Validation failed");
    this.name = "ValidationError";
  }
}

function parseId(raw: string): number | null {
  const id = Number(raw);
  return Number.isInteger(id) && id > 0 ? id : null;
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ name: string; id: string }> },
) {
  const session = await getAdminSession();
  if (!session) return unauthorized();

  const { name, id: rawId } = await context.params;
  if (!isCollection(name)) return notFound(`Unknown collection "${name}"`);

  const id = parseId(rawId);
  if (id === null) return badRequest("Invalid id", "INVALID_ID");

  const body = await readJson(request);
  if (body === null) return badRequest("Invalid JSON body");

  try {
    const row = await (() => {
      switch (name) {
        case "skills": {
          const parsed = skillSchema.safeParse(body);
          if (!parsed.success) throw new ValidationError(parsed.error);
          return prisma.skill.update({ where: { id }, data: parsed.data });
        }
        case "experiences": {
          const parsed = experienceSchema.safeParse(body);
          if (!parsed.success) throw new ValidationError(parsed.error);
          return prisma.experience.update({ where: { id }, data: parsed.data });
        }
        case "offers": {
          const parsed = offerSchema.safeParse(body);
          if (!parsed.success) throw new ValidationError(parsed.error);
          return prisma.offerCard.update({ where: { id }, data: parsed.data });
        }
        case "socials": {
          const parsed = socialSchema.safeParse(body);
          if (!parsed.success) throw new ValidationError(parsed.error);
          return prisma.socialLink.update({ where: { id }, data: parsed.data });
        }
      }
    })();

    revalidatePath("/", "layout");
    return NextResponse.json({ data: row });
  } catch (error) {
    if (error instanceof ValidationError) {
      return badRequest(formatZodError(error.zodError), "VALIDATION_ERROR");
    }
    // Renaming a skill onto a name that already exists (Skill.name is @unique).
    if (isUniqueViolation(error)) {
      return jsonError(
        "Another item already uses that name.",
        "DUPLICATE",
        409,
      );
    }
    console.error(`[collections] update ${name}/${id} failed:`, error);
    return serverError("Could not update item");
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ name: string; id: string }> },
) {
  const session = await getAdminSession();
  if (!session) return unauthorized();

  const { name, id: rawId } = await context.params;
  if (!isCollection(name)) return notFound(`Unknown collection "${name}"`);

  const id = parseId(rawId);
  if (id === null) return badRequest("Invalid id", "INVALID_ID");

  try {
    await (() => {
      switch (name) {
        case "skills":
          return prisma.skill.delete({ where: { id } });
        case "experiences":
          return prisma.experience.delete({ where: { id } });
        case "offers":
          return prisma.offerCard.delete({ where: { id } });
        case "socials":
          return prisma.socialLink.delete({ where: { id } });
      }
    })();

    revalidatePath("/", "layout");
    return NextResponse.json({ data: { id } });
  } catch (error) {
    console.error(`[collections] delete ${name}/${id} failed:`, error);
    return serverError("Could not delete item");
  }
}
