/**
 * Adds the ten starting dishes of the Restaurant page, with their credited photos from assets/dishes/.
 * Safe to re-run: dishes are matched by slug, a dish that exists is left alone, and a dish you deleted is
 * never re-added (the slugs added so far are remembered). It never overwrites your edits.
 * `npm run dishes:add -- --update` restores the starting name and description of existing dishes (a photo only where a dish has none).
 */
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { processImage } from "../src/lib/media/process";
import { addDishes } from "./lib/add-dishes";
import { DISHES } from "./lib/dishes";
import { storageProblem } from "./lib/photo-catalog";

async function main() {
  const blocked = storageProblem(process.env.DATABASE_URL, process.env.STORAGE_DRIVER);
  if (blocked) { console.error(blocked); process.exitCode = 1; return; }
  const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }) });
  try {
    const results = await addDishes(db, { update: process.argv.includes("--update"), processPhoto: (b, n) => processImage(b, n, "dishes") });
    for (const r of results) console.log(`${r.result}: ${DISHES.find((d) => d.slug === r.slug)!.name.en}`);
    console.log("Note: the running site caches content — restart `npm run dev` locally, or on the live site save anything under Admin → Website content, to refresh the pages.");
  } catch (e) {
    console.error((e as Error).message);
    process.exitCode = 1;
  } finally {
    await db.$disconnect();
  }
}
main();
