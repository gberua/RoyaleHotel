# Restaurant Page Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A public `/restaurant` page (ka/en/ru) that shows the restaurant's traditional Georgian dishes with photos and no prices, managed under Admin → Website content → Restaurant.

**Architecture:** A copy of the Tours feature with a `Dish` model: Prisma model + migration, a cached loader `getDishes()`, admin server actions and a tab in `src/app/admin/content`, and a public page in the Tours layout. Starting dishes and their stock photos come from `npm run dishes:add` (manifest in `scripts/lib/dishes.ts`, originals in `assets/dishes/`).

**Tech Stack:** Next.js 16 (read `node_modules/next/dist/docs/` before using an unfamiliar API — see AGENTS.md), Prisma 7 + PostgreSQL, next-intl, Tailwind, Vitest (unit + integration against `royale_hotel_test`), Playwright, sharp via `src/lib/media/process.ts`.

**Spec:** `docs/superpowers/specs/2026-12-16-restaurant-design.md`

**Worktree:** `C:\Users\User\work\RoyaleHotel\.claude\worktrees\restaurant`, branch `restaurant`. Run every command from there. Never push to `main` (pushing `main` deploys the live site).

## Global Constraints

- No price anywhere: no price field in the model, the admin form, the manifest or the page; no "₾" and no currency words ("GEL", "lari", "лари", "ლარი" as whole words) in dish texts or page copy. Price checks match whole words only: "clarified" must not trip them.
- Every visible text exists in ka, en and ru; `tests/unit/site-i18n.test.ts` and `tests/unit/admin-i18n.test.ts` must stay green.
- Follow the Tours code exactly where this plan says "like Tours" (`git show 57c5cb9` is the reference diff).
- TypeScript strict, no `any`. npm (package-lock), never pnpm/yarn.
- Dish photos: free licence only (Wikimedia Commons CC0/CC BY/CC BY-SA, Pexels or Unsplash licence), each credited in `CREDITS.md` and on its Media row (`credit`, `creditUrl`, `license`), flagged `isDemo: true`, category `restaurant`, not in the gallery.
- Copy is plain and accurate: no superlatives ("best", "finest", "authentic recipe of grandmother").
- Commit after each task with a clear message ending in `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus

1. **A dish named only in Georgian**: on `/en` and `/ru` the heading falls back to the Georgian name and the Georgian sub-name is not shown a second time. Pinned in Task 3's e2e.
2. **No price can slip in**: the page must have no currency text even after the owner edits. Pinned by Task 3's e2e (no `₾|GEL|lari|лари` on the page) and Task 4's manifest test.
3. **A dish without a photo**: the text takes the full width, with no empty frame. Pinned in Task 3's e2e (the dish it adds has no photo).
4. **Re-running `npm run dishes:add`** must not duplicate dishes or photos and must not overwrite a dish the owner edited. Pinned in Task 4's integration test.
5. **Long Georgian words on a 375 px phone** must not run past the screen edge. Pinned by adding `/ka/restaurant` to `tests/e2e/layout.spec.ts` in Task 3.

---

### Task 1: Dish model, loader and admin actions

**Files:**
- Modify: `prisma/schema.prisma` (new `Dish` model after `Tour`)
- Create: `prisma/migrations/<timestamp>_dishes/migration.sql` (generated)
- Modify: `src/lib/data.ts` (add `getDishes` after `getTours`)
- Modify: `src/app/admin/content/actions.ts` (`orderAction` model union + `saveDish`, `deleteDish`, `orderDishes`)
- Modify: `src/app/admin/media/actions.ts` (`deleteMedia` clears dish links)
- Modify: `src/lib/admin/media-usage.ts` (`Usage.kind` gets `"dish"`)
- Test: `tests/integration/restaurant.test.ts`

**Interfaces:**
- Produces:
  - Prisma `Dish { id String @id @default(cuid()); slug String @unique; name Json; description Json; mediaId String?; photoIds String[] @default([]); sortOrder Int @default(0); active Boolean @default(true); createdAt DateTime @default(now()) }`, with doc comment `/// Traditional dishes shown on the Restaurant page — for showing the food only: no prices are stored or shown.`
  - `getDishes(): Promise<{ slug: string; name: Record<string, string>; description: Record<string, string>; image: Img | null; photos: Img[] }[]>`. Same caching, draft-mode filter and photo handling as `getTours`.
  - `saveDish(_p: ActionResult, form: FormData): Promise<ActionResult>`. Form fields: `id?`, `name.{ka,en,ru}` (required), `description.{ka,en,ru}` (required), `mediaId`, `photoIds` (repeated), `active` (`"on"`). Same rules as `saveTour`: slug from `name.en || name.ka`, a unique suffix on clash, photoIds deduplicated, the main photo excluded, max 12, new dishes appended at the end. Activity log actions `dish.create`, `dish.update` and `dish.delete`, entity `"Dish"`.
  - `deleteDish(_p, form)` (field `id`) and `orderDishes(_p, form)` (field `order` = comma-separated ids).
  - `Usage["kind"]` includes `"dish"`; label = `tr(dish.name, locale)`.

- [ ] **Step 1: Prepare the worktree**

```bash
cp ../../../.env .env
npm ci
npx next typegen
```
Expected: install ends without errors (`.env` provides `DATABASE_URL` for `prisma generate`).

- [ ] **Step 2: Write the failing integration test** `tests/integration/restaurant.test.ts`. Copy the setup of `tests/integration/tours.test.ts` (mocks, `form()`, `as()`, three Media rows; truncate `"Dish","Media","ActivityLog","User","Setting"`). Tests:
  - `"a manager adds dishes with photos; only published dishes are shown, in order"`: save `{ "name.en": "Adjarian khachapuri", "name.ka": "აჭარული ხაჭაპური", "description.en": "Bread boat with cheese, egg and butter", mediaId: media[0], photoIds: [media[0], media[1], media[1], media[2]], active: "on" }`, then a ka-only draft `{ "name.ka": "ხინკალი", "description.ka": "…" }`, then `{ "name.en": "Pkhali", "description.en": "Vegetable and walnut pâté", active: "on" }`. Expect slugs/active/sortOrder `[["adjarian-khachapuri", true, 0], [<any>, false, 1], ["pkhali", true, 2]]` and `photoIds` `[media[1], media[2]]`. After `orderDishes` with `[pkhali, khachapuri, khinkali]`, `getDishes()` returns slugs `["pkhali", "adjarian-khachapuri"]`; the khachapuri `image.id === media[0]`, `photos` ids `[media[1], media[2]]`, `name.ka === "აჭარული ხაჭაპური"`; pkhali `[image, photos]` is `[null, []]`. `deleteDish` leaves 2 rows.
  - `"needs a name and a description, and the content permission"`: missing name → `ok: false`; missing description → `ok: false`; as `HOUSEKEEPING` → `{ ok: false, error: "forbidden" }`; `db.dish.count() === 0`.
  - `"a photo used by a dish is not deleted silently; forcing removes it from the dish"`: same assertions as the tours case, on `db.dish`.
  - `"stores no price"`: `Object.keys(db.dish.fields)` contains no key matching `/price|cost|amount/i`.

- [ ] **Step 3: Run it to verify it fails**

Run: `npx vitest run tests/integration/restaurant.test.ts`
Expected: FAIL (`saveDish` / `getDishes` not exported).

- [ ] **Step 4: Implement**: add the model, run `npx prisma migrate dev --name dishes` (creates the migration and applies it to the dev DB), then add `getDishes`, the actions and the media cleanup and usage changes, each like its Tours counterpart.

- [ ] **Step 5: Run the test and the existing tours/media tests**

Run: `npx vitest run tests/integration/restaurant.test.ts tests/integration/tours.test.ts tests/integration/media.test.ts`
Expected: PASS. (`npx vitest` skips `pretest`: run `node --env-file-if-exists=.env scripts/test-db.mjs` once first so the test DB has the new migration.)

- [ ] **Step 6: Typecheck and commit**

Run: `npm run typecheck` → no errors. Commit: `Restaurant: Dish model, loader and admin actions`.

---

### Task 2: Admin section — Website content → Restaurant

**Files:**
- Modify: `src/app/admin/content/page.tsx` (`TABS` gets `"restaurant"` right after `"tours"`; a `tab === "restaurant"` branch built like the `tours` branch)
- Modify: `src/lib/content/pages.ts` (`CONTENT_PAGES` gets `"restaurant"` after `"tours"`; `PAGE_PATH.restaurant = "/restaurant"`)
- Modify: `messages/admin/en.json`, `messages/admin/ka.json`, `messages/admin/ru.json`

**Interfaces:**
- Consumes: `saveDish`, `deleteDish`, `orderDishes` (Task 1).
- Produces: the admin form with inputs `name.*` and `description.*` (`LocalizedInput`, both required; description multiline, 3 rows), `MediaPicker name="mediaId"` and `MediaPicker name="photoIds" multiple`, and `Toggle name="active"`. The hint links to `/admin/content/pages/restaurant` and `/admin/media`, and the preview goes to `/restaurant`. Task 3's e2e relies on these field names.

Admin texts (key → en / ka / ru). Put each next to its `tours` sibling:
- `media.use.dish` (sibling of `media.use.tour`): Restaurant / რესტორანი / Ресторан
- `content.tabs.restaurant`, `content.pages.restaurant`: Restaurant / რესტორანი / Ресторан
- `content.pageHints.restaurant`: copy the `tours` value in each language
- `content.restaurantHint`: "Dishes shown on the Restaurant page: name, short description and photos, no prices. The page is hidden from the menu while no dish is published. Upload photos in the Media library first. Page intro:" / "კერძები რესტორნის გვერდზე: სახელი, მოკლე აღწერა და ფოტოები, ფასების გარეშე. სანამ არცერთი კერძი არ არის გამოქვეყნებული, გვერდი მენიუში არ ჩანს. ჯერ ატვირთეთ ფოტოები მედიაბიბლიოთეკაში. გვერდის შესავალი:" / "Блюда на странице ресторана: название, короткое описание и фото, без цен. Пока ни одно блюдо не опубликовано, страница скрыта из меню. Сначала загрузите фото в медиатеку. Вступление страницы:"
- `content.dishName`: Dish name / კერძის სახელი / Название блюда
- `content.dishDescription`: Short description / მოკლე აღწერა / Короткое описание
- `content.dishPhoto`: Main photo / მთავარი ფოტო / Главное фото
- `content.dishMorePhotos`: More photos / დამატებითი ფოტოები / Ещё фото
- `content.addDish`: Add a dish / კერძის დამატება / Добавить блюдо

Before writing the ka/ru texts, check the wording that the `tours` siblings use in those files and match it.

- [ ] **Step 1: Run the admin translation test to see the baseline**

Run: `npx vitest run tests/unit/admin-i18n.test.ts` → PASS.

- [ ] **Step 2: Add the texts and the tab, and add `restaurant` to the content pages.** The page editor at `/admin/content/pages/restaurant` comes from `CONTENT_PAGES`. Confirm it renders the generic title/intro/SEO form for it, as it does for `tours`.

- [ ] **Step 3: Verify**

Run: `npx vitest run tests/unit/admin-i18n.test.ts tests/unit/site-i18n.test.ts && npm run typecheck && npm run lint`
Expected: all pass, with no new lint warnings in the touched files.

- [ ] **Step 4: Commit**: `Restaurant: admin section under Website content`.

---

### Task 3: Public page, menu, footer and sitemap

**Files:**
- Create: `src/app/[locale]/restaurant/page.tsx`
- Modify: `src/components/layout/SiteHeader.tsx` (`NAV` gets `{ href: "/restaurant", key: "restaurant" }` after amenities; `OVERLAY` gets `"/restaurant"`)
- Modify: `src/app/[locale]/layout.tsx` (load `getDishes()` with tours/memories; `menuImages.restaurant = pick(dishes[0]?.image)`; `hidden` gets `"restaurant"` while there are no dishes)
- Modify: `src/components/layout/SiteFooter.tsx` (footer list gets `"restaurant"` after `"amenities"`, hidden while there are no dishes)
- Modify: `src/app/sitemap.ts` (`/restaurant`, priority 0.7, only while a dish is published)
- Modify: `messages/en.json`, `messages/ka.json`, `messages/ru.json`
- Modify: `tests/e2e/layout.spec.ts` (add `["/ka/restaurant", "ka"]` to the overflow list)
- Test: `tests/e2e/restaurant.spec.ts`

**Interfaces:**
- Consumes: `getDishes()` (Task 1); the admin form field names (Task 2).
- Produces: route `/[locale]/restaurant`; nav key `restaurant`.

Site texts (en / ka / ru):
- `nav.restaurant`: Restaurant / რესტორანი / Ресторан
- `restaurant.title`: Restaurant / რესტორანი / Ресторан
- `restaurant.intro`: "Traditional Georgian and Adjarian cooking on the hotel's second floor, with a veranda and live music in the evenings." / "ტრადიციული ქართული და აჭარული სამზარეულო სასტუმროს მეორე სართულზე — ვერანდით და ცოცხალი მუსიკით საღამოობით." / "Традиционная грузинская и аджарская кухня на втором этаже отеля — с верандой и живой музыкой по вечерам."
- `restaurant.none`: "Our dishes will be shown here soon." / "ჩვენი კერძები აქ მალე გამოჩნდება." / "Скоро здесь появятся наши блюда."
- `restaurant.ask`: "Questions about the menu, or a table for a group? Ask at reception or contact us." / "კითხვები მენიუზე ან ჯგუფისთვის მაგიდის შესახებ? მიმართეთ რეცეფციას ან დაგვიკავშირდით." / "Вопросы о меню или столик для компании? Обратитесь на ресепшен или напишите нам."

Page (`RestaurantPage`) follows `src/app/[locale]/tours/page.tsx`:
- Metadata comes from `pageCopy("restaurant", …)` and `pageMetadata({ path: "/restaurant" })`.
- Hero image: `dishes[0]?.image ?? preferReal(hall[0], hall[1])`, where `hall = await getMediaByCategory("restaurant", 2)`.
- If there are no dishes, show the `restaurant.none` panel.
- Otherwise show an `<ol>` of `<article>`s in the alternating photo/text layout of Tours. The heading is `<h2>{tr(name, locale)}</h2>`. Under it, only when `locale !== "ka"` and `name.ka` is non-empty and different from the heading, show `<p lang="ka">{name.ka}</p>`. Then the description and the extra photos (same grid as Tours). There is no duration line and no Clock icon.
- The page ends with the `restaurant.ask` panel and a link to `/contact`.

- [ ] **Step 1: Write the failing e2e** `tests/e2e/restaurant.spec.ts`, built like `tests/e2e/memories.spec.ts` (same `login`, desktop only). Name the test `"restaurant: add a dish, see it on the site with no prices, then delete it"`:
  - In `/admin/content?tab=restaurant`, fill the add-form (the form with `input[name="name.ka"]` and no `input[name="id"]`). Set `name.ka` = `E2E ხაჭაპური ${Date.now().toString(36)}` and `description.ka` = `ტესტი`, leave the English and Russian fields and the photos empty, then press Add.
  - On `/en/restaurant`: the `article` with an `h2` named exactly that Georgian name exists; that article contains the Georgian name exactly once (`getByText(name)` count 1); the article has no `img`.
  - On the same page: `page.locator("main")` text does not match `/₾|\bGEL\b|\blari\b|\d\s*(лари|ლარი)/i`.
  - `footer a[href="/en/restaurant"]` is visible, and `/sitemap.xml` matches `/\/restaurant<\/loc>/`.
  - Delete the dish in the admin (same clicks as the memories spec); `/en/restaurant` no longer shows the heading.

- [ ] **Step 2: Run it to verify it fails**

Start the dev server (`npm run dev`, background) and run `npx playwright test tests/e2e/restaurant.spec.ts --project=desktop`.
Expected: FAIL (no Restaurant tab or page). Note: admin login is limited to 8 per 15 min. Don't run the whole e2e suite more than once per 15 minutes.

- [ ] **Step 3: Implement** the texts, page, nav, footer, layout and sitemap changes, and add `/ka/restaurant` to `layout.spec.ts`.

- [ ] **Step 4: Verify**

Run: `npx playwright test tests/e2e/restaurant.spec.ts tests/e2e/layout.spec.ts` → PASS; then `npx vitest run tests/unit` and `npm run typecheck && npm run lint` → PASS.

- [ ] **Step 5: Commit**: `Restaurant: public page, menu, footer and sitemap`.

---

### Task 4: Starting dishes and their photos (`npm run dishes:add`)

**Files:**
- Create: `scripts/lib/dishes.ts` (the manifest, no DB access)
- Create: `scripts/lib/add-dishes.ts` (`addDishes`, DB logic, testable)
- Create: `scripts/add-dishes.ts` (CLI: dotenv, PrismaClient, calls `addDishes`, prints a line per dish)
- Create: `assets/dishes/*.jpg` (downloaded originals, committed like `assets/demo/`)
- Modify: `package.json` (`"dishes:add": "tsx scripts/add-dishes.ts"`)
- Modify: `CREDITS.md` (new section `## Restaurant dish photos` after the tour section, in the same table format with a Licence column)
- Test: `tests/unit/dishes-manifest.test.ts`, `tests/integration/add-dishes.test.ts`

**Interfaces:**
- Produces:
  - `type DishSeed = { slug: string; name: Record<"ka" | "en" | "ru", string>; description: Record<"ka" | "en" | "ru", string>; photo: { file: string; source: string; author: string; license: string; alt: Record<"ka" | "en" | "ru", string> } }`, plus `export const DISHES: DishSeed[]` in the display order below. `source` is the photo's page URL. `file` is relative to `assets/dishes/`.
  - `addDishes(db: PrismaClient, opts: { update: boolean; processPhoto: (buf: Buffer, name: string) => Promise<ProcessedImage> }): Promise<{ slug: string; result: "added" | "updated" | "skipped" }[]>`.
    - For each dish, look up its photo's Media row by `sourceFile = "dishes/<file>"` or by the checksum (sha256 of the file bytes). Only when there is none, process the file and create the row (`isDemo: true`, `category: "restaurant"`, `inGallery: false`, `alt`, `credit: "Photo by <author>"`, `creditUrl: source`, `license`, `sourceFile`).
    - Then create the dish if its slug is missing: `active: true`, `mediaId` = that photo, appended to the end. If the slug exists, overwrite name, description and mediaId only when `opts.update` is set; otherwise return `"skipped"`.
  - The CLI passes `processPhoto: (b, n) => processImage(b, n, "dishes")`, and `update: process.argv.includes("--update")`.

Dishes, in order (slug: en name / ka name / ru name). Write a description of one or two plain sentences per language, saying what the dish is. Use no prices and no superlatives.
1. `adjarian-khachapuri`: Adjarian khachapuri / აჭარული ხაჭაპური / Аджарский хачапури
2. `khinkali`: Khinkali / ხინკალი / Хинкали
3. `mtsvadi`: Mtsvadi / მწვადი / Мцвади
4. `chkmeruli`: Chkmeruli / შქმერული / Шкмерули
5. `lobio`: Lobio in a clay pot / ლობიო ქოთანში / Лобио в горшочке
6. `pkhali`: Pkhali / ფხალი / Пхали
7. `badrijani-nigvzit`: Aubergine rolls with walnut / ბადრიჯანი ნიგვზით / Баклажаны с орехами
8. `chakapuli`: Chakapuli / ჩაქაფული / Чакапули
9. `borano`: Borano / ბორანო / Борано
10. `churchkhela`: Churchkhela / ჩურჩხელა / Чурчхела

- [ ] **Step 1: Find one photo per dish.** Search Wikimedia Commons through its API, not by scraping pages: `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6&gsrsearch=<dish>&prop=imageinfo&iiprop=url|extmetadata|size&iiurlwidth=2400&format=json`, with a generic `User-Agent: RoyalPalaceHotelSite/1.0` and no personal details.
  - Licence: CC0, CC BY or CC BY-SA only.
  - Size: at least 1600 px on the long edge.
  - Content: the dish clearly visible and appetising; no faces, no restaurant names or logos, no watermarks.
  - Look at each candidate (open the thumbnail) before choosing.
  - For khachapuri, reuse Pexels 15913594 (already credited in `assets/demo/demo-photos.json`). Download it from `https://images.pexels.com/photos/15913594/pexels-photo-15913594.jpeg?auto=compress&cs=tinysrgb&w=2400`.
  - If Commons has no acceptable photo of a dish, try Pexels or Unsplash pages through the web-fetch agent. If nothing passes, report the dish: don't use a photo of a different dish.

  Save each photo as `assets/dishes/<slug>.jpg` at most 2400 px wide, and record source, author and licence for the manifest.
- [ ] **Step 2: Write the failing tests.**
  - `tests/unit/dishes-manifest.test.ts`:
    - (a) 10 dishes with unique slugs in the order above;
    - (b) every name, description and alt text is non-empty in ka, en and ru;
    - (c) no text matches `/₾|\bGEL\b|\blari\b|\d\s*(gel|lari|лари|ლარი)/i` and no text contains a digit followed by a currency word;
    - (d) each `assets/dishes/<file>` exists;
    - (e) each `license` matches `/^(CC0|CC BY(-SA)? [0-9.]+|Pexels License|Unsplash License)$/` and each `source` is an `https://` URL;
    - (f) every ka text contains Georgian letters (`/[\u10D0-\u10FF]/`), and every ru text contains Cyrillic letters.
  - `tests/integration/add-dishes.test.ts`: call `addDishes` with a fake `processPhoto` that returns a fixed `ProcessedImage`, with `url` `/media/dishes/x-<n>.webp`, a unique `checksum` per call, width and height 8. Assert:
    - the first run returns 10 `added`, with 10 dishes and 10 Media rows, all `isDemo` and category `restaurant`;
    - after renaming one dish in the DB, a second run returns 10 `skipped`, still 10 dishes and 10 Media rows, and the renamed dish keeps its new name;
    - a run with `update: true` returns `updated` and restores the name.
- [ ] **Step 3: Run them to verify they fail**: `npx vitest run tests/unit/dishes-manifest.test.ts tests/integration/add-dishes.test.ts` → FAIL (modules missing).
- [ ] **Step 4: Implement** the manifest, `addDishes`, the CLI, the npm script and the `CREDITS.md` section. Leave `scripts/demo-photos.ts` alone: its `writeCredits` regenerates `CREDITS.md` and would drop the tour and dish sections. Note that in the final report rather than changing it.
- [ ] **Step 5: Verify**: the tests from Step 2 PASS. Then run `npm run dishes:add` twice against the dev DB: the first run prints 10 `added`, the second 10 `skipped`.
- [ ] **Step 6: Commit**: `Restaurant: ten starting dishes with credited photos (npm run dishes:add)`.

---

### Task 5: Whole-branch check

- [ ] **Step 1:** `npm run typecheck && npm run lint && npx vitest run` → all pass. Report the counts.
- [ ] **Step 2:** `npm run build` → completes. Report any warning that mentions `restaurant`.
- [ ] **Step 3:** Restart the dev server (so the `use cache` pages pick up the dishes). Screenshot `/ka/restaurant`, `/en/restaurant` and `/ru/restaurant` at 1440 px and 375 px. Check: the photos load, the Georgian sub-name shows on en/ru, there are no prices, the menu and footer links appear, and nothing overflows. Also screenshot the admin Restaurant tab.
- [ ] **Step 4:** Run the e2e suite once: `npx playwright test` → PASS. If it stalls at the admin login (8 logins per 15 min), delete the local dev DB's `RateLimit` row whose key starts with `admin-login:` and run again. Local DB only.
- [ ] **Step 5:** Add `"restaurant": false` to `git.deploymentEnabled` in `vercel.json`, next to `"real-photos": false`. A preview build runs `prisma migrate deploy` against the Vercel preview database, which may be the live one. Commit, then push branch `restaurant` to origin (`git push -u origin restaurant`). Never push `main`.
