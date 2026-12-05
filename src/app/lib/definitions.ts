// Single source of truth for domain types.
// Anything that describes a Project or an Experience belongs here — do not
// redeclare these shapes in feature files.

/** A project record as returned by the API and consumed by the UI. */
export interface Project {
  id: number;
  title: string;
  desc: string;
  /** Public path or absolute URL. */
  img: string;
  link: string;
  github: string;
  /** Comma-separated list, e.g. "React, Next.js, Prisma". */
  technologies: string;
  /** Epoch milliseconds (the DB column is BigInt, serialized before it leaves the server). */
  createdAt: number;
}

/** A seed/fallback project. It has no id until it is assigned at read time. */
export type ProjectSeed = Omit<Project, "id">;

/** Shape held by the admin form before a record exists. */
export type EditOrCreateInput = Omit<Project, "id" | "createdAt"> & {
  /** The form may hold a File before it is uploaded and replaced by a URL. */
  img: string | File;
};

/** A work-history entry. */
export interface Experience {
  jobTitle: string;
  /** Rendered as one paragraph per bullet. */
  jobDesc: string[];
  jobDate: string;
  jobCompany?: string;
}
