"use client";
import React from "react";
import { useState } from "react";
import { FaGithub, FaInstagram, FaLinkedin } from "react-icons/fa6";
import NavLinks from "./NavLinks";
import ResponsiveMenu from "./ResponsiveMenu";
import ThemeToggle from "../ThemeToggle";
import type { ContentMap } from "@/server/queries/content";
import type { SocialLink } from "@/server/definitions";

const socialIcons: Record<string, React.ComponentType<{ className?: string }>> =
  {
    github: FaGithub,
    linkedin: FaLinkedin,
    instagram: FaInstagram,
  };

const socialColors: Record<string, string> = {
  github: "text-[#415A77]",
  linkedin: "text-blue-600",
  instagram: "text-red-600",
};

function Navbar({
  content,
  socials,
}: {
  content: ContentMap;
  socials: SocialLink[];
}) {
  const [open, setOpen] = useState(false);

  const links = [
    { title: content["nav.home"] ?? "Home", href: "/" },
    { title: content["nav.about"] ?? "About", href: "/about" },
    { title: content["nav.portfolio"] ?? "Portfolio", href: "/portfolio" },
    { title: content["nav.contact"] ?? "Contact", href: "/contact" },
  ];

  return (
    <div className="fixed inset-x-0 top-0 z-[100]">
      <nav className="mx-auto flex h-16 w-full max-w-[1350px] items-center justify-between gap-x-3 bg-stone-100/70 px-4 text-xl text-slate-800 shadow-sm backdrop-blur-md sm:px-8 md:px-12 lg:px-20 xl:px-48 dark:bg-black/80 dark:text-slate-200">
        <ThemeToggle />
        <div className="hidden w-full flex-auto justify-end gap-4 md:flex">
          {/* LINK ITEMS */}
          {links.map((link) => (
            <NavLinks key={link.title} link={link} />
          ))}
        </div>
        <div className="justify-center md:hidden lg:flex xl:w-1/3"></div>
        <div className="hidden w-1/3 justify-end gap-4 md:flex">
          {socials.map((social, index) => {
            const Icon = socialIcons[social.platform];
            // Platforms without an icon in the map (whatsapp, email) are
            // rendered on the contact page instead of the navbar.
            if (!Icon) return null;

            return (
              <a
                key={social.id ?? social.platform ?? index}
                href={social.url}
                target="_blank"
                rel="noopener noreferrer"
                title={social.label}
                aria-label={social.label}
              >
                <Icon
                  className={`${socialColors[social.platform] ?? "text-[#415A77]"} transition-all duration-300 hover:text-[#E0E1DD]`}
                />
              </a>
            );
          })}
        </div>
        {/* RESPONSIVE MENU */}
        <ResponsiveMenu open={open} setOpen={setOpen} links={links} />
      </nav>
    </div>
  );
}

export default Navbar;
