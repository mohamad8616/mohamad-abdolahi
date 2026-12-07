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
 *
 * Geometry: the strip is `count` windows wide (an explicit `count * 100%` of
 * the window) and every slide is an equal share of it, so each slide is exactly
 * one window. A `translateX` percentage resolves against the strip's own width,
 * so the offset that brings the last slide's right edge to the window's right
 * edge is (count - 1) windows out of `count`, i.e. (count - 1) / count.
 *
 * The previous fixed -80% happened to be right for exactly five projects: with
 * fewer, the last slide drifted off leaving dead space; with more, the tail
 * could never be reached.
 */
const Portfolio = ({
  projects,
  hireContent,
}: {
  projects: Project[];
  hireContent: ContentMap;
}) => {
  const ref = useRef(null);
  const count = projects.length;
  const shift = count > 1 ? -((count - 1) / count) * 100 : 0;

  // The target is only handed over when the gallery actually renders: a ref
  // that stays unhydrated makes framer-motion throw in development.
  const { scrollYProgress } = useScroll({
    target: count > 0 ? ref : undefined,
  });
  const x = useTransform(scrollYProgress, [0, 1], ["0%", `${shift}%`]);

  return (
    <>
      {/* Nothing to scroll when the admin has unpublished everything: an empty
          200vh track would just be dead space above the hire CTA. */}
      {count > 0 && (
        <div
          className="relative mt-20 h-[200vh] bg-gradient-to-br from-slate-100 via-blue-50 to-slate-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-950"
          ref={ref}
        >
          <div className="sticky top-0 flex h-screen w-full items-center overflow-hidden">
            <motion.div
              style={{ x, width: `${count * 100}%` }}
              className="flex h-full shrink-0 items-center"
              id="portfolio"
            >
              {projects.map((item) => (
                <PortfolioItem key={item.id} item={item} />
              ))}
            </motion.div>
          </div>
        </div>
      )}
      <PortfolioHire
        heading={hireContent["hire.heading"] ?? ""}
        circleText={hireContent["hire.circleText"] ?? ""}
        buttonLabel={hireContent["hire.buttonLabel"] ?? ""}
      />
    </>
  );
};

export default Portfolio;
