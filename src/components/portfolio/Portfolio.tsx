"use client";
import React, { useRef } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import PortfolioHire from "./PortfolioHire";
import PortfolioItem from "./PortfolioItem";
import type { Project } from "@/server/definitions";
import type { ContentMap } from "@/server/queries/content";

/**
 * Horizontal scroll gallery. Projects and the hire copy are passed in from a
 * Server Component, so this never fetches on mount.
 */
const Portfolio = ({
  projects,
  hireContent,
}: {
  projects: Project[];
  hireContent: ContentMap;
}) => {
  const ref = useRef(null);

  const { scrollYProgress } = useScroll({ target: ref });
  const x = useTransform(scrollYProgress, [0, 1], ["0%", "-80%"]);

  return (
    <>
      <div
        className="relative mt-20 h-[200vh] bg-gradient-to-br from-slate-100 via-blue-50 to-slate-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-950"
        ref={ref}
      >
        <div className="sticky top-0 flex h-screen w-full items-center gap-2 overflow-hidden">
          <motion.div
            style={{ x }}
            className="flex h-full items-center"
            id="portfolio"
          >
            {projects.map((item) => (
              <PortfolioItem key={item.id} item={item} />
            ))}
          </motion.div>
        </div>
      </div>
      <PortfolioHire
        heading={hireContent["hire.heading"] ?? ""}
        circleText={hireContent["hire.circleText"] ?? ""}
        buttonLabel={hireContent["hire.buttonLabel"] ?? ""}
      />
    </>
  );
};

export default Portfolio;
