import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { rootLocale } from "@/i18n/root-locale";
import { Link } from "@/i18n/navigation";
import { getDishes, getMediaByCategory, pageCopy, type Img } from "@/lib/data";
import { preferReal } from "@/lib/prefer-real";
import { tr } from "@/lib/i18n-content";
import { pageMetadata } from "@/lib/seo";
import { PageHero } from "@/components/ui/PageHero";
import { Picture } from "@/components/ui/Picture";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await rootLocale();
  const t = await getTranslations({ locale });
  const copy = await pageCopy("restaurant", locale, t);
  return pageMetadata({ title: copy.metaTitle, description: copy.metaDescription, path: "/restaurant", locale });
}

/** Traditional dishes of the hotel restaurant: names, descriptions and photos only, no prices. */
export default async function RestaurantPage() {
  const locale = await rootLocale();
  const t = await getTranslations({ locale });
  const copy = await pageCopy("restaurant", locale, t);
  const [dishes, hall] = await Promise.all([getDishes(), getMediaByCategory("restaurant", 2)]);
  // photo side alternates over the dishes that have a photo, so a text-only dish does not break the rhythm
  const photoIndex = new Map(dishes.filter((d) => d.image).map((d, i) => [d.slug, i]));
  // CC BY / CC BY-SA photos need a visible credit
  const credited = dishes.flatMap((d) => [d.image, ...d.photos].filter((p): p is Img => !!p && !!p.license?.startsWith("CC")).map((p) => ({ dish: tr(d.name, locale), p })));
  return (
    <>
      <PageHero title={copy.title} intro={copy.intro} image={dishes[0]?.image ?? preferReal(hall[0], hall[1])} locale={locale} />
      <section className="container-x py-12 sm:py-16">
        {dishes.length === 0 ? (
          <p className="rounded-2xl bg-mist p-8 text-ink-700">{t("restaurant.none")}</p>
        ) : (
          <ol className="space-y-16 sm:space-y-24">
            {dishes.map((x) => {
              const name = tr(x.name, locale);
              const description = tr(x.description, locale);
              const ka = x.name.ka?.trim();
              return (
                <li key={x.slug} className="reveal">
                  <article className="grid items-start gap-6 md:grid-cols-2 md:items-stretch md:gap-12">
                    {x.image && (
                      <div className={`relative overflow-hidden rounded-[var(--radius-card)] ${(photoIndex.get(x.slug) ?? 0) % 2 ? "md:order-2" : ""}`}>
                        {/* at least 4:3; grows with the text column so the pictures on both sides end on the same line */}
                        <div className="aspect-[4/3]" aria-hidden />
                        <Picture image={x.image} locale={locale} fill sizes="(min-width:768px) 50vw, 100vw" className="object-cover" />
                      </div>
                    )}
                    <div className={x.image ? "flex flex-col" : "md:col-span-2 md:max-w-3xl"}>
                      <h2 className="text-4xl leading-none sm:text-5xl">{name}</h2>
                      {locale !== "ka" && ka && ka !== name && <p lang="ka" className="mt-2 text-lg text-ink-500">{ka}</p>}
                      {description && <p className="mt-4 whitespace-pre-line text-lg text-ink-700">{description}</p>}
                      {x.photos.length > 0 && (
                        <ul className={`mt-6 grid gap-2 sm:gap-3 md:mt-auto md:pt-6 ${x.photos.length === 1 ? "grid-cols-1" : x.photos.length === 2 ? "grid-cols-2" : "grid-cols-3"}`}>
                          {x.photos.map((p) => (
                            <li key={p.id} className={`relative overflow-hidden rounded-xl ${x.photos.length === 1 ? "aspect-[16/9]" : "aspect-[4/3]"}`}>
                              <Picture image={p} locale={locale} fill sizes={x.photos.length < 3 ? "(min-width:768px) 25vw, 50vw" : "(min-width:768px) 17vw, 33vw"} className="object-cover" />
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </article>
                </li>
              );
            })}
          </ol>
        )}
        {credited.length > 0 && (
          <p className="mt-12 text-xs text-ink-500">
            {t("restaurant.photoCredits")}:{" "}
            {credited.map(({ dish, p }, i) => {
              const text = `${dish} — ${(p.credit ?? "").replace(/^Photo by /, "")}, ${p.license}`;
              return (
                <span key={`${dish}-${p.id}`}>
                  {i > 0 && " · "}
                  {p.creditUrl ? <a href={p.creditUrl} target="_blank" rel="noopener noreferrer" className="hover:underline">{text}</a> : text}
                </span>
              );
            })}
          </p>
        )}
        <div className="mt-16 flex flex-col items-start gap-4 rounded-[var(--radius-card)] bg-mist p-8 sm:flex-row sm:items-center sm:justify-between">
          <p className="max-w-2xl text-ink-700">{t("restaurant.ask")}</p>
          <Link href="/contact" className="btn btn-primary shrink-0">{t("nav.contact")}</Link>
        </div>
      </section>
    </>
  );
}
