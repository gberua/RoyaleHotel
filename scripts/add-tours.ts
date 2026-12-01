/**
 * Adds (or updates) the Martvili Canyon, Okatse Canyon and Prometheus Cave tours.
 * Run `npm run photos:real` first so their photos are in the media library.
 * Safe to re-run: tours are matched by slug, new ones go to the end of the list.
 */
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }) });

const tours = [
  {
    slug: "martvili-canyon",
    photos: ["tours/martvili-canyon.png", "tours/martvili-canyon-boat.png", "tours/martvili-canyon-waterfalls.png"],
    title: { ka: "მარტვილის კანიონი", en: "Martvili Canyon", ru: "Мартвильский каньон" },
    summary: {
      ka: "ღრმა კირქვის კანიონი ფირუზისფერი მდინარით, სამეგრელოში, მარტვილის მახლობლად.",
      en: "A deep limestone canyon with a turquoise river in Samegrelo, near the town of Martvili.",
      ru: "Глубокий известняковый каньон с бирюзовой рекой в Самегрело, недалеко от Мартвили.",
    },
    body: {
      ka: "კანიონში ნავით გასეირნება შეიძლება მაღალ, მწვანით დაფარულ კლდეებს შორის. ბილიკები და ხიდები ჩანჩქერებსა და ბუნებრივ აუზებს მიუყვება.",
      en: "Boats take you along the river between high, green-covered cliffs. Paths and bridges lead past waterfalls and natural pools.",
      ru: "По реке можно проплыть на лодке между высокими, покрытыми зеленью скалами. Тропы и мостики ведут мимо водопадов и природных бассейнов.",
    },
  },
  {
    slug: "okatse-canyon",
    photos: ["tours/okatse-canyon-walkway.jpg", "tours/okatse-canyon-06.jpg", "tours/okatse-canyon-05.jpg"],
    title: { ka: "ოკაცეს კანიონი", en: "Okatse Canyon", ru: "Каньон Окаце" },
    summary: {
      ka: "ღრმა კანიონი იმერეთში, ტყით დაფარული ხეობის თავზე კლდეზე დაკიდებული ბილიკით.",
      en: "A deep canyon in Imereti, with a walkway hanging off the cliff above the forested gorge.",
      ru: "Глубокий каньон в Имерети с подвесной тропой на скале над лесистым ущельем.",
    },
    body: {
      ka: "ლითონის ბილიკი კანიონის კიდეს მიუყვება და ხედის მოედნით სრულდება, საიდანაც მდინარე და ხეობა ზემოდან ჩანს. გზა ტყეში გადის და ბევრ კიბეს მოიცავს.",
      en: "The metal walkway follows the edge of the canyon and ends at a viewing platform looking down on the river and gorge. The way there leads through the forest and includes many steps.",
      ru: "Металлическая тропа идёт вдоль края каньона и заканчивается смотровой площадкой с видом сверху на реку и ущелье. Путь проходит через лес, и на нём много ступенек.",
    },
  },
  {
    slug: "prometheus-cave",
    photos: ["tours/prometheus-cave.jpg", "tours/prometheus-cave-kumistavi.jpg", "tours/prometheus-cave-16.jpg"],
    title: { ka: "პრომეთეს მღვიმე", en: "Prometheus Cave", ru: "Пещера Прометея" },
    summary: {
      ka: "საქართველოს ერთ-ერთი უდიდესი მღვიმე, სოფელ კუმისთავში, ქუთაისის მახლობლად.",
      en: "One of Georgia's largest caves, in the village of Kumistavi near Kutaisi.",
      ru: "Одна из крупнейших пещер Грузии, в селе Кумистави недалеко от Кутаиси.",
    },
    body: {
      ka: "ბილიკი რამდენიმე დარბაზს გადის, სადაც სტალაქტიტები, სტალაგმიტები და მიწისქვეშა მდინარეებია. დარბაზები ფერადად არის განათებული.",
      en: "The path leads through several halls with stalactites, stalagmites and underground rivers. The halls are lit in colour.",
      ru: "Тропа проходит через несколько залов со сталактитами, сталагмитами и подземными реками. Залы подсвечены разными цветами.",
    },
  },
];

async function main() {
  for (const t of tours) {
    const media = await db.media.findMany({ where: { sourceFile: { in: t.photos.map((p) => `real/${p}`) } }, select: { id: true, sourceFile: true } });
    const ids = t.photos.map((p) => media.find((m) => m.sourceFile === `real/${p}`)?.id);
    if (ids.some((x) => !x)) throw new Error(`${t.slug}: photos missing from the media library — run npm run photos:real first`);
    const data = { title: t.title, summary: t.summary, body: t.body, mediaId: ids[0]!, photoIds: ids as string[], active: true };
    const existing = await db.tour.findUnique({ where: { slug: t.slug } });
    if (existing) await db.tour.update({ where: { slug: t.slug }, data });
    else await db.tour.create({ data: { ...data, slug: t.slug, sortOrder: await db.tour.count() } });
    console.log(`${existing ? "updated" : "added"}: ${t.title.en}`);
  }
}
main().finally(() => db.$disconnect());
