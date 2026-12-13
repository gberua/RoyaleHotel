/** Memories (events held at the hotel, with photos): admin actions and the public loader against the PostgreSQL test database. */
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
import { getMemories } from "@/lib/data";
import { deleteMemory, saveMemory } from "@/app/admin/content/actions";
import { deleteMedia } from "@/app/admin/media/actions";

const form = (o: Record<string, string | string[]>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(o)) for (const x of [v].flat()) f.append(k, x);
  return f;
};
const media: string[] = [];
const as = async (role: string) => {
  const u = await db.user.create({ data: { email: `${role.toLowerCase()}@memories.local`, name: role, role: role as never, passwordHash: "x", adminLocale: "en" } });
  session.user = { id: u.id, name: u.name, email: u.email, role, adminLocale: "en" };
};

beforeEach(async () => {
  await db.$executeRawUnsafe(`TRUNCATE "Memory","MemoryPhoto","Media","ActivityLog","User","Setting" CASCADE`);
  media.length = 0;
  for (let i = 0; i < 3; i++) media.push((await db.media.create({ data: { url: `/media/memory-test-${i}.webp`, width: 8, height: 8 } })).id);
});
afterAll(() => db.$disconnect());

describe("memories", () => {
  it("a manager adds events with photos; only published ones are shown, newest first, photos in the chosen order", async () => {
    await as("MANAGER");
    expect((await saveMemory({ ok: true }, form({ "title.en": "Summer wedding", "description.en": "Nino and Giorgi", eventDate: "2027-07-10", photoIds: [media[2], media[0], media[2]], active: "on" }))).ok).toBe(true);
    expect((await saveMemory({ ok: true }, form({ "title.en": "New Year's Eve", eventDate: "2027-12-31", active: "on" }))).ok).toBe(true);
    expect((await saveMemory({ ok: true }, form({ "title.ka": "კონცერტი", eventDate: "2028-01-05" }))).ok).toBe(true);

    const shown = await getMemories();
    expect(shown.map((x) => [x.title.en, x.eventDate])).toEqual([["New Year's Eve", "2027-12-31"], ["Summer wedding", "2027-07-10"]]);
    // duplicates are dropped and the order is kept
    expect(shown[1].photos.map((p) => p.id)).toEqual([media[2], media[0]]);
    expect([shown[1].description.en, shown[0].description.en ?? "", shown[0].photos]).toEqual(["Nino and Giorgi", "", []]);

    // editing replaces the photos
    const wedding = await db.memory.findFirstOrThrow({ where: { eventDate: new Date("2027-07-10") } });
    expect((await saveMemory({ ok: true }, form({ id: wedding.id, "title.en": "Summer wedding", eventDate: "2027-07-10", photoIds: [media[1]], active: "on" }))).ok).toBe(true);
    expect((await getMemories())[1].photos.map((p) => p.id)).toEqual([media[1]]);
    expect(await db.memoryPhoto.count({ where: { memoryId: wedding.id } })).toBe(1);

    expect((await deleteMemory({ ok: true }, form({ id: wedding.id }))).ok).toBe(true);
    expect([await db.memory.count(), await db.memoryPhoto.count(), await db.media.count()]).toEqual([2, 0, 3]);
  });

  it("needs a title, a valid date and the content permission", async () => {
    await as("MANAGER");
    expect((await saveMemory({ ok: true }, form({ eventDate: "2027-07-10" }))).ok).toBe(false);
    expect((await saveMemory({ ok: true }, form({ "title.en": "No date" }))).ok).toBe(false);
    expect((await saveMemory({ ok: true }, form({ "title.en": "Bad date", eventDate: "2027-13-45" }))).ok).toBe(false);
    await as("HOUSEKEEPING");
    expect(await saveMemory({ ok: true }, form({ "title.en": "X", eventDate: "2027-07-10" }))).toMatchObject({ ok: false, error: "forbidden" });
    expect(await db.memory.count()).toBe(0);
  });

  it("a photo used by an event is not deleted silently; forcing removes it from the event", async () => {
    await as("MANAGER");
    await saveMemory({ ok: true }, form({ "title.en": "Concert", eventDate: "2027-08-01", photoIds: [media[0], media[1]], active: "on" }));
    expect(await deleteMedia({ ok: true }, form({ id: media[0] }))).toMatchObject({ ok: false, error: "in_use" });
    expect((await deleteMedia({ ok: true }, form({ id: media[0], force: "1" }))).ok).toBe(true);
    expect((await getMemories())[0].photos.map((p) => p.id)).toEqual([media[1]]);
  });
});
