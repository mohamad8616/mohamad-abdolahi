"use client";
import React from "react";

type Variant = "solid" | "gradient" | "gradientDark";

const styles: Record<Variant, { outer: string; inner?: string }> = {
  solid: {
    outer:
      "group relative inline-flex items-center gap-2 overflow-hidden rounded-lg bg-[var(--btn-primary)] px-4 py-1.5 text-[var(--btn-ternary)] transition-all duration-300 hover:bg-[var(--btn-ternary)] hover:text-[var(--primary)] lg:px-6 lg:py-3",
  },
  gradient: {
    outer:
      "group relative inline-flex items-center gap-2 overflow-hidden rounded-lg bg-gradient-to-r from-blue-500 to-purple-500 p-[2px] transition-all duration-300 hover:shadow-lg hover:shadow-blue-500/25",
    inner:
      "relative z-10 flex items-center gap-2 rounded-lg bg-black px-4 py-2 font-semibold text-white transition-all duration-300 group-hover:bg-transparent",
  },
  gradientDark: {
    outer:
      "group relative inline-flex items-center gap-2 overflow-hidden rounded-lg bg-gradient-to-r from-gray-700 to-gray-900 p-[2px] transition-all duration-300 hover:shadow-lg hover:shadow-gray-500/25",
    inner:
      "relative z-10 flex items-center gap-2 rounded-lg bg-black px-4 py-2 font-semibold text-white transition-all duration-300 group-hover:bg-transparent",
  },
};

/**
 * Outbound project link. Replaces five copies of the same long class string
 * (Live Demo / Source Code, desktop and mobile).
 */
export default function ProjectLink({
  href,
  label,
  icon,
  variant = "solid",
}: {
  href: string;
  label: string;
  icon: React.ReactNode;
  variant?: Variant;
}) {
  const style = styles[variant];

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={style.outer}
    >
      {style.inner ? (
        <span className={style.inner}>
          {label}
          {icon}
        </span>
      ) : (
        <>
          <span className="relative z-10 font-semibold">{label}</span>
          <span className="relative z-10 transition-transform duration-300 group-hover:translate-x-1">
            {icon}
          </span>
          <div className="absolute inset-0 -translate-x-full bg-white/20 transition-transform duration-300 group-hover:translate-x-0" />
        </>
      )}
    </a>
  );
}
