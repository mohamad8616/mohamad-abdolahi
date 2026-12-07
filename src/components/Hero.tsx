"use client";
import React from "react";
import Image from "next/image";
import Link from "next/link";
import { TypeAnimation } from "react-type-animation";
import type { ContentMap } from "@/server/queries/content";

const heroBtnStyle = "rounded-lg p-4 dark:ring-1 dark:ring-black";

export default function Hero({ content }: { content: ContentMap }) {
  const c = (key: string) => content[`hero.${key}`] ?? "";

  // An empty content field used to reach next/image as src="" and render a
  // broken image (plus a console error), so the element is skipped instead.
  const darkImage = c("imageDark");
  const lightImage = c("imageLight");
  const cvUrl = c("cvUrl");

  return (
    <div className="flex h-auto min-h-screen flex-col items-center gap-10 px-8 py-20 sm:gap-y-6 sm:px-8 md:mt-32 md:flex-row md:px-12 lg:px-20 xl:px-48">
      <div className="h-10/12 w-10/12 rounded-md rounded-b-xl md:w-1/2">
        {darkImage ? (
          <div className="relative">
            <Image
              alt="Portrait of Mohamad Abdolahi"
              width={200}
              height={400}
              src={darkImage}
              className="hidden w-full object-top grayscale transition-all duration-300 hover:grayscale-0 dark:block"
            />
          </div>
        ) : null}
        {lightImage ? (
          <Image
            alt="Portrait of Mohamad Abdolahi"
            width={200}
            height={400}
            src={lightImage}
            // h-auto keeps the file's own ratio; width/height only reserve
            // space before the image has loaded.
            className="h-auto w-full object-top dark:hidden"
          />
        ) : null}
      </div>
      {/* TEXT CONTAINER */}
      <div className="relative flex h-1/2 flex-col items-center justify-center gap-8 font-semibold md:h-full md:w-1/2">
        {/* TITLE */}
        <div className="z-20 transform text-start text-4xl font-medium text-yellow-600 md:absolute md:-top-28 md:w-[700px] md:-translate-x-20 md:text-7xl lg:-translate-x-10">
          <TypeAnimation
            sequence={[c("typewriter1"), 1000, c("typewriter2"), 1000]}
            wrapper="h1"
            speed={99}
            repeat={Infinity}
          />
        </div>
        {/* DESC */}
        <p className="tracking-wide md:mt-30 md:text-xl/7 dark:text-yellow-100">
          {c("paragraph1")}
        </p>
        <p className="tracking-wide md:text-xl/7 dark:text-yellow-100">
          {c("paragraph2")}
        </p>
        <p className="tracking-wide md:text-xl/7 dark:text-yellow-100">
          {c("paragraph3")}
        </p>
        <p className="tracking-wide md:text-xl/7 dark:text-yellow-100">
          {c("paragraph4")}
        </p>
        <div className="flex w-full gap-4">
          {/* Without a URL the CV button just navigated to the current page. */}
          {cvUrl ? (
            <Link
              href={cvUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={`${heroBtnStyle} bg-[#415A77] font-semibold text-[#fff] transition-colors duration-200 ease-in-out hover:bg-[#E0E1DD] hover:text-[#415A77]`}
            >
              {c("cvLabel")}
            </Link>
          ) : null}
          <Link
            href="/contact"
            className={`${heroBtnStyle} border-none bg-[#415A77] font-semibold text-[#fff] transition-colors duration-200 ease-in-out outline-none hover:bg-[#E0E1DD] hover:text-[#415A77] focus-visible:ring-2 focus-visible:ring-yellow-600 focus-visible:ring-offset-2`}
          >
            {c("contactLabel")}
          </Link>
        </div>
      </div>
    </div>
  );
}
