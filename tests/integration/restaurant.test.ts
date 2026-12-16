/** Restaurant dishes (showing the food only): admin actions and the public loader against the PostgreSQL test database. */
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";

const session = vi.hoisted(() => ({ user: null as null | { id: string; name: string; email: string; role: string; adminLocale: string } }));
vi.mock("@/lib/admin-auth", () => ({ currentStaff: async () => session.user, requirePermission: async () => session.user }));
vi.mock("next/cache", () => ({ updateTag: () => {}, revalidatePath: () => {}, revalidateTag: () => {}, cacheLife: () => {}, cacheTag: () => {} }));
vi.mock("next/headers", () => ({
  headers: async () => new Headers({ "x-forwarded-for": "203.0.113.9" }),
  cookies: async () => ({ get: () => undefined, set: () => {} }),
  draftMode: async () => ({ isEnabled: false, enable: () => {}, disable: () => {} }),
}));

import { db } from "@/lib/db";
import { getDishes } from "@/lib/data";
import { deleteDish, orderDishes, saveDish } from "@/app/admin/content/actions";
import { deleteMedia } from "@/app/admin/media/actions";

const form = (o: Record<string, string | string[]>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(o)) for (const x of [v].flat()) f.append(k, x);
  return f;
};
const media: string[] = [];
const as = async (role: string) => {
  const u = await db.user.create({ data: { email: `${role.toLowerCase()}@dishes.local`, name: role, role: role as never, passwordHash: "x", adminLocale: "en" } });
  session.user = { id: u.id, name: u.name, email: u.email, role, adminLocale: "en" };
};

beforeEach(async () => {
  await db.$executeRawUnsafe(`TRUNCATE "Dish","Media","ActivityLog","User","Setting" CASCADE`);
  media.length = 0;
  for (let i = 0; i < 3; i++) media.push((await db.media.create({ data: { url: `/media/dish-test-${i}.webp`, width: 8, height: 8 } })).id);
});
afterAll(() => db.$disconnect());

describe("restaurant dishes", () => {
  it("a manager adds dishes with photos; only published dishes are shown, in order", async () => {
    await as("MANAGER");
    expect((await saveDish({ ok: true }, form({ "name.en": "Adjarian khachapuri", "name.ka": "აჭარული ხაჭაპური", "description.en": "Bread boat with cheese, egg and butter", mediaId: media[0], photoIds: [media[0], media[1], media[1], media[2]], active: "on" }))).ok).toBe(true);
    expect((await saveDish({ ok: true }, form({ "name.ka": "ხინკალი", "description.ka": "ხინკალი" }))).ok).toBe(true);
    expect((await saveDish({ ok: true }, form({ "name.en": "Pkhali", "description.en": "Vegetable and walnut pâté", active: "on" }))).ok).toBe(true);

    const rows = await db.dish.findMany({ orderBy: { sortOrder: "asc" } });
    expect(rows.map((r) => [r.slug, r.active, r.sortOrder])).toEqual([["adjarian-khachapuri", true, 0], [rows[1].slug, false, 1], ["pkhali", true, 2]]);
    // the main photo is not repeated among the extra photos, and duplicates are dropped
    expect(rows[0].photoIds).toEqual([media[1], media[2]]);

    await orderDishes({ ok: true }, form({ order: [rows[2].id, rows[0].id, rows[1].id].join(",") }));
    const shown = await getDishes();
    expect(shown.map((x) => x.slug)).toEqual(["pkhali", "adjarian-khachapuri"]);
    expect([shown[1].image?.id, shown[1].photos.map((p) => p.id), shown[1].name.ka]).toEqual([media[0], [media[1], media[2]], "აჭარული ხაჭაპური"]);
    expect([shown[0].image, shown[0].photos]).toEqual([null, []]);

    expect((await deleteDish({ ok: true }, form({ id: rows[2].id }))).ok).toBe(true);
    expect(await db.dish.count()).toBe(2);
  });

  it("editing a dish changes its text, keeps the slug and is logged", async () => {
    await as("MANAGER");
    await saveDish({ ok: true }, form({ "name.en": "Pkhali", "description.en": "Vegetable pâté", active: "on" }));
    const before = await db.dish.findFirstOrThrow();
    expect((await saveDish({ ok: true }, form({ id: before.id, "name.en": "Spinach pkhali", "description.en": "Spinach and walnut pâté", active: "on" }))).ok).toBe(true);
    const after = await db.dish.findUniqueOrThrow({ where: { id: before.id } });
    expect([after.slug, (after.name as { en: string }).en, (after.description as { en: string }).en]).toEqual(["pkhali", "Spinach pkhali", "Spinach and walnut pâté"]);
    expect(await db.dish.count()).toBe(1);
    expect(await db.activityLog.count({ where: { action: "dish.update", entityId: before.id } })).toBe(1);
  });

  it("needs a name and a description, and the content permission", async () => {
    await as("MANAGER");
    expect((await saveDish({ ok: true }, form({ "description.en": "No name" }))).ok).toBe(false);
    expect((await saveDish({ ok: true }, form({ "name.en": "No description" }))).ok).toBe(false);
    await as("HOUSEKEEPING");
    expect(await saveDish({ ok: true }, form({ "name.en": "X", "description.en": "Y" }))).toMatchObject({ ok: false, error: "forbidden" });
    expect(await db.dish.count()).toBe(0);
  });

  it("a photo used by a dish is not deleted silently; forcing removes it from the dish", async () => {
    await as("MANAGER");
    await saveDish({ ok: true }, form({ "name.en": "Khinkali", "description.en": "Dumplings", mediaId: media[0], photoIds: [media[1], media[2]], active: "on" }));
    expect(await deleteMedia({ ok: true }, form({ id: media[1] }))).toMatchObject({ ok: false, error: "in_use" });
    expect((await deleteMedia({ ok: true }, form({ id: media[1], force: "1" }))).ok).toBe(true);
    expect((await deleteMedia({ ok: true }, form({ id: media[0], force: "1" }))).ok).toBe(true);
    const dish = await db.dish.findFirstOrThrow();
    expect([dish.mediaId, dish.photoIds]).toEqual([null, [media[2]]]);
  });

  it("stores no price", () => {
    const fields = "fields" in db.dish ? Object.keys((db.dish as unknown as { fields: object }).fields) : [];
    expect(fields.length).toBeGreaterThan(0);
    expect(fields.filter((k) => /price|cost|amount/i.test(k))).toEqual([]);
  });
});
