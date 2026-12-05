import React from "react";
import Portfolio from "@/components/portfolio/Portfolio";
import Hero from "@/components/Hero";
import WhatIOffer from "@/components/WhatIOffer";
import PageShell from "@/components/PageShell";
import { getProjects } from "@/server/queries/projects";

// Server Component: projects are read from the database during render, so the
// client never fetches and the gallery has content on first paint.
async function Page() {
  const projects = await getProjects();

  return (
    <PageShell className="h-auto w-full bg-white font-semibold text-slate-800 dark:bg-transparent">
      <Hero />
      <WhatIOffer />
      <Portfolio projects={projects} />
    </PageShell>
  );
}

export default Page;
