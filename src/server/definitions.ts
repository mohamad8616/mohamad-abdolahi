// Single source of truth for domain types.
// Anything that describes a Project or an Experience belongs here — do not
// redeclare these shapes in feature files.

/** A link attached to a project. */
export interface ProjectLinkItem {
  id?: number;
  label: string;
  url: string;
  /** demo | repo | case-study | video | other */
  kind: string;
  sortOrder?: number;
}

/** A gallery image attached to a project. */
export interface ProjectImageItem {
  id?: number;
  url: string;
  alt?: string | null;
  sortOrder?: number;
}

/** A project record as returned by the query layer and consumed by the UI. */
export interface Project {
  id: number;
  slug: string;
  title: string;
  desc: string;
  /** Public path or absolute URL. */
  img: string;
  technologies: string[];
  featured: boolean;
  published: boolean;
  sortOrder: number;
  /** Epoch milliseconds (the DB column is DateTime, serialized before it leaves the server). */
  createdAt: number;
  links: ProjectLinkItem[];
  images: ProjectImageItem[];
}

/**
 * A seed/fallback project, as authored in prisma/seed-data.ts. It has no id
 * and keeps the flat `link` / `github` shape the seed file was written with.
 */
export interface ProjectSeed {
  title: string;
  desc: string;
  img: string;
  link: string;
  github: string;
  /** Comma-separated in the seed file; split on read. */
  technologies: string;
  createdAt: number;
}

/** Shape held by the admin form before a record exists. */
export type EditOrCreateInput = Omit<Project, "id" | "createdAt"> & {
  /** The form may hold a File before it is uploaded and replaced by a URL. */
  img: string | File;
};

/** A work-history entry. */
export interface Experience {
  id?: number;
  jobTitle: string;
  /** Rendered as one paragraph per bullet. */
  jobDesc: string[];
  jobDate: string;
  jobCompany?: string | null;
  sortOrder?: number;
}

/** A skill chip on the about page. */
export interface Skill {
  id?: number;
  name: string;
  category?: string | null;
  sortOrder?: number;
}

/** A card in the "What I Offer" grid. */
export interface OfferCard {
  id?: number;
  title: string;
  description: string;
  icon: string;
  sortOrder?: number;
}

/** A social/contact link in the navbar and contact card. */
export interface SocialLink {
  id?: number;
  platform: string;
  label: string;
  url: string;
  sortOrder?: number;
}
