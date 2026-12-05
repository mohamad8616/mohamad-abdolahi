import React from "react";
import { notFound } from "next/navigation";
import { getPageDef, getPageDefaults } from "@/server/content/registry";
import { getPageContent } from "@/server/queries/content";
import ContentEditor from "./ContentEditor";

export const dynamic = "force-dynamic";

export default async function ContentPage({
  params,
}: {
  params: Promise<{ page: string }>;
}) {
  const { page } = await params;
  const pageDef = getPageDef(page);

  if (!pageDef) {
    notFound();
  }

  // getPageContent already merges registry defaults under the DB rows, so a
  // field added to the registry shows its default until it is first saved.
  const content = await getPageContent(page);
  const values = { ...getPageDefaults(page), ...content };

  return <ContentEditor pageDef={pageDef} initialValues={values} />;
}
