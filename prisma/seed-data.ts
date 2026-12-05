import type { Experience, ProjectSeed } from "../src/server/definitions";

// Fallback content used when the database is unreachable, and the seed source
// for the `Project` / `Experience` tables. Keep this in sync with the DB.

export const items: ProjectSeed[] = [
  {
    title: "Ecommece",
    desc: "A full-stack web application with exellent features, which you see in all websites. You can check product, add to cart and purchase. It has authentication and database and state management like zustand",
    link: "https://ecommerce-mohamad.vercel.app",
    img: "/ecommerce-mohamad.png",
    createdAt: new Date(2026, 1, 2).getTime(),
    github: "https://github.com/mohamad8616/ecommerce-mohamad",
    technologies:
      "Next.js, Better auth, Zustand, Tailwind, Shadcn, React-form-hook",
  },
  {
    title: "Next Casablanca Hotel",
    desc: "A full-stack CRUD application built with Next.js, showcasing a modern hotel management system. Features include real-time booking, room management, and an intuitive admin dashboard for effortless content updates. Leverages server-side rendering and API routes for optimal performance and seamless data handling.",
    link: "https://casablanca-hotel.vercel.app",
    img: "/casablanca-hotel.webp",
    createdAt: new Date(2024, 11, 1).getTime(),
    github: "https://github.com/mohamad8616/casablanca-hotel",
    technologies:
      "Next.js, Tailwind CSS, TypeScript, React, Supabase, Framer Motion",
  },
  {
    title: "Restaurant Website",
    desc: "A restaurant website built with HTML, CSS, and JavaScript. It features a modern and responsive design, a menu section with a gallery of dishes, and a contact form for customers to get in touch with the restaurant.",
    link: "https://html-css-restaurant-flax.vercel.app/",
    img: "/html-css1.jpg",
    createdAt: new Date(2022, 1, 1).getTime(),
    github: "https://github.com/mohamad8616/html-css-restaurant",
    technologies: "HTML, CSS, JavaScript",
  },
  {
    title: "Portfolio",
    desc: "A portfolio website built with Next.js, Tailwind CSS, and Framer Motion. It features a modern and responsive design, a portfolio section with a gallery of projects, and a contact form for customers to get in touch with the developer.",
    link: "https://coffeedev.ir",
    img: "/coffeedev-v2.jpg",
    createdAt: new Date(2025, 4, 14).getTime(),
    github: "https://github.com/mohamad8616/portfolio",
    technologies: "JavaScript, React, Next.js, Tailwind CSS, Framer Motion",
  },
  {
    title: "Issue-tracker",
    desc: "A full-stack issue tracking application built with Next.js, Tailwind CSS, and Prisma. It allows users to create, update, and manage issues in a collaborative environment.",
    link: "https://issue-tracker-gfsk.vercel.app/",
    img: "/track-issue.png",
    createdAt: new Date(2025, 9, 28).getTime(),
    github: "https://github.com/mohamad8616/Issue-tracker",
    technologies:
      "JavaScript, React, Next.js, Tailwind CSS, Framer Motion, Prisma, Radix UI, React Hook Form",
  },
];

export const experiences: Experience[] = [
  {
    jobTitle: "Junior Frontend Developer - remote",
    jobDesc: [
      "Developed and maintained a fully responsive admin dashboard using React and TanStack Query",
      "Styled user interfaces using Tailwind CSS for performance and clarity",
      "Collaborated with remote teams to implement new features and optimize performance",
    ],
    jobDate: "2023 - 2024",
    jobCompany: "Tec-Rayaneh, Urmia",
  },
  {
    jobTitle: "Junior React Developer",
    jobDesc: [
      "Designed and developed modular, reusable UI components for internal business tools",
      "Implemented animations and transitions using Framer Motion for an enhanced UX",
    ],
    jobDate: "2022 - 2023",
    jobCompany: "Mahrad Ahan, Urmia",
  },
];
