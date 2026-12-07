import React from "react";
import { requireAdmin } from "@/server/require-admin";
import { prisma } from "@/server/prisma";
import { withTimeout } from "@/server/with-timeout";
import CollectionsEditor, {
  type CollectionItem,
} from "./CollectionsEditor";

export const dynamic = "force-dynamic";

async function safeRead(
  read: () => Promise<CollectionItem[]>,
): Promise<CollectionItem[]> {
  try {
    // No explicit budget: every read shares DB_TIMEOUT_MS, so a slow link has
    // one place to tune instead of six.
    return await withTimeout(read());
  } catch (error) {
    console.error("[collections] page query failed:", error);
    return [];
  }
}

export default async function CollectionsPage() {
  // Guard in the page as well as the layout: a layout redirect does not stop
  // this component from streaming.
  await requireAdmin();

  const [skills, experiences, offers, socials] = await Promise.all([
    safeRead(() => prisma.skill.findMany({ orderBy: { sortOrder: "asc" } })),
    safeRead(() =>
      prisma.experience.findMany({ orderBy: { sortOrder: "asc" } }),
    ),
    safeRead(() =>
      prisma.offerCard.findMany({ orderBy: { sortOrder: "asc" } }),
    ),
    safeRead(() =>
      prisma.socialLink.findMany({ orderBy: { sortOrder: "asc" } }),
    ),
  ]);

  return (
    <CollectionsEditor
      initial={{ skills, experiences, offers, socials }}
    />
  );
}
