import React from "react";
import { Inter } from "next/font/google";
import "./globals.css";

import TransitionProvider from "@/components/TransitionProvider";
import Script from "next/script";
import { getPageContent } from "@/server/queries/content";
import { getSocialLinks } from "@/server/queries/collections";

const inter = Inter({ subsets: ["latin"] });

/**
 * Site-wide metadata comes from the editable `global/meta` content blocks, so
 * the title and description can be changed from the dashboard.
 */
export async function generateMetadata() {
  const content = await getPageContent("global");

  return {
    title: content["meta.siteTitle"] ?? "Mohamad Abdolahi Portfolio App",
    description:
      content["meta.siteDescription"] ?? "Front end developer portfolio app",
  };
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [navContent, socials] = await Promise.all([
    getPageContent("global"),
    getSocialLinks(),
  ]);

  return (
    <html className="" lang="en" suppressHydrationWarning>
      <head>
        <Script id="theme-script" strategy="beforeInteractive">
          {`
            if (
              localStorage.theme === 'dark' ||
              (!('theme' in localStorage) &&
                window.matchMedia('(prefers-color-scheme: dark)').matches)
            ) {
              document.documentElement.classList.add('dark')
            } else {
              document.documentElement.classList.remove('dark')
            }
          `}
        </Script>
      </head>
      <body
        suppressHydrationWarning
        className={`${inter.className} overflow-x-hidden bg-stone-50 text-gray-900 transition-colors duration-200 dark:bg-black`}
      >
        <TransitionProvider navContent={navContent} socials={socials}>
          {children}
        </TransitionProvider>
      </body>
    </html>
  );
}
