/** The Vercel address the site lived on before royalpalacehotel.ge. Plain module — imported by next.config.ts. */
export const OLD_HOST = "royale-hotel-eta.vercel.app";

export type HostRedirect = { source: string; has: { type: "host"; value: string }[]; destination: string; permanent: true };

/**
 * Permanently send the old Vercel address to the live site so search engines see one site, not two.
 * `/api` stays put: payment callbacks, the iCal feeds booking sites poll, auth and cron may still call the old host.
 */
export function oldHostRedirects(siteUrl: string): HostRedirect[] {
  let url: URL;
  try {
    url = new URL(siteUrl);
  } catch {
    return [];
  }
  if (url.protocol !== "https:" || url.host === OLD_HOST) return [];
  return [
    {
      source: "/:path((?!api/|api$).*)",
      has: [{ type: "host", value: OLD_HOST }],
      destination: `${url.origin}/:path`,
      permanent: true,
    },
  ];
}
