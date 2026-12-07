import React from "react";
import Portfolio from "@/components/portfolio/Portfolio";
import PageShell from "@/components/PageShell";
import { GoArrowDown } from "react-icons/go";
import { getProjects } from "@/server/queries/projects";
import { getPageContent } from "@/server/queries/content";

// Per request: shares the same data path as the home page, so the same
// build-time prerender problem applied here.
export const dynamic = "force-dynamic";

// Server Component: shares the same data path as the home page.
async function PortfolioPage() {
  const [projects, content] = await Promise.all([
    getProjects(),
    getPageContent("portfolio"),
  ]);

  return (
    <PageShell className="h-full">
      <div className="flex h-[calc(100vh-6rem)] w-screen flex-col items-center justify-center text-center text-6xl md:text-8xl">
        <h1 className="text-stone-700 dark:text-stone-300">
          {content["header.heading"] ?? ""}
        </h1>
        <p>
          <GoArrowDown className="mt-20 text-[var(--btn-primary)]" />
        </p>
      </div>
      <Portfolio projects={projects} hireContent={content} />
    </PageShell>
  );
}

export default PortfolioPage;
