/**
 * Client-safe shape for a media row.
 *
 * Deliberately not derived from Prisma: importing @prisma/client into a client
 * component would pull the query engine into the browser bundle.
 */
export interface Media {
  id: number;
  url: string;
  pathname: string;
  filename: string;
  mimeType: string;
  size: number;
  width: number | null;
  height: number | null;
  alt: string | null;
  folder: string;
  createdAt: string;
  /**
   * How many places on the site reference this URL. Optional because the
   * server component passes rows straight from the database, where the count
   * has not been computed.
   */
  usage?: number;
}
