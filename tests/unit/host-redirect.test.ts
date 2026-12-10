import { afterEach, describe, expect, it, vi } from "vitest";
import { OLD_HOST, oldHostRedirects } from "@/lib/host-redirect";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe("next.config.ts redirects", () => {
  it("sends the old host to the live site before any other redirect", async () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://royalpalacehotel.ge");
    vi.resetModules();
    const { default: config } = await import("../../next.config");
    const redirects = await config.redirects!();
    expect(redirects[0]).toMatchObject({ has: [{ type: "host", value: OLD_HOST }], destination: "https://royalpalacehotel.ge/:path", permanent: true });
  });
});

describe("oldHostRedirects", () => {
  it("sends every non-API path on the old host to the live site", () => {
    expect(oldHostRedirects("https://royalpalacehotel.ge")).toEqual([
      {
        source: "/:path((?!api/|api$).*)",
        has: [{ type: "host", value: "royale-hotel-eta.vercel.app" }],
        destination: "https://royalpalacehotel.ge/:path",
        permanent: true,
      },
    ]);
  });

  it("tolerates a trailing slash on the site address", () => {
    expect(oldHostRedirects("https://royalpalacehotel.ge/")[0].destination).toBe("https://royalpalacehotel.ge/:path");
  });

  it("adds nothing for local development, plain http, or when the site still lives on the old host", () => {
    expect(oldHostRedirects("http://localhost:3000")).toEqual([]);
    expect(oldHostRedirects("https://royale-hotel-eta.vercel.app")).toEqual([]);
    expect(oldHostRedirects("not a url")).toEqual([]);
  });
});
