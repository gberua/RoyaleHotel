import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { rootLocale } from "@/i18n/root-locale";
import { LOCALE_REGISTRY } from "@/i18n/locales";
import { getMediaByCategory, getMemories, pageCopy } from "@/lib/data";
import { longDate } from "@/lib/booking/dates";
import { preferReal } from "@/lib/prefer-real";
import { tr } from "@/lib/i18n-content";
import { pageMetadata } from "@/lib/seo";
import { PageHero } from "@/components/ui/PageHero";
import { PhotoGrid } from "@/components/ui/PhotoGrid";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await rootLocale();
  const t = await getTranslations({ locale });
  const copy = await pageCopy("memories", locale, t);
  return pageMetadata({ title: copy.metaTitle, description: copy.metaDescription, path: "/memories", locale });
}

/** Events held at the hotel (weddings, concerts, celebrations …), newest first, each with its photos. */
export default async function MemoriesPage() {
  const locale = await rootLocale();
  const t = await getTranslations({ locale });
  const copy = await pageCopy("memories", locale, t);
  const [memories, lobby] = await Promise.all([getMemories(), getMediaByCategory("lobby", 2)]);
  const cover = memories.find((m) => m.photos.length)?.photos[0] ?? preferReal(lobby[0], lobby[1]);
  return (
    <>
      <PageHero title={copy.title} intro={copy.intro} image={cover} locale={locale} />
      <section className="container-x py-12 sm:py-16">
        {memories.length === 0 ? (
          <p className="rounded-2xl bg-mist p-8 text-ink-700">{t("memories.none")}</p>
        ) : (
          <ol className="space-y-16 sm:space-y-24">
            {memories.map((m) => {
              const title = tr(m.title, locale);
              const description = tr(m.description, locale);
              return (
                <li key={m.id} className="reveal">
                  <article>
                    <header className="grid gap-4 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] md:gap-12">
                      <div>
                        <time dateTime={m.eventDate} className="text-sm font-semibold uppercase tracking-[0.14em] text-sea-700">
                          {longDate(m.eventDate, LOCALE_REGISTRY[locale].intl)}
                        </time>
                        <h2 className="mt-2 text-4xl leading-none sm:text-5xl">{title}</h2>
                      </div>
                      {description && <p className="whitespace-pre-line text-lg text-ink-700 md:pt-7">{description}</p>}
                    </header>
                    {m.photos.length > 0 && (
                      <div className="mt-8">
                        <PhotoGrid
                          categories={[]}
                          photos={m.photos.map((p) => ({ id: p.id, src: p.url, width: p.width, height: p.height, alt: tr(p.alt, locale) || title, blur: p.blurDataUrl, category: p.category }))}
                        />
                      </div>
                    )}
                  </article>
                </li>
              );
            })}
          </ol>
        )}
      </section>
    </>
  );
}
