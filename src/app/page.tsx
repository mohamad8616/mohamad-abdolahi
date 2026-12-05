import React from "react";
import Portfolio from "@/components/portfolio/Portfolio";
import Hero from "@/components/Hero";
import WhatIOffer from "@/components/WhatIOffer";
import PageShell from "@/components/PageShell";
import { getProjects } from "@/server/queries/projects";
import { getPageContent } from "@/server/queries/content";
import { getOfferCards } from "@/server/queries/collections";

// Server Component: content and projects are read during render, so the client
// never fetches and the page has content on first paint.
async function Page() {
  const [projects, content, offerCards] = await Promise.all([
    getProjects(),
    getPageContent("home"),
    getOfferCards(),
  ]);

  return (
    <PageShell className="h-auto w-full bg-white font-semibold text-slate-800 dark:bg-transparent">
      <Hero content={content} />
      <WhatIOffer heading={content["offer.heading"] ?? ""} cards={offerCards} />
      <Portfolio projects={projects} hireContent={content} />
    </PageShell>
  );
}

export default Page;
