"use client";
import React from "react";
import AboutSkills from "@/components/AboutSkills";
import Experiences from "@/components/Experiences";
import Brain from "@/components/UI/brain";
import PageShell from "@/components/PageShell";
import ScrollCue from "@/components/ScrollCue";
import { motion, useInView, useScroll } from "framer-motion";
import { useRef } from "react";
import type { ContentMap } from "@/server/queries/content";
import type { Experience, Skill } from "@/server/definitions";

/**
 * Client half of the about page: scroll-linked animation only.
 * All copy and lists arrive as props from the Server Component, so this file
 * holds no content of its own.
 */
export default function AboutClient({
  content,
  experiences,
  skills,
}: {
  content: ContentMap;
  experiences: Experience[];
  skills: Skill[];
}) {
  const containerRef = useRef<HTMLDivElement>(null);

  const { scrollYProgress } = useScroll({ container: containerRef });

  const skillRef = useRef<HTMLDivElement>(null);

  const isSkillRefInView = useInView(skillRef, {
    margin: "-100px",
    once: true,
  });

  const experienceRef = useRef<HTMLDivElement>(null);
  const isExperienceRefInView = useInView(experienceRef, {
    margin: "-100px",
    once: true,
  });

  const c = (key: string) => content[`bio.${key}`] ?? "";

  return (
    <PageShell className="h-full">
      {/* CONTAINER */}
      <div className="relative h-screen w-full">
        {/* Changed container */}
        <div
          className="no-scrollbar h-full w-full gap-10 overflow-y-scroll lg:flex"
          ref={containerRef}
          // A scroll container is not reachable with the keyboard unless it is
          // focusable, and this page scrolls inside the container rather than
          // the window — without tabIndex the content below the fold was
          // unreachable for keyboard-only visitors.
          tabIndex={0}
          role="region"
          aria-label="Biography, experience and skills"
        >
          {/* TEXT CONTAINER */}
          <div className="flex flex-col gap-24 p-4 sm:p-8 md:gap-32 md:p-12 lg:w-2/3 lg:gap-32 lg:px-4 lg:py-20 lg:pr-0 xl:w-1/2 xl:gap-48 xl:p-24">
            {/* BIOGRAPHY CONTAINER */}
            <div className="flex flex-col justify-center gap-12">
              {/* BIOGRAPHY TITLE */}
              <h1 className="text-2xl font-bold text-stone-800 dark:text-stone-300">
                {c("heading")}
              </h1>
              {/* BIOGRAPHY DESC */}
              <p className="text-lg/8 tracking-wide text-stone-700 dark:text-stone-300">
                {c("body")}
              </p>
              {/* BIOGRAPHY QUOTE */}
              <span className="italic">
                <span className="text-stone-700 italic dark:text-stone-300">
                  {c("quote")}
                </span>{" "}
              </span>

              {/* BIOGRAPHY SIGN SVG*/}
              <div className="self-end">
                <svg
                  width="100"
                  height="100"
                  viewBox="0 0 1025 459"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  // currentColor so the signature is visible in dark mode; a
                  // hardcoded black stroke disappeared on the dark background.
                  className="text-stone-800 dark:text-stone-300"
                  aria-hidden="true"
                  focusable="false"
                >
                  <rect width="1025" height="459" fill="none" />
                  <path
                    d="M524 192C495.931 186.018 468.782 174.466 443.778 160.556C401.705 137.15 359.311 101.546 341.444 55.2778C329.608 24.6254 354.2 8.78164 380.556 3.22222C385.922 2.09032 392.901 0.899371 398.222 2.88889C413.282 8.51977 410.927 27.6563 406.556 39.4444C394.286 72.5277 353.651 95.3668 353.444 132.889C353.237 170.661 414.954 134.071 428.111 126.667C460.552 108.411 493.487 92.7402 528.667 80.4444C550.876 72.682 573.903 66.2722 595.333 56.4444C598.996 54.7647 606.519 52.5843 609 49C611.56 45.3022 601.072 53.2772 597.333 55.7778C542.557 92.4186 488.871 131.005 435.556 169.722C324.923 250.064 221.068 338.621 114 423.5C99.5573 434.95 84.3788 445.497 70 457"
                    stroke="currentColor"
                    strokeWidth="3"
                    strokeLinecap="round"
                  />
                  <path
                    d="M535.206 433.606C457.773 431.923 380.851 420.173 305.016 404.967C225.257 388.975 145.808 367.221 73.142 329.882C49.2189 317.589 25.931 303.6 8.52522 282.713C6.86933 280.726 2.38843 271.202 2.38843 276.697C2.38843 294.243 3.81629 314.11 16.3466 327.476C36.0503 348.493 59.4591 353.467 87.8221 353.467C197.1 353.467 304.424 348.085 412.952 333.251C580.399 310.364 746.099 288.489 915.326 288.489C951.064 288.489 986.801 288.489 1022.54 288.489"
                    stroke="currentColor"
                    strokeWidth="3"
                    strokeLinecap="round"
                  />
                </svg>
              </div>

              {/* BIOGRAPHY SCROLL SVG */}
              <ScrollCue />
            </div>

            {/* EXPERIENCE CONTAINER */}
            <Experiences
              experienceRef={experienceRef}
              isExperienceRefInView={isExperienceRefInView}
              heading={content["experience.heading"] ?? ""}
              experiences={experiences}
            />

            {/* SKILLS CONTAINER */}
            <div className="flex flex-col justify-center gap-12" ref={skillRef}>
              {/* SKILL TITLE — h2: the page's h1 is the biography heading. */}
              <motion.h2
                initial={{ x: "-300px" }}
                animate={isSkillRefInView ? { x: 0 } : {}}
                transition={{ delay: 0.2 }}
                className="text-2xl font-bold"
              >
                {content["skills.heading"] ?? ""}
              </motion.h2>
              {/* SKILL LIST */}
              <AboutSkills
                isSkillRefInView={isSkillRefInView}
                skills={skills}
              />
              {/* SKILL SCROLL SVG */}
              <ScrollCue />
            </div>
          </div>

          {/* SVG CONTAINER */}
          <div className="sticky top-0 z-30 hidden w-1/3 lg:block xl:w-1/2">
            <Brain scrollYProgress={scrollYProgress} />
          </div>
        </div>
      </div>
    </PageShell>
  );
}
