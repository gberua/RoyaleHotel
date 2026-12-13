import { expect, test, type Page } from "@playwright/test";

/**
 * Memories in a real browser: staff add a published event with a photo, it shows on the public page with its date,
 * the photo opens full screen, then the event is deleted again. Uses the seeded owner account from .env.
 */
async function login(page: Page) {
  await page.goto("/admin/login");
  await page.fill("#email", process.env.SEED_OWNER_EMAIL!);
  await page.fill("#password", process.env.SEED_OWNER_PASSWORD!);
  await page.click("button[type=submit]");
  await page.waitForURL((u) => !u.pathname.startsWith("/admin/login"));
}

test("memories: add an event with a photo, see it on the site, then delete it", async ({ page, isMobile }) => {
  test.skip(isMobile, "admin flow covered on desktop");
  const title = `E2E event ${Date.now().toString(36)}`;
  await login(page);

  await page.goto("/admin/content?tab=memories");
  const add = page.locator("form").filter({ has: page.locator('input[name="eventDate"]') }).filter({ hasNot: page.locator('input[name="id"]') });
  await add.locator('input[name="title.ka"]').fill(title);
  await add.locator('input[name="eventDate"]').fill("2026-08-15");
  await add.locator("details > summary").click(); // the photo picker
  await add.locator('label:has(input[name="photoIds"])').first().click();
  await add.locator("button:not([type])").click(); // Add (the form's own button; the language tabs are type=button)
  const item = page.locator("li").filter({ has: page.locator("summary", { hasText: title }) });
  await expect(item).toBeVisible();

  await page.goto("/en/memories");
  const event = page.locator("article").filter({ has: page.getByRole("heading", { level: 2, name: title }) });
  await expect(event.locator('time[datetime="2026-08-15"]')).toHaveText("15 August 2026");
  await expect(event.locator("ul button")).toHaveCount(1);
  await expect(page.locator('footer a[href="/en/memories"]')).toBeVisible(); // the page is linked once an event is published
  expect(await (await page.request.get("/sitemap.xml")).text()).toMatch(/\/memories<\/loc>/);
  await event.locator("ul button").first().click();
  await expect(page.locator(".yarl__root")).toBeVisible(); // the photo opens full screen
  await page.keyboard.press("Escape");

  await page.goto("/admin/content?tab=memories");
  await item.locator("summary").first().click(); // the event row (its form has a photo-picker summary too)
  page.once("dialog", (d) => d.accept());
  await item.locator("form").last().locator("button:not([type])").click(); // Delete
  await expect(item).toHaveCount(0);
  await page.goto("/en/memories");
  await expect(page.getByRole("heading", { level: 2, name: title })).toHaveCount(0);
});
