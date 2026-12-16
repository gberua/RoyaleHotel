# Restaurant page — design

Approved 2026-12-16.

## Intent

The hotel's restaurant (2nd floor, veranda, live music in the evenings, a chef guests
praise by name) has no page of its own; it is only an amenity line ("Adjarian and
European dishes"). The owner wants a page that shows off the traditional Georgian
dishes it serves. **No prices**: the page is for showing the food, not a menu card.

## Goals

- Public page `/restaurant` in ka / en / ru: a short intro about the restaurant, then
  the dishes, each with a photo, its name (with the Georgian name under it in en/ru),
  a short description and optional extra photos.
- Staff manage the dishes under Admin → Website content → Restaurant: add, edit,
  reorder, hide, delete, pick photos from the media library. The page's title, intro
  and SEO are editable like the other pages.
- Menu, footer and sitemap link appear once at least one dish is published.
- Starting dishes: Adjarian khachapuri, khinkali, mtsvadi, chkmeruli, lobio in a clay
  pot, pkhali, aubergine rolls with walnut, chakapuli, borano, churchkhela.

## Non-goals / anti-goals

- No price anywhere — not shown, not stored, no price field in the admin.
- No ordering, table booking or opening-hours logic (hours already live in Settings
  and show on the contact page).
- Showing a dish the kitchen does not make would mislead guests: the admin must be
  able to hide or remove any of the starting dishes.

## Constraints

- No real food photos exist (the only real restaurant photo is the sign). Dish
  photos are free-licence stock (Pexels / Wikimedia Commons), credited in
  `CREDITS.md`, processed like the tour photos, until the owner sends their own.
- Same stack and conventions as Tours (Prisma model + migration, `"use cache"` data
  loader tagged `content`/`media`, next-intl messages with key parity, admin section
  in `src/app/admin/content`).
- Work stays on branch `restaurant`; nothing goes to `main` or the live site.

## Approaches

1. **Tours pattern — dishes in the database, edited in the admin (picked).**
   Matches how every other public page works here; the owner can fix the list to
   match the real kitchen without a developer.
2. Static page, dishes in the translation files. Less code, but every change to the
   dish list needs a developer and a deploy — breaks the "editable in Website
   content" convention the rest of the site follows.
3. Reuse the `Tour` table with a type column. Saves a migration but mixes two
   different things, and tour-only fields (duration) would leak into dishes.

## Decided

- Approach 1, layout like the Tours page (alternating photo / text), ending with a
  "questions about the menu? → Contact" block.
- Starting content (the ten dishes and their photos) added by a re-runnable script,
  `npm run dishes:add`, like `scripts/add-tours.ts`. It only adds dishes that are not
  there yet, so re-running it never overwrites the owner's edits (`--update` to
  restore the starting text). It works the same for local dev and the live site.

## Left to the builder

- Hero image choice (first dish photo vs the restaurant media category).
- Exact wording of the intro and dish descriptions (accurate, plain, no superlatives).
