"use client";
import React from "react";
import { useEffect, useState } from "react";
import { FaMoon, FaSun } from "react-icons/fa6";

/**
 * Theme switch.
 *
 * The `dark` class is owned by the inline script in the root layout and is the
 * single source of truth: this component reads it instead of keeping its own
 * copy, so the icon can never disagree with the page. The icons are swapped by
 * the `dark:` variant rather than by state, which also removes the flash of the
 * wrong icon before the effect ran.
 *
 * Choosing a theme is the only thing written to localStorage. The OS
 * preference is deliberately not written back — doing that pinned the first
 * resolved value and made a later system change ignored forever.
 */
export default function ThemeToggle() {
  const [dark, setDark] = useState(false);

  useEffect(() => {
    setDark(document.documentElement.classList.contains("dark"));
  }, []);

  function toggleTheme() {
    const next = !document.documentElement.classList.contains("dark");
    document.documentElement.classList.toggle("dark", next);
    localStorage.setItem("theme", next ? "dark" : "light");
    setDark(next);
  }

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label="Dark mode"
      aria-pressed={dark}
      className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-gray-800 px-3 py-1 text-gray-200 transition-colors hover:bg-gray-700 dark:bg-gray-700 dark:text-yellow-400 dark:hover:bg-gray-700"
    >
      <FaSun className="hidden h-5 w-5 dark:block" aria-hidden="true" />
      <FaMoon className="h-5 w-5 dark:hidden" aria-hidden="true" />
    </button>
  );
}
