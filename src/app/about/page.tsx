import React from "react";
import AboutClient from "./AboutClient";
import { getPageContent } from "@/server/queries/content";
import { getExperiences, getSkills } from "@/server/queries/collections";

export const metadata = {
  title: "About",
  description: "Biography, experience and skills.",
};

// Per request, for the same reason as the home page: the copy and the lists
// come from the database, so a build-time prerender would freeze whatever was
// readable (or the fallback) at build time.
export const dynamic = "force-dynamic";

// Server Component: fetches copy and lists, then hands them to the client
// shell that owns the scroll-linked animation.
export default async function AboutPage() {
  const [content, experiences, skills] = await Promise.all([
    getPageContent("about"),
    getExperiences(),
    getSkills(),
  ]);

  return (
    <AboutClient content={content} experiences={experiences} skills={skills} />
  );
}
