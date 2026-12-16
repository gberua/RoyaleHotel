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

export async function addDishes(db: PrismaClient, opts: Options) {
  const results: { slug: string; result: "added" | "updated" | "skipped" }[] = [];
  for (const d of DISHES) {
    const mediaId = d.photo ? await photoMediaId(db, d.photo, opts.processPhoto) : null;
    const existing = await db.dish.findUnique({ where: { slug: d.slug } });
    if (!existing) {
      await db.dish.create({ data: { slug: d.slug, name: d.name, description: d.description, mediaId, active: true, sortOrder: await db.dish.count() } });
      results.push({ slug: d.slug, result: "added" });
    } else if (opts.update) {
      await db.dish.update({ where: { slug: d.slug }, data: { name: d.name, description: d.description, mediaId } });
      results.push({ slug: d.slug, result: "updated" });
    } else {
      results.push({ slug: d.slug, result: "skipped" });
    }
  }
  return results;
}
