# SEO Round 1 (search by name) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make `royalpalacehotel.ge` the single, clearly identified site for the hotel: redirect the old Vercel address, and send Google cleaner hotel data (no self-reported rating, `sameAs` links, names in every language).

**Architecture:** A small helper builds the old-host redirect and is spread into the existing `redirects()` in `next.config.ts`. `hotelSchema()` in `src/lib/schema.ts` drops `aggregateRating` and gains `sameAs` (from social, Maps and a new `contact.listings` setting) and a multilingual `alternateName`. The new setting reuses the admin Settings screen's existing `list` field kind.

**Tech Stack:** Next.js 16.4.5, TypeScript (strict), Zod settings schema, next-intl messages, Vitest. Package manager: npm (`package-lock.json`).

**Spec:** `docs/superpowers/specs/2026-12-10-seo-name-search-design.md`

## Global Constraints

- Old host, exactly: `royale-hotel-eta.vercel.app`. Redirect is permanent (308) and keeps path and query.
- `/api` and everything under `/api/` must never be redirected (payments, iCal feeds, auth, cron).
- Only that exact host redirects; localhost and preview deployments are untouched.
- TypeScript strict, no `any`. Run `npx prisma generate` once before typechecking (the pulled `Tour` model isn't in the generated client yet).
- Commit only when the owner asks (owner rule overrides this skill's commit steps). The working tree also holds unrelated uncommitted Memories work (`prisma/schema.prisma`, `prisma/migrations/20261112100000_memories/`); never stage those.
- Work on a new branch `seo-name-search` created from the current HEAD (`da7c0c1`).

## Review Focus

1. A POST to `/api/payments/<provider>` or GET to `/api/ical/<token>` on the old host gets no redirect (Task 1, dev-server check).
2. `/` and `/en/rooms?utm_source=x` on the old host go to `https://royalpalacehotel.ge/` and `https://royalpalacehotel.ge/en/rooms?utm_source=x` (Task 1, dev-server check).
3. The owner pastes junk into the listings field (plain words, duplicates, an Instagram link already set above) → `sameAs` has only unique `http(s)` links (Task 2 test).
4. The production `contact` settings row has no `listings` key → parsing gives `[]` and the site renders (Task 2 test).
5. A language's hotel name is empty or equals another's → `alternateName` has no empty strings, no duplicates, and not the main `name` (Task 2 test).

---

### Task 1: Redirect the old Vercel address

**Files:**
- Create: `src/lib/host-redirect.ts`
- Modify: `next.config.ts` (the `redirects()` block, ~line 29)
- Test: `tests/unit/host-redirect.test.ts`

**Interfaces:**
- Produces: `export const OLD_HOST = "royale-hotel-eta.vercel.app"` and
  `export function oldHostRedirects(siteUrl: string): HostRedirect[]` where
  `type HostRedirect = { source: string; has: { type: "host"; value: string }[]; destination: string; permanent: true }`.
  Plain module: relative imports only, no `@/` alias (it's imported by `next.config.ts`).

- [ ] **Step 1: Write the failing test** `tests/unit/host-redirect.test.ts`

```ts
describe("oldHostRedirects", () => {
  it("sends every non-API path on the old host to the live site", () => {
    expect(oldHostRedirects("https://royalpalacehotel.ge")).toEqual([{
      source: "/:path((?!api/|api$).*)",
      has: [{ type: "host", value: "royale-hotel-eta.vercel.app" }],
      destination: "https://royalpalacehotel.ge/:path",
      permanent: true,
    }]);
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
```

- [ ] **Step 2: Run it and see it fail**

Run: `npx vitest run tests/unit/host-redirect.test.ts`
Expected: FAIL, cannot resolve `@/lib/host-redirect`.

- [ ] **Step 3: Implement `oldHostRedirects(siteUrl: string): HostRedirect[]` in `src/lib/host-redirect.ts`**

Parse with `new URL()` inside try/catch; return `[]` unless the protocol is `https:` and the host isn't `OLD_HOST`. Strip the trailing slash from the origin.

- [ ] **Step 4: Wire it into `next.config.ts`**

Import `oldHostRedirects` from `./src/lib/host-redirect` and `SITE_URL` from `./src/lib/site-url`; spread `...oldHostRedirects(SITE_URL)` **first** in the returned array (the old host wins over the suite redirects), with a one-line comment.

- [ ] **Step 5: Run the test and see it pass**

Run: `npx vitest run tests/unit/host-redirect.test.ts`
Expected: PASS (3 tests).

- [ ] **Step 6: Check real behaviour on a dev server** (covers Review Focus 1–2)

Start `NEXT_PUBLIC_SITE_URL=https://royalpalacehotel.ge npx next dev -p 3100` in the background, then:

```bash
H="Host: royale-hotel-eta.vercel.app"
curl -s -o /dev/null -w "%{http_code} %{redirect_url}\n" -H "$H" http://localhost:3100/
curl -s -o /dev/null -w "%{http_code} %{redirect_url}\n" -H "$H" "http://localhost:3100/en/rooms?utm_source=x"
curl -s -o /dev/null -w "%{http_code}\n" -H "$H" http://localhost:3100/api/ical/x
curl -s -o /dev/null -w "%{http_code}\n" -H "$H" -X POST http://localhost:3100/api/payments/mock
curl -s -o /dev/null -w "%{http_code}\n" http://localhost:3100/robots.txt
```

Expected: `308 https://royalpalacehotel.ge/`; `308 https://royalpalacehotel.ge/en/rooms?utm_source=x`; the two `/api` calls return anything **but** 308; the last (no old Host header) is `200`. Stop the server.

---

### Task 2: Cleaner hotel data for Google (rating out, `sameAs` and names in)

**Files:**
- Modify: `src/lib/settings-schema.ts` (`contact` object)
- Modify: `src/lib/admin/settings-fields.ts` (contact section)
- Modify: `messages/admin/en.json`, `messages/admin/ka.json`, `messages/admin/ru.json` (`settings.f.listings`, `settings.h.listings`)
- Modify: `src/lib/schema.ts`
- Test: `tests/unit/hotel-schema.test.ts`

**Interfaces:**
- Consumes: nothing from Task 1.
- Produces: setting `contact.listings: string[]` (Zod `z.array(z.string()).default([])`). `hotelSchema(s, locale, opts)` keeps its signature; its result has no `aggregateRating`, has `sameAs?: string[]` (omitted when empty) and `alternateName: string[]`.

- [ ] **Step 1: Write the failing test** `tests/unit/hotel-schema.test.ts`

Build settings with `settingsSchema.parse({...})` and call `hotelSchema(s, "en", { url: "https://royalpalacehotel.ge/en" })`.

```ts
it("never reports a rating, even when one is set", () => {
  const s = settingsSchema.parse({ trust: { googleRating: 4.5, googleReviewCount: 46 } });
  expect(hotelSchema(s, "en", opts)).not.toHaveProperty("aggregateRating");
});
it("links social, Maps and booking-site pages, unique and web links only", () => {
  const s = settingsSchema.parse({
    hotel: { googleMapsUrl: "https://maps.app.goo.gl/abc" },
    contact: { instagram: "https://instagram.com/royalpalace", facebook: "",
      listings: ["https://www.expedia.com/h96376855", "hello", "https://instagram.com/royalpalace", "https://www.expedia.com/h96376855"] },
  });
  expect(hotelSchema(s, "en", opts).sameAs).toEqual([
    "https://instagram.com/royalpalace", "https://maps.app.goo.gl/abc", "https://www.expedia.com/h96376855",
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
```

- [ ] **Step 2: Run it and see it fail**

Run: `npx vitest run tests/unit/hotel-schema.test.ts`
Expected: FAIL (`aggregateRating` present, `sameAs` undefined, `listings` undefined).

- [ ] **Step 3: Add the setting and the admin field**

`contact.listings: z.array(z.string()).default([])` after `facebook`. In `settings-fields.ts`, add `{ key: "listings", kind: "list", wide: true }` after `facebook`. Labels and hints:
- en: f `Hotel pages on other sites`, h `Links to the hotel on Booking.com, Expedia, Trip.com, TripAdvisor… separated by commas. Google and AI assistants use them to recognise the hotel.`
- ka: f `სასტუმროს გვერდები სხვა საიტებზე`, h `ბმულები Booking.com-ზე, Expedia-ზე, Trip.com-ზე, TripAdvisor-ზე… გამოყავით მძიმით. Google და AI ასისტენტები ამით ცნობენ სასტუმროს.`
- ru: f `Страницы отеля на других сайтах`, h `Ссылки на отель на Booking.com, Expedia, Trip.com, TripAdvisor… — через запятую. По ним Google и AI-ассистенты узнают отель.`

- [ ] **Step 4: Change `hotelSchema` in `src/lib/schema.ts`**

- Import `SITE_URL` from `./site-url` instead of `./seo` (same value; keeps the database out of unit tests).
- Delete `aggregateRating`.
- `sameAs`: `[contact.instagram, contact.facebook, hotel.googleMapsUrl, ...contact.listings]`, trimmed, keep `/^https?:\/\//i`, de-duplicated in that order; `undefined` when empty.
- `alternateName`: the values of `hotel.name` in insertion order, then `"Royal Palace Kobuleti"`; trimmed, non-empty, de-duplicated, excluding the resolved `name`.

- [ ] **Step 5: Run the test and see it pass**

Run: `npx vitest run tests/unit/hotel-schema.test.ts`
Expected: PASS (5 tests).

---

### Task 3: Whole-repo checks

- [ ] **Step 1:** `npx prisma generate` → "Generated Prisma Client".
- [ ] **Step 2:** `npm run typecheck` → exits 0.
- [ ] **Step 3:** `npm run lint` → exits 0 (no new warnings in touched files).
- [ ] **Step 4:** `npm run test:unit` → all pass.
- [ ] **Step 5:** `npm run build` → succeeds. If it fails only because the local database is unreachable, record that, and record which checks did pass.
- [ ] **Step 6:** On a dev server, the home page's JSON-LD (`curl -s localhost:3100/en | grep -o '"@type":"Hotel".*'`) has `alternateName` as a list and no `aggregateRating`.
