import { describe, expect, it } from "vitest";
import { hotelSchema } from "@/lib/schema";
import { settingsSchema } from "@/lib/settings-schema";

const opts = { url: "https://royalpalacehotel.ge/en" };

describe("hotelSchema", () => {
  it("never reports a rating, even when one is set", () => {
    const s = settingsSchema.parse({ trust: { googleRating: 4.5, googleReviewCount: 46 } });
    expect(hotelSchema(s, "en", opts)).not.toHaveProperty("aggregateRating");
  });

  it("links social, Maps and booking-site pages, unique and web links only", () => {
    const s = settingsSchema.parse({
      hotel: { googleMapsUrl: "https://maps.app.goo.gl/abc" },
      contact: {
        instagram: "https://instagram.com/royalpalace",
        facebook: "",
        listings: ["https://www.expedia.com/h96376855", "hello", "https://instagram.com/royalpalace", "https://www.expedia.com/h96376855"],
      },
    });
    expect(hotelSchema(s, "en", opts).sameAs).toEqual([
      "https://instagram.com/royalpalace",
      "https://maps.app.goo.gl/abc",
      "https://www.expedia.com/h96376855",
    ]);
  });

  it("leaves sameAs out when there are no links", () => {
    expect(hotelSchema(settingsSchema.parse({}), "en", opts)).not.toHaveProperty("sameAs");
  });

  it("reads a stored contact row that predates the listings field", () => {
    expect(settingsSchema.parse({ contact: { phone: "+995 1" } }).contact.listings).toEqual([]);
  });

  it("names the hotel in every language, without blanks or repeats", () => {
    const s = settingsSchema.parse({ hotel: { name: { ka: "როიალ პალასი", en: "Royal Palace", ru: "Роял Палас", he: "" } } });
    const h = hotelSchema(s, "en", opts);
    expect(h.name).toBe("Royal Palace");
    expect(h.alternateName).toEqual(["როიალ პალასი", "Роял Палас", "Royal Palace Kobuleti"]);
  });
});
