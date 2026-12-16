import { expect, test, type Page } from "@playwright/test";

/**
 * Restaurant in a real browser: staff add a Georgian-only dish, it shows on the public page with no price and no
 * photo, it is linked from the footer and the sitemap, then it is deleted again. Uses the seeded owner account from .env.
 */
async function login(page: Page) {
  await page.goto("/admin/login");
  await page.fill("#email", process.env.SEED_OWNER_EMAIL!);
  await page.fill("#password", process.env.SEED_OWNER_PASSWORD!);
  await page.click("button[type=submit]");
  await page.waitForURL((u) => !u.pathname.startsWith("/admin/login"));
}

test("restaurant: add a dish, see it on the site with no prices, then delete it", async ({ page, isMobile }) => {
  test.skip(isMobile, "admin flow covered on desktop");
  const name = `E2E ხაჭაპური ${Date.now().toString(36)}`;
  await login(page);

  let item = page.locator("li");
  await page.goto("/admin/content?tab=restaurant");
  const add = page.locator("form").filter({ has: page.locator('input[name="name.ka"]') }).filter({ hasNot: page.locator('input[name="id"]') });
  await add.locator('input[name="name.ka"]').fill(name);
  await add.locator('[name="description.ka"]').fill("ტესტი");
  await add.locator("button:not([type])").click(); // Add (the form's own button; the language tabs are type=button)
  item = page.locator("li").filter({ has: page.locator("summary", { hasText: name }) });
  try {
    await expect(item).toBeVisible();

    await page.goto("/en/restaurant");
    const dish = page.locator("article").filter({ has: page.getByRole("heading", { level: 2, name, exact: true }) });
    await expect(dish).toHaveCount(1);
    await expect(dish.getByText(name)).toHaveCount(1); // a Georgian-only dish shows its Georgian name once, not twice
    await expect(dish.locator("img")).toHaveCount(0);
    expect(await page.locator("main").innerText()).not.toMatch(/₾|\bGEL\b|\blari\b|\d\s*(лари|ლარი)/i);
    await expect(page.locator('footer a[href="/en/restaurant"]')).toBeVisible();
    expect(await (await page.request.get("/sitemap.xml")).text()).toMatch(/\/restaurant<\/loc>/);

    await page.goto("/admin/content?tab=restaurant");
    await item.locator("summary").first().click();
    page.once("dialog", (d) => d.accept());
    await item.locator("form").last().locator("button:not([type])").click(); // Delete
    await expect(item).toHaveCount(0);
    await page.goto("/en/restaurant");
    await expect(page.getByRole("heading", { level: 2, name, exact: true })).toHaveCount(0);
  } finally {
    // leave no test dish behind, even when an assertion above failed
    await page.goto("/admin/content?tab=restaurant");
    if (await item.count()) {
      await item.locator("summary").first().click();
      page.once("dialog", (d) => d.accept());
      await item.locator("form").last().locator("button:not([type])").click();
      await expect(item).toHaveCount(0);
    }
  }
});
