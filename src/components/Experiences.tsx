"use client";
import React from "react";
import { motion } from "framer-motion";
import type { Experience } from "@/server/definitions";

interface ExperiencesProps {
  experienceRef?: React.RefObject<HTMLDivElement | null> | null;
  isExperienceRefInView?: boolean;
  heading: string;
  experiences: Experience[];
}

const titleStyle =
  "rounded-s-lg rounded-b-lg bg-sky-950 p-3 text-lg font-semibold text-stone-200 dark:bg-[var(--btn-ternary)] dark:text-[var(--primary)]";
const descStyle = "p-3 text-sm text-stone-700 italic dark:text-stone-300";
const dateStyle = "p-3 text-sm font-semibold text-red-400";
const companyStyle =
  "w-fit rounded bg-sky-700 p-1 text-sm font-semibold text-[var(--primary)] dark:bg-[var(--btn-ternary)]";

function ExperienceCard({ job }: { job: Experience }) {
  return (
    <>
      <div className={titleStyle}>{job.jobTitle}</div>
      <div className={descStyle}>
        {job.jobDesc.map((line, index) => (
          // Bullets are free text and can repeat ("Built and shipped the X"
          // twice), so the index is part of the key.
          <p key={`${index}-${line}`}>{line}</p>
        ))}
      </div>
      <div className={dateStyle}>{job.jobDate}</div>
      {job.jobCompany && <div className={companyStyle}>{job.jobCompany}</div>}
    </>
  );
}

export default function Experiences({
  experienceRef,
  isExperienceRefInView,
  heading,
  experiences,
}: ExperiencesProps) {
  return (
    <div
      className="flex flex-col justify-center gap-12 pb-48"
      ref={experienceRef}
    >
      {/* h2: the biography heading owns the h1 on this page. */}
      <motion.h2
        initial={{ x: "-300px" }}
        animate={isExperienceRefInView ? { x: "0" } : {}}
        transition={{ delay: 0.2 }}
        className="text-2xl font-bold"
      >
        {heading}
      </motion.h2>

      <motion.div
        initial={{ x: "-300px" }}
        animate={isExperienceRefInView ? { x: "0" } : {}}
      >
        {experiences.map((job, index) => {
          const isLeft = index % 2 === 0;
          return (
            <div
              key={job.id ?? job.jobTitle ?? index}
              className="flex min-h-48 justify-between"
            >
              {/* LEFT */}
              <div className="w-1/3">
                {isLeft && <ExperienceCard job={job} />}
              </div>
              {/* CENTER */}
              <div className="flex w-1/6 justify-center">
                <div className="relative h-full w-1 rounded bg-gray-600">
                  <div className="absolute -left-2 h-5 w-5 rounded-full bg-white ring-4 ring-red-400" />
                </div>
              </div>
              {/* RIGHT */}
              <div className="w-1/3">
                {!isLeft && <ExperienceCard job={job} />}
              </div>
            </div>
          );
        })}
      </motion.div>
    </div>
  );
}
