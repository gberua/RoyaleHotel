/** addDishes: the starting dishes and their credited photos, against the PostgreSQL test database. */
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import type { ProcessedImage } from "@/lib/media/process";
import { addDishes } from "../../scripts/lib/add-dishes";

let n = 0;
const processPhoto = async (): Promise<ProcessedImage> => {
  n++;
  return { url: `/media/dishes/x-${n}.webp`, avifUrl: `/media/dishes/x-${n}.avif`, width: 8, height: 8, blurDataUrl: "data:,", dominantColor: "#888888", checksum: `fake-checksum-${n}` };
};

beforeEach(async () => {
  n = 0;
  await db.$executeRawUnsafe(`TRUNCATE "Dish","Media","ActivityLog","User","Setting" CASCADE`);
});
afterAll(() => db.$disconnect());

describe("addDishes", () => {
  it("adds ten dishes with nine credited demo photos, then skips them, and updates on request", async () => {
    const first = await addDishes(db, { update: false, processPhoto });
    expect(first).toHaveLength(10);
    expect(first.every((r) => r.result === "added")).toBe(true);
    expect(await db.dish.count()).toBe(10);
    const media = await db.media.findMany();
    expect(media).toHaveLength(9);
    expect(media.every((m) => m.isDemo && m.category === "restaurant" && !m.inGallery && m.credit?.startsWith("Photo by ") && m.creditUrl && m.license && m.sourceFile?.startsWith("dishes/"))).toBe(true);
    const dishes = await db.dish.findMany({ orderBy: { sortOrder: "asc" } });
    expect(dishes.map((d) => d.sortOrder)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
    expect(dishes.every((d) => d.active)).toBe(true);
    expect(dishes.find((d) => d.slug === "borano")?.mediaId).toBeNull();
    expect(dishes.filter((d) => d.mediaId).length).toBe(9);

    const original = dishes[1].name;
    await db.dish.update({ where: { slug: "khinkali" }, data: { name: { ka: "x", en: "Renamed", ru: "x" } } });
    const second = await addDishes(db, { update: false, processPhoto });
    expect(second.every((r) => r.result === "skipped")).toBe(true);
    expect(await db.dish.count()).toBe(10);
    expect(await db.media.count()).toBe(9);
    expect((await db.dish.findUniqueOrThrow({ where: { slug: "khinkali" } })).name).toEqual({ ka: "x", en: "Renamed", ru: "x" });

    const third = await addDishes(db, { update: true, processPhoto });
    expect(third.every((r) => r.result === "updated")).toBe(true);
    expect((await db.dish.findUniqueOrThrow({ where: { slug: "khinkali" } })).name).toEqual(original);
    expect(await db.media.count()).toBe(9);
  });

  it("never re-adds a dish that was deleted, not even with update", async () => {
    await addDishes(db, { update: false, processPhoto });
    await db.dish.delete({ where: { slug: "mtsvadi" } });
    const again = await addDishes(db, { update: false, processPhoto });
    expect(again.find((r) => r.slug === "mtsvadi")?.result).toBe("skipped");
    const forced = await addDishes(db, { update: true, processPhoto });
    expect(forced.find((r) => r.slug === "mtsvadi")?.result).toBe("skipped");
    expect(await db.dish.findUnique({ where: { slug: "mtsvadi" } })).toBeNull();
    expect(await db.dish.count()).toBe(9);
  });

  it("update restores text but keeps a photo the owner chose", async () => {
    await addDishes(db, { update: false, processPhoto });
    const other = await db.media.create({ data: { url: "/media/own.webp", width: 8, height: 8 } });
    await db.dish.update({ where: { slug: "khinkali" }, data: { mediaId: other.id, name: { ka: "x", en: "Mine", ru: "x" } } });
    await addDishes(db, { update: true, processPhoto });
    const d = await db.dish.findUniqueOrThrow({ where: { slug: "khinkali" } });
    expect(d.mediaId).toBe(other.id);
    expect((d.name as { en: string }).en).toBe("Khinkali");
  });

  it("appends a new starting dish after every existing dish", async () => {
    await addDishes(db, { update: false, processPhoto });
    await db.dish.delete({ where: { slug: "khinkali" } });
    const row = await db.setting.findUniqueOrThrow({ where: { key: "restaurantSeededDishes" } });
    await db.setting.update({ where: { key: "restaurantSeededDishes" }, data: { value: (row.value as string[]).filter((s) => s !== "khinkali") } });
    const max = (await db.dish.aggregate({ _max: { sortOrder: true } }))._max.sortOrder!;
    const r = await addDishes(db, { update: false, processPhoto });
    expect(r.find((x) => x.slug === "khinkali")?.result).toBe("added");
    expect((await db.dish.findUniqueOrThrow({ where: { slug: "khinkali" } })).sortOrder).toBe(max + 1);
  });

  it("a plain re-run creates no media, even after a stock photo was deleted from the library", async () => {
    await addDishes(db, { update: false, processPhoto });
    await db.dish.update({ where: { slug: "pkhali" }, data: { mediaId: null } });
    await db.media.deleteMany({ where: { sourceFile: "dishes/pkhali.jpg" } });
    const before = await db.media.count();
    await addDishes(db, { update: false, processPhoto });
    expect(await db.media.count()).toBe(before);
  });
});
