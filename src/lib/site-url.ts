/** Public site URL (no trailing slash). Plain module — safe to import from jobs, scripts and route handlers. */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");

/** Absolute URL for a stored file: local "/media/…" paths get the site origin, Blob URLs are already absolute. */
/** A full web address (http/https with a dotted host) — what search engines accept as a link to another page. */
export const isWebLink = (u: string) => /^https?:\/\/[^\s/]+\.[^\s/]+/i.test(u);

export const absoluteUrl =(u: string) => (/^https?:\/\//.test(u) ? u : `${SITE_URL}${u}`);
