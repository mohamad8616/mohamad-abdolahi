"use client";
import React from "react";
import { motion } from "framer-motion";
import type { Skill } from "@/server/definitions";

// `cursor-pointer` used to be here, but these chips are not clickable — the
// pointer made them look interactive.
const skillItemStyles =
  "rounded dark:bg-[var(--btn-ternary)] p-2 text-sm dark:text-[var(--primary)] hover:bg-white hover:text-black bg-stone-800 text-stone-200 duration-200 transition-colors";

interface AboutSkillsProps {
  /** Owned by the parent, which already observes the same element. */
  isSkillRefInView: boolean;
  skills: Skill[];
}

function AboutSkills({ isSkillRefInView, skills }: AboutSkillsProps) {
  return (
    <motion.div
      initial={{ x: "-300px" }}
      animate={isSkillRefInView ? { x: 0 } : {}}
      className="flex flex-wrap gap-4"
    >
      {skills.map((skill, index) => (
        <div key={skill.id ?? skill.name ?? index} className={skillItemStyles}>
          {skill.name}
        </div>
      ))}
    </motion.div>
  );
}

export default AboutSkills;
