"use client";
import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

// Base, active and inactive sets must not declare conflicting utilities —
// the winner between two conflicting classes depends on stylesheet order,
// not on the order they appear in the class attribute.
const baseStyle = "rounded p-1 transition-all duration-300";

const inactiveStyle =
  "text-stone-700 hover:bg-[#E0E1DD] hover:text-[#0D1B2A] dark:text-stone-200 dark:hover:text-stone-700";

// `dark:text-stone-700` on `dark:bg-purple-600` was about 1.9:1, well under the
// 4.5:1 minimum for body text. White on purple-600 is about 5.9:1.
const activeStyle =
  "bg-slate-800 text-slate-100 hover:scale-105 hover:bg-slate-900 hover:text-stone-300 dark:bg-purple-600 dark:text-white dark:hover:text-white";

// The mobile overlay is black in both themes, so its links cannot reuse the
// theme-dependent colours: `text-stone-700` on black was invisible in light mode.
const overlayInactiveStyle = "text-stone-100 hover:bg-white/10 hover:text-white";
const overlayActiveStyle = "bg-white text-slate-900 hover:bg-stone-200";

function NavLinks({
  link,
  onDark = false,
}: {
  link: {
    title: string;
    href: string;
  };
  /** Set inside the black mobile overlay. */
  onDark?: boolean;
}) {
  const pathname = usePathname();
  const isActive = pathname === link.href;

  const stateStyle = onDark
    ? isActive
      ? overlayActiveStyle
      : overlayInactiveStyle
    : isActive
      ? activeStyle
      : inactiveStyle;

  return (
    <Link
      href={link.href}
      aria-current={isActive ? "page" : undefined}
      className={`${baseStyle} ${stateStyle}`}
    >
      {link.title}
    </Link>
  );
}

export default NavLinks;
