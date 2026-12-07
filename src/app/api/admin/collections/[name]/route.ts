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
 * CRUD for the four repeating collections.
 *
 * Each collection is handled by an explicit branch rather than a
 * `delegate(name)` lookup: Prisma's delegates have incompatible signatures, so
 * a union of them is not callable, and `as never` casts would hide real
 * mistakes. The explicit branches also keep the model allowlist visible.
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

/**
 * Lets the per-collection branches bail out to a 400 from inside the IIFE.
 * Not exported: a route module may only export handlers and route config.
 */
class ValidationError extends Error {
  constructor(public zodError: z.ZodError) {
    super("Validation failed");
    this.name = "ValidationError";
  }
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ name: string }> },
) {
  const session = await getAdminSession();
  if (!session) return unauthorized();

  const { name } = await context.params;
  if (!isCollection(name)) return notFound(`Unknown collection "${name}"`);

  try {
    const rows = await (() => {
      switch (name) {
        case "skills":
          return prisma.skill.findMany({ orderBy: { sortOrder: "asc" } });
        case "experiences":
          return prisma.experience.findMany({ orderBy: { sortOrder: "asc" } });
        case "offers":
          return prisma.offerCard.findMany({ orderBy: { sortOrder: "asc" } });
        case "socials":
          return prisma.socialLink.findMany({ orderBy: { sortOrder: "asc" } });
      }
    })();

    return NextResponse.json({ data: rows });
  } catch (error) {
    console.error(`[collections] list ${name} failed:`, error);
    return serverError("Could not load collection");
  }
}

export async function POST(
  request: Request,
  context: { params: Promise<{ name: string }> },
) {
  const session = await getAdminSession();
  if (!session) return unauthorized();

  const { name } = await context.params;
  if (!isCollection(name)) return notFound(`Unknown collection "${name}"`);

  const body = await readJson(request);
  if (body === null) return badRequest("Invalid JSON body");

  try {
    const row = await (() => {
      switch (name) {
        case "skills": {
          const parsed = skillSchema.safeParse(body);
          if (!parsed.success) throw new ValidationError(parsed.error);
          return prisma.skill.create({ data: parsed.data });
        }
        case "experiences": {
          const parsed = experienceSchema.safeParse(body);
          if (!parsed.success) throw new ValidationError(parsed.error);
          return prisma.experience.create({ data: parsed.data });
        }
        case "offers": {
          const parsed = offerSchema.safeParse(body);
          if (!parsed.success) throw new ValidationError(parsed.error);
          return prisma.offerCard.create({ data: parsed.data });
        }
        case "socials": {
          const parsed = socialSchema.safeParse(body);
          if (!parsed.success) throw new ValidationError(parsed.error);
          return prisma.socialLink.create({ data: parsed.data });
        }
      }
    })();

    revalidatePath("/", "layout");
    return NextResponse.json({ data: row }, { status: 201 });
  } catch (error) {
    if (error instanceof ValidationError) {
      return badRequest(formatZodError(error.zodError), "VALIDATION_ERROR");
    }
    // Skill.name is @unique, so adding two items without renaming the first
    // (both default to "New skill") used to answer 500 "Could not create item"
    // with nothing the admin could act on.
    if (isUniqueViolation(error)) {
      return jsonError(
        "An item with that name already exists. Rename the existing one first.",
        "DUPLICATE",
        409,
      );
    }
    console.error(`[collections] create ${name} failed:`, error);
    return serverError("Could not create item");
  }
}
