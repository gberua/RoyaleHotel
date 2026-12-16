/** The database side of `npm run dishes:add`: kept apart from the CLI so it can be tested. */
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { PrismaClient } from "../../src/generated/prisma/client";
import type { ProcessedImage } from "../../src/lib/media/process";
import { DISHES, type DishSeed } from "./dishes";

type Options = { update: boolean; processPhoto: (buf: Buffer, name: string) => Promise<ProcessedImage> };

async function photoMediaId(db: PrismaClient, photo: NonNullable<DishSeed["photo"]>, processPhoto: Options["processPhoto"]) {
  const sourceFile = `dishes/${photo.file}`;
  const buf = await readFile(join(process.cwd(), "assets", "dishes", photo.file));
  const checksum = createHash("sha256").update(buf).digest("hex");
  const existing = await db.media.findFirst({ where: { OR: [{ sourceFile }, { checksum }] }, select: { id: true } });
  if (existing) return existing.id;
  const img = await processPhoto(buf, photo.file.replace(/\.\w+$/, ""));
  const row = await db.media.create({
    data: {
      ...img,
      category: "restaurant",
      alt: photo.alt,
      isDemo: true,
      inGallery: false,
      credit: `Photo by ${photo.author}`,
      creditUrl: photo.source,
      license: photo.license,
      sourceFile,
    },
  });
  return row.id;
}

const SEEDED_KEY = "restaurantSeededDishes";

/**
 * Adds the starting dishes that are not there yet. A slug the script has added before is remembered in the
 * `restaurantSeededDishes` setting, so a dish the owner deleted is never re-created. `update` restores name and
 * description only (and a photo only where the dish has none).
 */
export async function addDishes(db: PrismaClient, opts: Options) {
  const row = await db.setting.findUnique({ where: { key: SEEDED_KEY } });
  const seeded = new Set(Array.isArray(row?.value) ? (row.value as unknown[]).filter((x): x is string => typeof x === "string") : []);
  const results: { slug: string; result: "added" | "updated" | "skipped" }[] = [];
  for (const d of DISHES) {
    const existing = await db.dish.findUnique({ where: { slug: d.slug } });
    if (!existing && seeded.has(d.slug)) {
      results.push({ slug: d.slug, result: "skipped" });
    } else if (existing) {
      seeded.add(d.slug);
      if (!opts.update) {
        results.push({ slug: d.slug, result: "skipped" });
        continue;
      }
      const mediaId = !existing.mediaId && d.photo ? await photoMediaId(db, d.photo, opts.processPhoto) : existing.mediaId;
      await db.dish.update({ where: { slug: d.slug }, data: { name: d.name, description: d.description, mediaId } });
      results.push({ slug: d.slug, result: "updated" });
    } else {
      const mediaId = d.photo ? await photoMediaId(db, d.photo, opts.processPhoto) : null;
      const last = await db.dish.aggregate({ _max: { sortOrder: true } });
      await db.dish.create({ data: { slug: d.slug, name: d.name, description: d.description, mediaId, active: true, sortOrder: (last._max.sortOrder ?? -1) + 1 } });
      seeded.add(d.slug);
      results.push({ slug: d.slug, result: "added" });
    }
  }
  const value = [...seeded];
  await db.setting.upsert({ where: { key: SEEDED_KEY }, create: { key: SEEDED_KEY, value }, update: { value } });
  return results;
}
