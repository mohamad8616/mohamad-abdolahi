import React from "react";
import Link from "next/link";
import { requireAdmin } from "@/server/require-admin";
import { prisma } from "@/server/prisma";
import { withTimeout } from "@/server/with-timeout";

export const dynamic = "force-dynamic";

async function countSafely(fn: () => Promise<number>) {
  try {
    return await withTimeout(fn(), 5000);
  } catch {
    return null;
  }
}

export default async function AdminOverviewPage() {
  // Guard in the page as well as the layout: a layout redirect does not stop
  // this component from streaming.
  await requireAdmin();

  const [projects, media, blocks, skills, experiences, offers] =
    await Promise.all([
      countSafely(() => prisma.project.count()),
      countSafely(() => prisma.media.count()),
      countSafely(() => prisma.contentBlock.count()),
      countSafely(() => prisma.skill.count()),
      countSafely(() => prisma.experience.count()),
      countSafely(() => prisma.offerCard.count()),
    ]);

  const stats = [
    { label: "Projects", value: projects, href: "/admin/projects" },
    { label: "Photos", value: media, href: "/admin/media" },
    { label: "Content blocks", value: blocks, href: "/admin/content" },
    { label: "Skills", value: skills, href: "/admin/collections" },
    { label: "Experiences", value: experiences, href: "/admin/collections" },
    { label: "Offer cards", value: offers, href: "/admin/collections" },
  ];

  return (
    <div>
      <h1 className="mb-1 text-2xl font-bold text-stone-800 dark:text-stone-100">
        Overview
      </h1>
      <p className="mb-6 text-sm text-stone-500 dark:text-stone-400">
        Everything on the public site is editable from here.
      </p>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
        {stats.map((stat) => (
          <Link
            key={stat.label}
            href={stat.href}
            className="rounded-xl border border-stone-200 bg-white p-5 transition-colors hover:border-[#415A77] dark:border-stone-800 dark:bg-stone-900"
          >
            <p className="text-sm text-stone-500 dark:text-stone-400">
              {stat.label}
            </p>
            <p className="mt-1 text-3xl font-bold text-stone-800 dark:text-stone-100">
              {stat.value === null ? "—" : stat.value}
            </p>
          </Link>
        ))}
      </div>

      <p className="mt-6 text-xs text-stone-400">
        A dash means the database did not respond in time.
      </p>
    </div>
  );
}
