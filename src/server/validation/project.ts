import { z } from "zod";

/**
 * Validation shared by the project route handlers.
 *
 * Every admin mutation is parsed through one of these before it reaches
 * Prisma, so a malformed body becomes a 400 rather than a 500.
 */

const trimmed = (max: number) => z.string().trim().max(max);

export const linkSchema = z.object({
  label: trimmed(80).min(1, "Label is required"),
  url: trimmed(2000).url("Must be a valid URL"),
  kind: z.enum(["demo", "repo", "case-study", "video", "other"]).default("demo"),
  sortOrder: z.number().int().min(0).optional(),
});

export const imageSchema = z.object({
  url: trimmed(2000).min(1, "Image URL is required"),
  alt: trimmed(200).nullable().optional(),
  sortOrder: z.number().int().min(0).optional(),
});

export const projectInputSchema = z.object({
  title: trimmed(200).min(1, "Title is required"),
  slug: trimmed(200)
    .regex(
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
      "Slug must be lowercase words separated by hyphens",
    )
    .optional(),
  desc: trimmed(5000).min(1, "Description is required"),
  img: trimmed(2000).min(1, "Cover image is required"),
  technologies: z.array(trimmed(60)).max(30).default([]),
  featured: z.boolean().default(false),
  published: z.boolean().default(true),
  sortOrder: z.number().int().min(0).default(0),
  links: z.array(linkSchema).max(10).default([]),
  images: z.array(imageSchema).max(20).default([]),
});

export const reorderSchema = z.object({
  ids: z.array(z.number().int().positive()).max(500),
});

export type ProjectInput = z.infer<typeof projectInputSchema>;

/** Derives a URL-safe slug from a title when the client did not send one. */
export function slugFromTitle(title: string): string {
  return title
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
