/**
 * Adds the ten starting dishes of the Restaurant page, with their credited photos from assets/dishes/.
 * Safe to re-run: dishes are matched by slug and existing ones are left alone.
 * `npm run dishes:add -- --update` overwrites name, description and photo of existing dishes.
 */
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { processImage } from "../src/lib/media/process";
import { addDishes } from "./lib/add-dishes";
import { DISHES } from "./lib/dishes";

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }) });

async function main() {
  const results = await addDishes(db, { update: process.argv.includes("--update"), processPhoto: (b, n) => processImage(b, n, "dishes") });
  for (const r of results) console.log(`${r.result}: ${DISHES.find((d) => d.slug === r.slug)!.name.en}`);
}
main().finally(() => db.$disconnect());
