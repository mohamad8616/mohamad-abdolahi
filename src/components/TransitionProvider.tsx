"use client";
import React from "react";
import { AnimatePresence, easeOut, motion } from "framer-motion";
import Navbar from "./navbar/Navbar";
import { usePathname } from "next/navigation";
import type { ContentMap } from "@/server/queries/content";
import type { SocialLink } from "@/server/definitions";

function TransitionProvider({
  children,
  navContent,
  socials,
}: {
  children: React.ReactNode;
  navContent: ContentMap;
  socials: SocialLink[];
}) {
  const pathName = usePathname();

  // The dashboard has its own shell, so the public navbar and the page
  // transition must not wrap it.
  if (pathName.startsWith("/admin")) {
    return <>{children}</>;
  }

  return (
    <AnimatePresence mode="wait">
      <div
        key={pathName}
        className="mx-auto h-auto min-h-screen w-screen max-w-[1350px] from-[#000] to-[#0D1B2A] text-stone-100 dark:bg-gradient-to-b"
      >
        <motion.div
          animate={{ height: "0vh" }}
          exit={{ height: "100vh" }}
          transition={{ duration: 0.5, ease: easeOut }}
          className="fixed z-40 h-screen w-screen max-w-[1350px] rounded-b-[100px] bg-stone-900 dark:bg-[var(--btn-ternary)]"
        />
        <motion.div
          initial={{ opacity: 1 }}
          animate={{ opacity: 0 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.8, ease: easeOut }}
          // Decorative route label. It covers the viewport for the length of the
          // fade, so it must not swallow clicks or be read out.
          aria-hidden="true"
          className="pointer-events-none fixed top-0 right-0 bottom-0 left-0 z-50 m-auto h-fit w-fit cursor-default text-8xl text-stone-800 dark:text-stone-200"
        >
          {pathName.slice(1)}
        </motion.div>
        <div className="h-24">
          <Navbar content={navContent} socials={socials} />
        </div>
        <div className="h-auto min-h-[calc(100vh-6rem)]">{children}</div>
      </div>
    </AnimatePresence>
  );
}

export default TransitionProvider;
