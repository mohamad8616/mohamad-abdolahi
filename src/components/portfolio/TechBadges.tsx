"use client";
import React from "react";
import {
  SiDocker,
  SiExpress,
  SiFramer,
  SiJavascript,
  SiMongodb,
  SiNextdotjs,
  SiNodedotjs,
  SiPostgresql,
  SiPrisma,
  SiReact,
  SiSupabase,
  SiTailwindcss,
  SiTypescript,
} from "react-icons/si";

// Keys are lowercased so lookup is case- and whitespace-insensitive.
// Before this, " Next.js" or "Framer motions" silently lost its icon.
const techIcons: Record<string, React.ReactNode> = {
  javascript: <SiJavascript className="text-yellow-400" />,
  typescript: <SiTypescript className="text-blue-500" />,
  react: <SiReact className="text-cyan-400" />,
  "react.js": <SiReact className="text-cyan-400" />,
  "next.js": <SiNextdotjs className="text-white" />,
  "tailwind css": <SiTailwindcss className="text-cyan-500" />,
  "node.js": <SiNodedotjs className="text-green-500" />,
  mongodb: <SiMongodb className="text-green-600" />,
  express: <SiExpress className="text-gray-400" />,
  postgresql: <SiPostgresql className="text-blue-400" />,
  prisma: <SiPrisma className="text-white" />,
  supabase: <SiSupabase className="text-emerald-400" />,
  docker: <SiDocker className="text-blue-600" />,
  "framer motion": <SiFramer className="text-pink-400" />,
};

/**
 * Normalise a technologies value into clean labels.
 *
 * The column is now `String[]`, but seed data and older callers may still
 * hand over a comma-separated string, so both are accepted.
 */
export function parseTechnologies(technologies: string[] | string): string[] {
  const list = Array.isArray(technologies)
    ? technologies
    : technologies.split(",");

  return list.map((tech) => tech.trim()).filter(Boolean);
}

export default function TechBadges({
  technologies,
  variant = "overlay",
}: {
  technologies: string[] | string;
  /** overlay = on top of a project image; light = on a white card. */
  variant?: "overlay" | "light";
}) {
  const badgeStyle =
    variant === "light"
      ? "rounded-full bg-blue-100 px-3 py-1 text-xs text-blue-800"
      : "flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-sm backdrop-blur-sm transition-all duration-300 hover:bg-white/20";

  return (
    <div className="flex flex-wrap gap-2">
      {parseTechnologies(technologies).map((tech, index) => (
        // Technologies can repeat ("React" listed twice), so the label alone is
        // not a unique key.
        <span key={`${index}-${tech}`} className={badgeStyle}>
          {variant === "overlay" && techIcons[tech.toLowerCase()]}
          <span>{tech}</span>
        </span>
      ))}
    </div>
  );
}
