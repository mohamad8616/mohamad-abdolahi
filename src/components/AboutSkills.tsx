"use client";
import React from "react";
import { motion, useInView } from "framer-motion";
import type { Skill } from "@/server/definitions";

const skillItemStyles =
  "cursor-pointer rounded dark:bg-[var(--btn-ternary)] p-2 text-sm dark:text-[var(--primary)] hover:bg-white hover:text-black bg-stone-800 text-stone-200 duration-200 transition-colors";

interface AboutSkillsProps {
  skillRef?: React.RefObject<Element> | null;
  skills: Skill[];
}

function AboutSkills({ skillRef, skills }: AboutSkillsProps) {
  const isSkillRefInView = useInView(skillRef, {
    margin: "-100px",
    once: true,
  });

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
