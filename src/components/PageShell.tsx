"use client";
import React from "react";
import { motion } from "framer-motion";

/**
 * Shared page entrance: the slide-down-from-above animation that every route
 * used to declare inline. Keeping it here means one place to tune the timing.
 */
export default function PageShell({
  children,
  className = "h-full",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      initial={{ y: "-200vh" }}
      animate={{ y: "0%" }}
      transition={{ duration: 1 }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
