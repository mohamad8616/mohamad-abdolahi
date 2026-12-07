"use client";
import React, { useEffect, useRef, useState } from "react";
import { format } from "date-fns";
import { motion } from "framer-motion";
import Image from "next/image";
import { FaExternalLinkAlt, FaGithub } from "react-icons/fa";
import { TbListDetails } from "react-icons/tb";
import type { Project } from "@/server/definitions";
import TechBadges from "./TechBadges";
import ProjectLink from "./ProjectLink";

function formatDate(createdAt: number, pattern: string) {
  const date = new Date(createdAt);
  return isNaN(date.getTime()) ? "Date not available" : format(date, pattern);
}

const FOCUSABLE = 'a[href], button:not([disabled])';

export default function PortfolioItem({ item }: { item: Project }) {
  const { title, img, desc, createdAt, technologies, links } = item;
  const [isModalOpen, setIsModalOpen] = useState(false);

  const dialogRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  const demoLink = links.find((l) => l.kind === "demo");
  const repoLink = links.find((l) => l.kind === "repo");

  // The site hides its own live-demo button. Kept as a URL check because there
  // is still no "hide demo" flag on the record.
  const showLiveDemo = !!demoLink && !demoLink.url.includes("coffeedev.ir");

  /**
   * The details overlay behaves like a dialog: Escape closes it, focus moves
   * into it and returns to the trigger afterwards, Tab cycles inside it, and
   * the page behind it cannot scroll while it is open.
   */
  useEffect(() => {
    if (!isModalOpen) return;

    const previouslyFocused = document.activeElement as HTMLElement | null;
    closeButtonRef.current?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsModalOpen(false);
        return;
      }
      if (event.key !== "Tab") return;

      const focusable =
        dialogRef.current?.querySelectorAll<HTMLElement>(FOCUSABLE);
      if (!focusable || focusable.length === 0) return;

      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", onKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
      previouslyFocused?.focus();
    };
  }, [isModalOpen]);

  return (
    // One slide = an equal share of the gallery strip, which is sized to
    // `count` windows in Portfolio, so every slide is exactly one window wide.
    // `min-w-0` stops long content from stretching its own slide and throwing
    // the slide count off the scroll offset.
    <div className="flex h-screen flex-1 min-w-0 items-center justify-center">
      <div className="flex h-4/5 w-11/12 items-center justify-center gap-2 bg-gradient-to-r from-sky-200 to-purple-200 px-4 text-white dark:bg-none">
        <div className="relative mt-16 flex h-full w-full flex-col items-center justify-between gap-y-5 overflow-hidden rounded-lg py-20 sm:w-3/4 md:w-10/12">
          <h2 className="bg-gradient-to-r from-blue-400 to-purple-500 bg-clip-text text-2xl font-bold text-transparent md:text-4xl lg:text-5xl">
            {title}
          </h2>

          <motion.div
            initial={{ opacity: 0, y: 70 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: "easeOut" }}
            className="flex h-full flex-col place-content-start items-center justify-around gap-8 p-6 md:flex-row"
          >
            {/* Image container */}
            <div className="group relative w-full md:w-1/2">
              <div className="overflow-hidden rounded-xl shadow-2xl transition-all duration-500 group-hover:scale-[1.02] group-hover:shadow-[0_0_40px_-10px_var(--btn-primary)]">
                {/* The trigger wraps the image *and* its hover overlays: the
                    overlays sat on top of the image and swallowed the click, so
                    the old onClick on <Image> never fired — and a click handler
                    on an image is not reachable by keyboard in any case. */}
                <button
                  type="button"
                  onClick={() => setIsModalOpen(true)}
                  aria-label={`View details for ${title}`}
                  className="relative block w-full cursor-zoom-in text-left"
                >
                  <Image
                    src={img}
                    alt={title}
                    width={500}
                    height={300}
                    className="aspect-video h-full w-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/30 to-transparent opacity-0 transition-all duration-500 group-hover:opacity-100" />
                  <div className="absolute right-0 bottom-0 left-0 p-6 opacity-0 transition-all duration-500 group-hover:opacity-100">
                    <TechBadges technologies={technologies} />
                  </div>
                </button>
              </div>
            </div>

            {/* Large screen details */}
            <div className="hidden w-full space-y-8 md:block md:w-1/2">
              <div className="space-y-4">
                <div className="flex items-center gap-2 text-sm text-gray-400">
                  <span className="h-1 w-1 rounded-full bg-gray-400" />
                  Created at: {formatDate(createdAt, "MMMM d, yyyy")}
                </div>
                <p className="text-sm leading-relaxed text-stone-700 lg:text-lg dark:text-stone-300">
                  {desc}
                </p>
              </div>
              <div className="flex flex-wrap gap-4">
                {showLiveDemo && demoLink && (
                  <ProjectLink
                    href={demoLink.url}
                    label={demoLink.label || "Live Demo"}
                    icon={<FaExternalLinkAlt />}
                  />
                )}
                {repoLink && (
                  <ProjectLink
                    href={repoLink.url}
                    label={repoLink.label || "Source Code"}
                    icon={<FaGithub />}
                  />
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setIsModalOpen(true)}
              className="group relative inline-flex items-center gap-2 overflow-hidden rounded-lg bg-gradient-to-r from-blue-500 to-purple-500 transition-all duration-300 hover:shadow-lg hover:shadow-blue-500/25 sm:py-0.5 md:hidden"
            >
              <span className="relative z-10 flex items-center gap-2 rounded-lg bg-black px-6 py-3 font-semibold text-white transition-all duration-300 group-hover:bg-transparent">
                View Project Details
                <TbListDetails className="transition-transform duration-300 group-hover:translate-x-1" />
              </span>
            </button>
          </motion.div>

          {/* Details overlay. Mounted only while open: leaving it in the DOM at
              opacity-0 kept every link and button inside it in the tab order
              and in the accessibility tree. */}
          {isModalOpen && (
            <div
              ref={dialogRef}
              role="dialog"
              aria-modal="true"
              aria-labelledby={`project-dialog-title-${item.id}`}
              className="absolute inset-0 z-50 flex h-full w-full items-center justify-center bg-gradient-to-b from-black/95 to-black/80 backdrop-blur-sm"
            >
              <div className="flex h-full w-full flex-col items-center justify-start gap-8 overflow-y-auto p-8">
                <div className="z-10 flex w-full items-center justify-between bg-black/50 p-4 backdrop-blur-md">
                  <h2
                    id={`project-dialog-title-${item.id}`}
                    className="text-xl bg-gradient-to-r from-blue-400 to-purple-500 bg-clip-text font-bold text-transparent md:text-4xl lg:text-5xl"
                  >
                    {title}
                  </h2>
                  <button
                    ref={closeButtonRef}
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="rounded-full bg-white/10 p-2 text-white transition-all duration-300 hover:bg-white/20"
                    aria-label="Close project details"
                  >
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      className="h-6 w-6"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      aria-hidden="true"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M6 18L18 6M6 6l12 12"
                      />
                    </svg>
                  </button>
                </div>

                <div className="flex w-full flex-col gap-6 rounded-2xl bg-white/5 p-6 backdrop-blur-sm">
                  <div className="flex items-center gap-2 text-sm text-gray-400">
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      className="h-4 w-4"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      aria-hidden="true"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
                      />
                    </svg>
                    Created at: {formatDate(createdAt, "MM/dd/yyyy")}
                  </div>

                  <TechBadges technologies={technologies} />

                  <p className="text-base leading-relaxed text-gray-300 lg:text-lg">
                    {desc}
                  </p>

                  <div className="flex flex-wrap gap-4 pt-4 text-base md:text-lg">
                    {showLiveDemo && demoLink && (
                      <ProjectLink
                        href={demoLink.url}
                        label={demoLink.label || "Live Demo"}
                        icon={<FaExternalLinkAlt />}
                        variant="gradient"
                      />
                    )}
                    {repoLink && (
                      <ProjectLink
                        href={repoLink.url}
                        label={repoLink.label || "Source Code"}
                        icon={<FaGithub />}
                        variant="gradientDark"
                      />
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
