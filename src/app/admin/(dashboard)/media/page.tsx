import React from "react";
import { prisma } from "@/server/prisma";
import { withTimeout } from "@/server/with-timeout";
import MediaLibrary from "./MediaLibrary";
import type { Media } from "@/server/media-types";

export const dynamic = "force-dynamic";

export default async function MediaPage() {
  let media: Media[] = [];

  try {
    const rows = await withTimeout(
      prisma.media.findMany({ orderBy: { createdAt: "desc" } }),
      5000,
    );
    // DateTime is not serializable across the RSC boundary.
    media = rows.map((row) => ({ ...row, createdAt: row.createdAt.toISOString() }));
  } catch (error) {
    console.error("[media] page query failed:", error);
  }

  return <MediaLibrary initialMedia={media} />;
}
