import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { DISHES } from "../../scripts/lib/dishes";

const LOCALES = ["ka", "en", "ru"] as const;
const texts = DISHES.flatMap((d) => [
  ...Object.values(d.name),
  ...Object.values(d.description),
  ...(d.photo ? Object.values(d.photo.alt) : []),
]);

describe("dish manifest", () => {
  it("has the ten dishes in order, with unique slugs", () => {
    expect(DISHES.map((d) => d.slug)).toEqual([
      "adjarian-khachapuri", "khinkali", "mtsvadi", "chkmeruli", "lobio",
      "pkhali", "badrijani-nigvzit", "chakapuli", "borano", "churchkhela",
    ]);
  });

  it("has every name, description and alt text in ka, en and ru", () => {
    for (const d of DISHES) {
      for (const l of LOCALES) {
        expect(d.name[l].trim(), `${d.slug} name ${l}`).not.toBe("");
        expect(d.description[l].trim(), `${d.slug} description ${l}`).not.toBe("");
        if (d.photo) expect(d.photo.alt[l].trim(), `${d.slug} alt ${l}`).not.toBe("");
      }
    }
  });

  it("mentions no price or currency", () => {
    for (const t of texts) {
      expect(t).not.toMatch(/₾|\bGEL\b|\blari\b|\d\s*(gel|lari|лари|ლარი)/i);
      expect(t).not.toMatch(/\d\s*(gel|lari|лари|ლარი|₾|\$|€)/i);
    }
  });

  it("has a photo file for every dish except borano", () => {
    expect(DISHES.filter((d) => !d.photo).map((d) => d.slug)).toEqual(["borano"]);
    for (const d of DISHES) if (d.photo) expect(existsSync(join(process.cwd(), "assets", "dishes", d.photo.file)), d.photo.file).toBe(true);
  });

  it("credits each photo with a free licence and an https source", () => {
    for (const d of DISHES) {
      if (!d.photo) continue;
      expect(d.photo.license).toMatch(/^(CC0|CC BY(-SA)? [0-9.]+|Pexels License|Unsplash License)$/);
      expect(d.photo.source).toMatch(/^https:\/\//);
      expect(d.photo.author.trim()).not.toBe("");
    }
  });

  it("writes ka in Georgian and ru in Cyrillic", () => {
    for (const d of DISHES) {
      const group = [d.name, d.description, ...(d.photo ? [d.photo.alt] : [])];
      for (const g of group) {
        expect(g.ka).toMatch(/[ა-ჿ]/);
        expect(g.ru).toMatch(/[Ѐ-ӿ]/);
      }
    }
  });
});
