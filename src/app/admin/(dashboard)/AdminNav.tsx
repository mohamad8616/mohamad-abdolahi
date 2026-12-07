"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { signOut } from "@/lib/auth-client";

const navItems = [
  { href: "/admin", label: "Overview", exact: true },
  { href: "/admin/content", label: "Page content" },
  { href: "/admin/projects", label: "Projects" },
  { href: "/admin/media", label: "Photos" },
  { href: "/admin/collections", label: "Collections" },
];

export default function AdminNav({ userEmail }: { userEmail: string }) {
  const pathname = usePathname();
  const router = useRouter();
  const [signOutFailed, setSignOutFailed] = useState(false);

  async function handleSignOut() {
    setSignOutFailed(false);
    try {
      await signOut({});
    } catch (error) {
      // Staying put is the right outcome: navigating to the login page while
      // the session is still valid just bounces back through the middleware.
      console.error("[admin] sign out failed:", error);
      setSignOutFailed(true);
      return;
    }
    router.replace("/admin/login");
    router.refresh();
  }

  return (
    <aside className="flex w-full shrink-0 flex-col border-b border-stone-200 bg-white md:w-60 md:border-r md:border-b-0 dark:border-stone-800 dark:bg-stone-900">
      <div className="border-b border-stone-200 px-5 py-4 dark:border-stone-800">
        <p className="text-sm font-bold tracking-wide text-stone-800 uppercase dark:text-stone-100">
          Dashboard
        </p>
        <p className="truncate text-xs text-stone-500 dark:text-stone-400">
          {userEmail}
        </p>
      </div>

      <nav
        aria-label="Dashboard sections"
        className="flex flex-row gap-1 overflow-x-auto p-3 md:flex-col"
      >
        {navItems.map((item) => {
          const active = item.exact
            ? pathname === item.href
            : pathname.startsWith(item.href);

          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`shrink-0 rounded-md px-3 py-2 text-sm transition-colors ${
                active
                  ? "bg-[#415A77] font-semibold text-white"
                  : "text-stone-700 hover:bg-stone-100 dark:text-stone-300 dark:hover:bg-stone-800"
              }`}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>

      {/* Not `hidden md:block`: on a phone that removed the only way to sign
          out of the dashboard. */}
      <div className="mt-auto border-t border-stone-200 p-3 dark:border-stone-800">
        <Link
          href="/"
          className="mb-2 block rounded-md px-3 py-2 text-sm text-stone-600 hover:bg-stone-100 dark:text-stone-400 dark:hover:bg-stone-800"
        >
          ← View site
        </Link>
        <button
          type="button"
          onClick={handleSignOut}
          className="w-full rounded-md px-3 py-2 text-left text-sm text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40"
        >
          Sign out
        </button>
        {signOutFailed && (
          <p role="alert" className="mt-2 px-3 text-xs text-red-600">
            Could not sign out. Try again.
          </p>
        )}
      </div>
    </aside>
  );
}
