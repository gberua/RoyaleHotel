# SEO round 1: be found when people search the hotel by name

## Intent

When someone searches for the hotel by name on Google, ChatGPT or Gemini, the
hotel's own site (royalpalacehotel.ge) should be at or near the top. Today a
name search shows only Expedia, Hotels.com, Trip.com, Priceline and
Travelocity. ChatGPT search relies largely on Bing and Gemini on Google, so both
engines need one clear, consistent picture of the hotel.

This round is the code side only. The account work (Google Search Console, Bing
Webmaster Tools, Google Business Profile, correcting facts on the booking
sites) is done by the owner in parallel.

## Goals

1. **One site, not two.** `royale-hotel-eta.vercel.app` currently serves the
   whole site with a 200. Make it redirect permanently (308) to
   `royalpalacehotel.ge`, keeping the path.
2. **No unverifiable rating in the data sent to Google.** Remove
   `aggregateRating` from the `Hotel` JSON-LD. Google does not show rating stars
   for a business rating itself on its own site, so this loses nothing and
   removes the risk of a "misleading markup" action.
3. **Tie the hotel to its other pages online.** Add `sameAs` to the `Hotel`
   JSON-LD: Instagram, Facebook, the Google Maps link, and the hotel's pages on
   booking sites. This tells Google and AI assistants that these are all the
   same hotel.
4. **Recognise the name in every language.** `alternateName` becomes the
   hotel's name in every language (from settings) plus "Royal Palace Kobuleti",
   with duplicates and the main `name` removed.

## Non-goals

- Pages written for "hotel in Kobuleti" style searches (that's round 2).
- Changing the visible "Google rating" badge on the home page, reviews page and
  footer. It reads `trust.googleRating` / `googleReviewCount`, which the owner
  edits in admin. It is flagged to the owner, not changed in code.
- `llms.txt` or other AI-specific files: ChatGPT and Gemini don't rely on them.
- Descriptions (alt text) for the two home-page background photos. They're
  decorative backgrounds behind text, so `alt=""` is correct.
- Search Console / Bing verification tags in code: verification is done by DNS
  at domenebi.ge, which needs no code.

## Anti-goals

- Breaking anything that calls the old address. `/api/*` (payment callbacks,
  the iCal feeds booking sites read, auth, the cron job) must **not** be
  redirected.
- Redirecting preview deployments or local development. Only the exact host
  `royale-hotel-eta.vercel.app` is redirected.

## Approaches considered

- **Redirect in `next.config` `redirects()` with a `has: host` condition** (chosen).
  It's declarative, sits next to the existing `royale-suite` redirects, runs before
  rendering, and is easy to test by calling `redirects()`.
- Redirect in `src/proxy.ts`. This works but mixes host logic into the locale
  middleware, and it's harder to test.
- Redirect in the Vercel dashboard (domain settings). It isn't in the repo,
  isn't reviewable, and can't exclude `/api`.

For the booking-site links: add a new admin settings field of the existing
`list` kind (chosen), rather than hard-coding URLs, so the owner can add
TripAdvisor or others later without a deploy.

## Design

- `next.config.ts`: add a redirect
  `source: "/:path((?!api/).*)"`, `has: [{ type: "host", value: "royale-hotel-eta.vercel.app" }]`,
  `destination: <SITE_URL>/:path`, `permanent: true`. Only added when
  `SITE_URL` is an `https://` address that isn't the old host.
- `src/lib/settings-schema.ts`: add `contact.listings: string[]` (default `[]`).
- `src/lib/admin/settings-fields.ts`: add `{ key: "listings", kind: "list", wide: true }`
  to the contact section, plus a label and hint in `messages/admin/{ka,en,ru}.json`.
- `src/lib/schema.ts`: drop `aggregateRating`. Add `sameAs` with the unique
  non-empty values of `contact.instagram`, `contact.facebook`,
  `hotel.googleMapsUrl` and `contact.listings`, keeping only `http(s)` links and
  omitting the field when empty. `alternateName` becomes the unique localized
  names plus "Royal Palace Kobuleti", minus `name`.
- Tests: a unit test for `hotelSchema` (no rating, `sameAs`, `alternateName`)
  and a unit test for the redirect rule (old host only, `/api` excluded).

## Left to the builder

- The exact admin label and hint wording in each language.
- Whether the redirect test calls `redirects()` from the config or tests a
  small exported helper that builds the rule.
