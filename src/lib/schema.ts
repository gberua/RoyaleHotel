import type { Settings } from "./settings-schema";
import { tr } from "./i18n-content";
import { SITE_URL, absoluteUrl, isWebLink } from "./site-url";

/** Trimmed, non-empty, first occurrence only. */
const unique = (values: string[]) => [...new Set(values.map((v) => v.trim()).filter(Boolean))];

export function hotelSchema(s: Settings, locale: string, opts: { image?: string; amenities?: string[]; priceRange?: string; url: string }) {
  const name = tr(s.hotel.name, locale) || "Royal Palace";
  // the hotel's other pages online, so search engines and AI assistants know they're all the same hotel
  const sameAs = unique([s.contact.instagram, s.contact.facebook, s.hotel.googleMapsUrl, ...s.contact.listings]).filter(isWebLink);
  return {
    "@context": "https://schema.org",
    "@type": "Hotel",
    "@id": `${SITE_URL}/#hotel`,
    name,
    // its name in every language, so a search in any of them finds the same hotel
    alternateName: unique([...Object.values(s.hotel.name), "Royal Palace Kobuleti"].filter((n): n is string => typeof n === "string")).filter((n) => n !== name),
    ...(sameAs.length ? { sameAs } : {}),
    url: opts.url,
    image: opts.image ? [absoluteUrl(opts.image)] : undefined,
    telephone: s.contact.phone,
    email: s.contact.email,
    starRating: { "@type": "Rating", ratingValue: s.hotel.stars },
    priceRange: opts.priceRange,
    checkinTime: s.hotel.checkInFrom,
    checkoutTime: s.hotel.checkOutUntil,
    address: {
      "@type": "PostalAddress",
      streetAddress: tr(s.hotel.address, "en").split(",")[0],
      addressLocality: "Kobuleti",
      addressRegion: "Adjara",
      postalCode: s.hotel.postalCode,
      addressCountry: "GE",
    },
    geo: { "@type": "GeoCoordinates", latitude: s.hotel.lat, longitude: s.hotel.lng },
    hasMap: s.hotel.googleMapsUrl || undefined,
    amenityFeature: opts.amenities?.map((name) => ({ "@type": "LocationFeatureSpecification", name, value: true })),
    // no aggregateRating: Google ignores a rating a business publishes about itself, and an unverifiable one risks a penalty
  };
}
