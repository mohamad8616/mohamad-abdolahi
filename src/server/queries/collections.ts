import { prisma } from "@/server/prisma";
import { withTimeout } from "@/server/with-timeout";
import { experiences as fallbackExperiences } from "../../../prisma/seed-data";
import type {
  Experience,
  OfferCard,
  Skill,
  SocialLink,
} from "@/server/definitions";

/**
 * Seed defaults for the collections. These mirror what the site rendered
 * before the dashboard existed, so a dead database still shows the real
 * content rather than an empty section.
 */
const fallbackSkills: Skill[] = [
  { name: "JavaScript", category: "frontend", sortOrder: 0 },
  { name: "TypeScript", category: "frontend", sortOrder: 1 },
  { name: "React.js", category: "frontend", sortOrder: 2 },
  { name: "Next.js", category: "frontend", sortOrder: 3 },
  { name: "SCSS", category: "frontend", sortOrder: 4 },
  { name: "Tailwind CSS", category: "frontend", sortOrder: 5 },
  { name: "Node.js", category: "backend", sortOrder: 6 },
  { name: "GraphQL", category: "backend", sortOrder: 7 },
  { name: "Apollo", category: "backend", sortOrder: 8 },
  { name: "Redux", category: "frontend", sortOrder: 9 },
  { name: "Framer Motion", category: "frontend", sortOrder: 10 },
  { name: "Three.js", category: "frontend", sortOrder: 11 },
  { name: "Webpack", category: "tooling", sortOrder: 12 },
  { name: "Vite", category: "tooling", sortOrder: 13 },
  { name: "Docker", category: "tooling", sortOrder: 14 },
  { name: "Git", category: "tooling", sortOrder: 15 },
  { name: "Figma", category: "tooling", sortOrder: 16 },
];

const fallbackOfferCards: OfferCard[] = [
  {
    title: "Web Development",
    description:
      "Creating modern, responsive, and performant web applications using React, Next.js, and other cutting-edge technologies.",
    icon: "FaCode",
    sortOrder: 0,
  },
  {
    title: "UI/UX Design",
    description:
      "Designing intuitive and engaging user interfaces with a focus on user experience and modern design principles.",
    icon: "FaPalette",
    sortOrder: 1,
  },
  {
    title: "Full Stack Solutions",
    description:
      "End-to-end development services from database design to frontend implementation and deployment.",
    icon: "FaServer",
    sortOrder: 2,
  },
  {
    title: "API Development",
    description:
      "Creating robust RESTful and GraphQL APIs with proper documentation, authentication, and security best practices.",
    icon: "FaDatabase",
    sortOrder: 3,
  },
  {
    title: "Performance Optimization",
    description:
      "Optimizing application performance through code optimization, caching strategies, and efficient resource management.",
    icon: "FaRocket",
    sortOrder: 4,
  },
];

const fallbackSocials: SocialLink[] = [
  {
    platform: "github",
    label: "GitHub",
    url: "https://www.github.com/mohamad8616",
    sortOrder: 0,
  },
  {
    platform: "linkedin",
    label: "LinkedIn",
    url: "https://www.linkedin.com/in/mohamad-abdolahi",
    sortOrder: 1,
  },
  {
    platform: "instagram",
    label: "Instagram",
    url: "https://instagram.com",
    sortOrder: 2,
  },
];

/**
 * Shared read helper for the collection tables.
 *
 * Each collection falls back to its bundled defaults when the database is
 * unreachable, matching the behaviour of getProjects and getPageContent.
 */
async function readCollection<T>(
  label: string,
  read: () => Promise<T[]>,
  fallback: T[],
): Promise<T[]> {
  try {
    const rows = await withTimeout(read());
    // An empty table means the seed has not run yet — serve the defaults
    // rather than rendering an empty section.
    return rows.length > 0 ? rows : fallback;
  } catch (error) {
    console.error(
      `[collections] Database unreachable for "${label}", serving defaults:`,
      error instanceof Error ? error.message : error,
    );
    return fallback;
  }
}

export async function getExperiences(): Promise<Experience[]> {
  return readCollection(
    "experience",
    () => prisma.experience.findMany({ orderBy: { sortOrder: "asc" } }),
    fallbackExperiences,
  );
}

export async function getSkills(): Promise<Skill[]> {
  return readCollection(
    "skill",
    () => prisma.skill.findMany({ orderBy: { sortOrder: "asc" } }),
    fallbackSkills,
  );
}

export async function getOfferCards(): Promise<OfferCard[]> {
  return readCollection(
    "offerCard",
    () => prisma.offerCard.findMany({ orderBy: { sortOrder: "asc" } }),
    fallbackOfferCards,
  );
}

export async function getSocialLinks(): Promise<SocialLink[]> {
  return readCollection(
    "socialLink",
    () => prisma.socialLink.findMany({ orderBy: { sortOrder: "asc" } }),
    fallbackSocials,
  );
}
