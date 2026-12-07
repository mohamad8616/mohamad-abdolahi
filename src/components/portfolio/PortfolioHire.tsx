import React, { useId } from "react";
import { motion, useReducedMotion } from "framer-motion";
import Link from "next/link";

export default function PortfolioHire({
  heading,
  circleText,
  buttonLabel,
}: {
  heading: string;
  circleText: string;
  buttonLabel: string;
}) {
  // Unique per instance: a hardcoded id would collide if the CTA ever rendered
  // twice on a page, and both textPaths would follow the same path.
  const pathId = `circle-path-${useId().replace(/:/g, "")}`;
  const reduceMotion = useReducedMotion();

  return (
    <div className="flex h-screen w-full flex-col items-center justify-center gap-16 text-center">
      {/* h2: the page heading (hero / "My Works") owns the h1. */}
      <h2 className="text-4xl">{heading}</h2>
      <div className="relative">
        <motion.svg
          animate={reduceMotion ? undefined : { rotate: 360 }}
          transition={{ duration: 8, ease: "linear", repeat: Infinity }}
          viewBox="0 0 300 300"
          className="h-64 w-64 md:h-[500px] md:w-[500px]"
          aria-hidden="true"
          focusable="false"
        >
          <defs>
            <path
              id={pathId}
              d="M 150, 150 m -60, 0 a 60,60 0 0,1 120,0 a 60,60 0 0,1 -120,0 "
            />
          </defs>
          {/* `fill` on <text> wins over any `text-*` utility (those set
              `color`), which is why the old dark-mode class here did nothing
              and the label stayed #625959 on a black background. currentColor
              makes the class authoritative. */}
          <text
            fill="currentColor"
            className="text-xl text-stone-700 dark:text-stone-300"
          >
            <textPath href={`#${pathId}`}>{circleText}</textPath>
          </text>
        </motion.svg>
        <Link
          href="/contact"
          className="absolute top-0 right-0 bottom-0 left-0 m-auto flex h-16 w-16 items-center justify-center rounded-full bg-black text-white focus-visible:ring-2 focus-visible:ring-yellow-600 focus-visible:ring-offset-2 md:h-28 md:w-28"
        >
          {buttonLabel}
        </Link>
      </div>
    </div>
  );
}
