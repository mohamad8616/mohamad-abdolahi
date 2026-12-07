"use client";
import React, { useEffect } from "react";
import { FaTimes } from "react-icons/fa";
import { FiMenu } from "react-icons/fi";
import { motion } from "framer-motion";
import NavLinks from "./NavLinks";

const listVariants = {
  closed: {
    x: "100vw",
  },
  opened: {
    x: 0,
    transition: {
      when: "beforeChildren",
      staggerChildren: 0.2,
    },
  },
};

const listItemsVariant = {
  closed: {
    x: -10,
    opacity: 0,
  },
  opened: {
    x: 0,
    opacity: 1,
  },
};

interface Props {
  links: {
    title: string;
    href: string;
  }[];
  open: boolean;
  setOpen: React.Dispatch<React.SetStateAction<boolean>>;
}

export default function ResponsiveMenu({ open, setOpen, links }: Props) {
  // The overlay covers the viewport, so the page behind it must not scroll and
  // Escape has to close it — the same contract as any other dialog surface.
  useEffect(() => {
    if (!open) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };

    document.addEventListener("keydown", onKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [open, setOpen]);

  return (
    <div className="z-50 md:hidden">
      <button
        type="button"
        className="relative z-50 flex h-10 w-10 flex-col items-center justify-center"
        onClick={() => setOpen((previous) => !previous)}
        aria-label={open ? "Close menu" : "Open menu"}
        aria-expanded={open}
        aria-controls="mobile-menu"
      >
        {open ? (
          <FaTimes className="text-3xl text-slate-800 dark:text-slate-200" />
        ) : (
          <FiMenu className="text-5xl font-semibold text-slate-800 dark:text-slate-200" />
        )}
      </button>
      {/* MENU ITEMS */}
      {open && (
        <motion.div
          id="mobile-menu"
          variants={listVariants}
          initial="closed"
          animate="opened"
          className="absolute top-0 left-0 z-30 flex h-screen w-screen flex-col items-center justify-center gap-8 bg-black text-4xl"
        >
          {links.map((link) => (
            <motion.div variants={listItemsVariant} key={link.href}>
              <NavLinks link={link} onDark />
            </motion.div>
          ))}
        </motion.div>
      )}
    </div>
  );
}
