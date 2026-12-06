import { prisma } from "@/server/prisma";

/**
 * Media rows plus how many places on the site reference each URL.
 *
 * Usage is computed in three bulk reads rather than per row, so the list stays
 * a fixed number of round-trips however many images are stored. The count is
 * advisory: DELETE re-checks before removing a blob, so a stale count can
 * never cause data loss.
 */
export async function getMediaWithUsage() {
  const rows = await prisma.media.findMany({ orderBy: { createdAt: "desc" } });

  // The counts are advisory, so a failure here must not cost the caller the
  // whole list. Rows come back without `usage` instead, and DELETE still
  // refuses to remove a referenced blob.
  const usage = new Map<string, number>();

  try {
    const [projectCovers, blockValues, galleryImages] = await Promise.all([
      prisma.project.findMany({ select: { img: true } }),
      prisma.contentBlock.findMany({ select: { value: true } }),
      prisma.projectImage.findMany({ select: { url: true } }),
    ]);

    const bump = (url: string | null) => {
      if (url) usage.set(url, (usage.get(url) ?? 0) + 1);
    };

    for (const p of projectCovers) bump(p.img);
    for (const b of blockValues) bump(b.value);
    for (const g of galleryImages) bump(g.url);
  } catch (error) {
    console.error("[media] usage lookup failed, returning list without counts:", error);
    return rows;
  }

  return rows.map((row) => ({ ...row, usage: usage.get(row.url) ?? 0 }));
}
