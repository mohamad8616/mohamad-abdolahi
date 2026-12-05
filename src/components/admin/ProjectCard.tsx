"use client";
// Admin scaffolding: kept for the future admin panel, not yet wired to a route.
import React from "react";
import Button from "./Button";
import { useState } from "react";
import Modal from "./Modal";
import TechBadges from "../portfolio/TechBadges";
import { Project } from "@/server/definitions";

export default function ProjectCard({ project }: { project: Project }) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <Modal
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        title="Edit Project"
      ></Modal>

      <div
        key={project.id}
        className="flex flex-col overflow-hidden rounded-lg bg-white shadow-lg"
      >
        {/* Project Image */}
        <div className="relative h-48 w-full">
          <img
            src={project.img}
            alt={project.title}
            className="h-full w-full object-cover"
          />
        </div>

        {/* Project Content */}
        <div className="flex flex-1 flex-col p-3">
          <h2 className="mb-2 text-xl font-semibold text-gray-800">
            {project.title}
          </h2>

          <p className="mb-4 flex-1 text-sm text-gray-600">{project.desc}</p>

          {/* Technologies */}
          <div className="mb-4">
            <TechBadges technologies={project.technologies} variant="light" />
          </div>

          {/* Links */}
          <div className="mt-auto flex items-center justify-between border-t pt-4">
            <div className="flex gap-2">
              {project.links.map((link) => (
                <a
                  key={`${link.kind}-${link.url}`}
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={
                    link.kind === "demo"
                      ? "text-sm text-blue-500 hover:text-blue-700"
                      : "text-sm text-gray-500 hover:text-gray-700"
                  }
                >
                  {link.label}
                </a>
              ))}
            </div>

            {/* Actions */}
            <div className="flex justify-around gap-1 p-2">
              <Button color="blue" type="edit" onOpen={setIsOpen}>
                Edit
              </Button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
