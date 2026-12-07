import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { put, del } from "@vercel/blob";
import { z } from "zod";
import { getAdminSession } from "@/server/require-admin";
import { prisma } from "@/server/prisma";
import { getMediaWithUsage } from "@/server/queries/media";
import {
  unauthorized,
  badRequest,
  notFound,
  serverError,
  formatZodError,
  readJson,
} from "@/server/api";

/**
 * Media library backed by Vercel Blob.
 *
 * Auth is checked before the body is read: an anonymous request must not be
 * able to write to the blob store, even a rejected one.
 */

const ALLOWED_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
  "image/svg+xml",
];

const MAX_BYTES = 5 * 1024 * 1024; // 5 MB

/** Only the metadata we actually own can be edited; the blob itself cannot. */
const patchSchema = z.object({
  alt: z.string().trim().max(200).nullable().optional(),
});

/** Keep folder names safe to embed in a blob pathname. */
function sanitizeFolder(raw: string): string {
  const cleaned = raw.replace(/[^a-z0-9-_]/gi, "").slice(0, 40);
  return cleaned || "misc";
}

/** Strip directory components and anything that could escape the folder. */
function sanitizeFilename(raw: string): string {
  const base = raw.split(/[\\/]/).pop() ?? "file";
  const cleaned = base.replace(/[^\w.-]/g, "_").slice(0, 120);
  return cleaned || "file";
}

/** Reads an optional positive integer from the form data. */
function optionalDimension(value: FormDataEntryValue | null): number | null {
  if (value === null) return null;
  const n = Number(value);
  return Number.isInteger(n) && n > 0 && n < 100_000 ? n : null;
}

export async function GET() {
  const session = await getAdminSession();
  if (!session) return unauthorized();

  try {
    const media = await getMediaWithUsage();
    return NextResponse.json({ data: media });
  } catch (error) {
    console.error("[media] list failed:", error);
    return serverError("Could not load media");
  }
}

export async function POST(request: Request) {
  const session = await getAdminSession();
  if (!session) return unauthorized();

  const blobToken = process.env.BLOB_READ_WRITE_TOKEN;
  if (!blobToken || blobToken.includes("REPLACE_ME")) {
    return serverError(
      "BLOB_READ_WRITE_TOKEN is not configured. Set a real token from the Vercel dashboard (Storage -> your Blob store) before uploading.",
    );
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return badRequest("Expected multipart/form-data");
  }

  const file = form.get("file");
  if (!(file instanceof File)) {
    return badRequest("Missing file", "NO_FILE");
  }

  if (!ALLOWED_TYPES.includes(file.type)) {
    return badRequest(
      `Unsupported type "${file.type}". Allowed: ${ALLOWED_TYPES.join(", ")}`,
      "UNSUPPORTED_TYPE",
    );
  }

  if (file.size > MAX_BYTES) {
    return badRequest("File is larger than 5 MB", "FILE_TOO_LARGE");
  }

  if (file.size === 0) {
    return badRequest("File is empty", "EMPTY_FILE");
  }

  const folder = sanitizeFolder(String(form.get("folder") ?? "misc"));
  const alt = String(form.get("alt") ?? "").trim().slice(0, 200) || null;
  // Captured in the browser, where the image can be decoded cheaply.
  const width = optionalDimension(form.get("width"));
  const height = optionalDimension(form.get("height"));

  let blob: Awaited<ReturnType<typeof put>>;

  try {
    blob = await put(`${folder}/${sanitizeFilename(file.name)}`, file, {
      // Portfolio images must be publicly viewable.
      access: "public",
      addRandomSuffix: true,
      contentType: file.type,
    });
  } catch (error) {
    console.error("[media] blob upload failed:", error);
    return serverError("Could not upload to Blob storage");
  }

  try {
    const media = await prisma.media.create({
      data: {
        url: blob.url,
        pathname: blob.pathname,
        filename: file.name,
        mimeType: file.type,
        size: file.size,
        width,
        height,
        alt,
        folder,
      },
    });

    revalidatePath("/", "layout");
    return NextResponse.json({ data: media }, { status: 201 });
  } catch (error) {
    // The blob is already stored, so a database failure would leave an object
    // nothing points at. Remove it rather than leaking storage.
    console.error("[media] row insert failed, rolling back blob:", error);
    await del(blob.url).catch((cleanupError) => {
      console.error("[media] blob rollback failed:", cleanupError);
    });
    return serverError("Could not save the upload");
  }
}

export async function PATCH(request: Request) {
  const session = await getAdminSession();
  if (!session) return unauthorized();

  const { searchParams } = new URL(request.url);
  const id = Number(searchParams.get("id"));

  if (!Number.isInteger(id) || id <= 0) {
    return badRequest("Invalid id", "INVALID_ID");
  }

  const body = await readJson(request);
  if (body === null) return badRequest("Invalid JSON body");

  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return badRequest(formatZodError(parsed.error), "VALIDATION_ERROR");
  }

  try {
    const existing = await prisma.media.findUnique({ where: { id } });
    if (!existing) return notFound("Media not found");

    // Only metadata is editable. `folder` and `filename` are part of the blob
    // pathname, so changing them here would misreport where the file lives.
    // `alt` is written only when the request actually carried the field, so an
    // empty PATCH cannot silently clear it.
    const media = await prisma.media.update({
      where: { id },
      data:
        parsed.data.alt === undefined ? {} : { alt: parsed.data.alt },
    });

    revalidatePath("/", "layout");
    return NextResponse.json({ data: media });
  } catch (error) {
    console.error("[media] update failed:", error);
    return serverError("Could not update media");
  }
}

export async function DELETE(request: Request) {
  const session = await getAdminSession();
  if (!session) return unauthorized();

  const { searchParams } = new URL(request.url);
  const id = Number(searchParams.get("id"));

  if (!Number.isInteger(id) || id <= 0) {
    return badRequest("Invalid id", "INVALID_ID");
  }

  try {
    const media = await prisma.media.findUnique({ where: { id } });
    if (!media) return notFound("Media not found");

    // Refuse to delete a blob that is still referenced, otherwise the live
    // site would show a broken image with no way to tell why.
    const [inProjects, inBlocks, inGallery] = await Promise.all([
      prisma.project.count({ where: { img: media.url } }),
      prisma.contentBlock.count({ where: { value: media.url } }),
      prisma.projectImage.count({ where: { url: media.url } }),
    ]);

    if (inProjects + inBlocks + inGallery > 0) {
      return NextResponse.json(
        {
          error: "This image is still used on the site. Remove the reference first.",
          code: "MEDIA_IN_USE",
        },
        { status: 409 },
      );
    }

    // The row is removed even when the blob is already gone: deleting the blob
    // first meant a missing object left a row that could never be deleted from
    // the library. A surviving blob costs storage; a stuck row costs the admin.
    try {
      await del(media.pathname);
    } catch (blobError) {
      console.error(
        "[media] blob delete failed, removing the row anyway:",
        blobError,
      );
    }
    await prisma.media.delete({ where: { id } });

    revalidatePath("/", "layout");
    return NextResponse.json({ data: { id } });
  } catch (error) {
    console.error("[media] delete failed:", error);
    return serverError("Delete failed");
  }
}
