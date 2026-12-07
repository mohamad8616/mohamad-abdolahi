"use client";
import React from "react";
import { motion } from "framer-motion";
import {
  FaCode,
  FaPalette,
  FaServer,
  FaDatabase,
  FaRocket,
} from "react-icons/fa";
import type { IconType } from "react-icons";
import type { OfferCard } from "@/server/definitions";

/**
 * Icons are stored as strings in the database, so they must be resolved
 * through this map. A dynamic import keyed by stored input would bloat the
 * bundle, and an unbounded lookup would let a malformed value crash the
 * render — hence the `?? FaCode` fallback below.
 */
const iconMap: Record<string, IconType> = {
  FaCode,
  FaPalette,
  FaServer,
  FaDatabase,
  FaRocket,
};

export const OFFER_ICON_KEYS = Object.keys(iconMap);

const h2Style =
  "mb-3 text-xl font-semibold sm:mb-4 sm:text-2xl text-yellow-600";
const pStyle = "text-sm text-stone-700 dark:text-gray-300 sm:text-base";
const cardStyle =
  // `dark:hover:text-gray-700` made the description near-invisible on hover in
  // dark mode (gray-700 on a near-black card); the hover tint only applies to
  // the light card now.
  "group rounded-lg dark:bg-white/5 bg-lime-100 p-4 transition-all hover:shadow-lg hover:duration-300 hover:text-slate-700 dark:hover:text-gray-200 sm:p-6";
const iconStyle = "mb-4 text-3xl text-yellow-500 dark:text-yellow-400";
const gradientText =
  "bg-gradient-to-r from-blue-400 via-yellow-500 to-lime-200 bg-clip-text text-transparent";

export default function WhatIOffer({
  heading,
  cards,
}: {
  heading: string;
  cards: OfferCard[];
}) {
  return (
    <motion.div
      whileInView={{ opacity: 1, y: 0 }}
      initial={{ opacity: 0, y: 150 }}
      transition={{ duration: 0.8 }}
    >
      <section className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-bl from-slate-950 via-slate-950 to-stone-800 px-4 py-12 sm:px-6 sm:py-16 md:px-8 md:py-20 lg:px-12">
        {/* h2: the hero owns the h1 on the home page. */}
        <h2
          className={`${gradientText} mb-12 text-3xl font-bold sm:mb-16 sm:text-4xl md:mb-20 md:text-5xl lg:mb-24 lg:text-7xl`}
        >
          {heading}
        </h2>

        <div className="grid w-full max-w-6xl grid-cols-1 gap-4 sm:gap-6 md:grid-cols-2 lg:grid-cols-3 lg:gap-8">
          {cards.map((card, index) => {
            const Icon = iconMap[card.icon] ?? FaCode;
            return (
              <div key={card.id ?? card.title ?? index} className={cardStyle}>
                <div className="flex w-full items-center justify-between">
                  <h2 className={h2Style}>{card.title}</h2>
                  <Icon className={iconStyle} />
                </div>
                <p className={pStyle}>{card.description}</p>
              </div>
            );
          })}
        </div>
      </section>
    </motion.div>
  );
}
