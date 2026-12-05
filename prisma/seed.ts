/**
 * Idempotent seed. Safe to re-run: every write is an upsert keyed on a natural
 * key, so existing edits made from the dashboard are preserved.
 *
 * Usage:
 *   pnpm exec tsx prisma/seed.ts
 */
import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { contentRegistry } from "../src/server/content/registry";
import { items, experiences } from "./seed-data";
import { slugify } from "../src/server/queries/projects";

const prisma = new PrismaClient();

async function seedContentBlocks() {
  let count = 0;

  for (const pageDef of contentRegistry) {
    let sortOrder = 0;

    for (const section of pageDef.sections) {
      for (const field of section.fields) {
        // `update` deliberately does nothing: re-running the seed must not
        // overwrite copy the owner has since changed in the dashboard.
        await prisma.contentBlock.upsert({
          where: {
            page_section_key: {
              page: pageDef.page,
              section: section.section,
              key: field.key,
            },
          },
          update: {},
          create: {
            page: pageDef.page,
            section: section.section,
            key: field.key,
            type: field.type,
            value: field.defaultValue,
            sortOrder: sortOrder++,
          },
        });
        count++;
      }
    }
  }

  return count;
}

async function seedProjects() {
  let count = 0;

  for (const [index, seed] of items.entries()) {
    const slug = slugify(seed.title);

    const project = await prisma.project.upsert({
      where: { slug },
      update: {},
      create: {
        slug,
        title: seed.title,
        desc: seed.desc,
        img: seed.img,
        technologies: seed.technologies
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean),
        featured: false,
        published: true,
        sortOrder: index,
        createdAt: new Date(seed.createdAt),
      },
    });

    // Links are only created when the project has none, so dashboard edits to
    // an existing project's links survive a re-seed.
    const existingLinks = await prisma.projectLink.count({
      where: { projectId: project.id },
    });

    if (existingLinks === 0) {
      await prisma.projectLink.createMany({
        data: [
          {
            projectId: project.id,
            label: "Live Demo",
            url: seed.link,
            kind: "demo",
            sortOrder: 0,
          },
          {
            projectId: project.id,
            label: "Source Code",
            url: seed.github,
            kind: "repo",
            sortOrder: 1,
          },
        ],
      });
    }

    count++;
  }

  return count;
}

async function seedExperiences() {
  const existing = await prisma.experience.count();
  if (existing > 0) return 0;

  await prisma.experience.createMany({
    data: experiences.map((exp, index) => ({
      jobTitle: exp.jobTitle,
      jobDesc: exp.jobDesc,
      jobDate: exp.jobDate,
      jobCompany: exp.jobCompany ?? null,
      sortOrder: index,
    })),
  });

  return experiences.length;
}

async function seedSkills() {
  const names = [
    "JavaScript",
    "TypeScript",
    "React.js",
    "Next.js",
    "SCSS",
    "Tailwind CSS",
    "Node.js",
    "GraphQL",
    "Apollo",
    "Redux",
    "Framer Motion",
    "Three.js",
    "Webpack",
    "Vite",
    "Docker",
    "Git",
    "Figma",
  ];

  const categories: Record<string, string> = {
    "Node.js": "backend",
    GraphQL: "backend",
    Apollo: "backend",
    Webpack: "tooling",
    Vite: "tooling",
    Docker: "tooling",
    Git: "tooling",
    Figma: "tooling",
  };

  let count = 0;
  for (const [index, name] of names.entries()) {
    await prisma.skill.upsert({
      where: { name },
      update: {},
      create: {
        name,
        category: categories[name] ?? "frontend",
        sortOrder: index,
      },
    });
    count++;
  }

  return count;
}

async function seedOfferCards() {
  const existing = await prisma.offerCard.count();
  if (existing > 0) return 0;

  const cards = [
    {
      title: "Web Development",
      description:
        "Creating modern, responsive, and performant web applications using React, Next.js, and other cutting-edge technologies.",
      icon: "FaCode",
    },
    {
      title: "UI/UX Design",
      description:
        "Designing intuitive and engaging user interfaces with a focus on user experience and modern design principles.",
      icon: "FaPalette",
    },
    {
      title: "Full Stack Solutions",
      description:
        "End-to-end development services from database design to frontend implementation and deployment.",
      icon: "FaServer",
    },
    {
      title: "API Development",
      description:
        "Creating robust RESTful and GraphQL APIs with proper documentation, authentication, and security best practices.",
      icon: "FaDatabase",
    },
    {
      title: "Performance Optimization",
      description:
        "Optimizing application performance through code optimization, caching strategies, and efficient resource management.",
      icon: "FaRocket",
    },
  ];

  await prisma.offerCard.createMany({
    data: cards.map((card, index) => ({ ...card, sortOrder: index })),
  });

  return cards.length;
}

async function seedSocialLinks() {
  const existing = await prisma.socialLink.count();
  if (existing > 0) return 0;

  const links = [
    {
      platform: "github",
      label: "GitHub",
      url: "https://www.github.com/mohamad8616",
    },
    {
      platform: "linkedin",
      label: "LinkedIn",
      url: "https://www.linkedin.com/in/mohamad-abdolahi",
    },
    {
      platform: "instagram",
      label: "Instagram",
      url: "https://instagram.com",
    },
  ];

  await prisma.socialLink.createMany({
    data: links.map((link, index) => ({ ...link, sortOrder: index })),
  });

  return links.length;
}

async function main() {
  console.log("Seeding…");

  const blocks = await seedContentBlocks();
  console.log(`  content blocks: ${blocks}`);

  const projects = await seedProjects();
  console.log(`  projects:       ${projects}`);

  const exps = await seedExperiences();
  console.log(`  experiences:    ${exps}${exps === 0 ? " (already present)" : ""}`);

  const skills = await seedSkills();
  console.log(`  skills:         ${skills}`);

  const offers = await seedOfferCards();
  console.log(`  offer cards:    ${offers}${offers === 0 ? " (already present)" : ""}`);

  const socials = await seedSocialLinks();
  console.log(`  social links:   ${socials}${socials === 0 ? " (already present)" : ""}`);

  console.log(
    "\nDone. The admin account is NOT created here — run:\n" +
      '  npx auth@latest create-admin --email <you@example.com> --name "Mohamad" --role admin',
  );
}

main()
  .catch((error) => {
    console.error("Seed failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
