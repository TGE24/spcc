// Events: every event, split in two.
//
// - Upcoming (today onward, soonest first): typographic cards with an RSVP
//   dialog. Upcoming events have no detail page.
// - Past (newest first, grouped by year): photo-led poster cards linking to
//   /events/[id], which shows the recap and photo gallery.
//
// Cards are shared with the Home page (src/components/event-cards.tsx).
// Photos are embedded in the one query (event_photos → events FK) for each
// past event's cover fallback and photo count.
import type { Metadata } from "next";
import { createPublicClient as createClient } from "@/lib/supabase/public";
import { safeQuery } from "@/lib/supabase/safe-query";
import type { ChurchEvent } from "@/types/database";
import { SiteFooter } from "@/components/site-footer";
import { PageHero } from "@/components/page/page-hero";
import { WelcomeClose } from "@/components/page/welcome-close";
import { Reveal } from "@/components/reveal";
import { PastEventCard, UpcomingEventCard } from "@/components/event-cards";
import { eventCoverSrc, isPastEvent } from "@/lib/events";

// Cached, rebuilt in the background at most every 5 minutes, and straight
// away when staff save a change (revalidatePath in the admin actions).
export const revalidate = 300;

type EventWithPhotos = ChurchEvent & {
  event_photos: { image_url: string; created_at: string }[];
};

export const metadata: Metadata = {
  title: "Events",
  description:
    "Upcoming retreats, feast celebrations, and youth programs at Saint Patrick Parish, plus photos and highlights from past events.",
  alternates: { canonical: "/events" },
};

export default async function EventsPage() {
  const supabase = await createClient();
  const events =
    (await safeQuery(
      supabase
        .from("events")
        .select("*, event_photos(image_url, created_at)")
        .order("event_date", { ascending: true })
        .returns<EventWithPhotos[]>()
    )) ?? [];

  const upcoming = events.filter((e) => !isPastEvent(e));
  const past = events.filter(isPastEvent).reverse();

  // Group past events by year, newest year first (past is already sorted
  // newest-first, so insertion order is the display order).
  const pastByYear = new Map<number, EventWithPhotos[]>();
  for (const event of past) {
    const year = Number(event.event_date.slice(0, 4));
    pastByYear.set(year, [...(pastByYear.get(year) ?? []), event]);
  }

  return (
    <main className="flex-1">
      <PageHero
        title="Parish Events"
        slot="events/hero"
        subtitle="Join us for what’s coming up, and look back on the moments we’ve shared."
      >
        <nav aria-label="Event sections" className="mt-9 inline-flex rounded-full border border-sp-parchment/20 bg-black/20 p-1 backdrop-blur-md">
          <a href="#upcoming" className="rounded-full px-5 py-2 text-sm font-medium text-sp-parchment transition hover:bg-sp-parchment hover:text-sp-green">
            Upcoming <span className="tabular-nums opacity-70">{upcoming.length}</span>
          </a>
          <a href="#past" className="rounded-full px-5 py-2 text-sm font-medium text-sp-parchment transition hover:bg-sp-parchment hover:text-sp-green">
            Past <span className="tabular-nums opacity-70">{past.length}</span>
          </a>
        </nav>
      </PageHero>

      {/* Upcoming */}
      <section id="upcoming" className="max-w-360 mx-auto scroll-mt-24 px-6 py-20 md:px-25">
        <Reveal className="max-w-2xl">
          <h2 className="font-display text-3xl font-semibold text-sp-green md:text-5xl">Coming Up</h2>
          <p className="mt-4 text-lg text-sp-muted md:text-xl">
            Everyone is welcome. RSVP so we can prepare to receive you.
          </p>
        </Reveal>

        {upcoming.length > 0 ? (
          <ul className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {upcoming.map((event, i) => (
              <li key={event.id} className="h-full">
                <Reveal delay={Math.min(i, 5) * 80} className="h-full">
                  <UpcomingEventCard event={event} featured={i === 0} />
                </Reveal>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-12 border-y border-sp-gold/40 py-8 text-lg text-sp-muted">
            Nothing on the calendar just yet. Check back soon, or follow us on social media for updates.
          </p>
        )}
      </section>

      {/* Past */}
      <section id="past" className="max-w-360 mx-auto scroll-mt-24 band px-6 py-20 md:px-25">
        <Reveal className="max-w-2xl">
          <h2 className="font-display text-3xl font-semibold text-sp-green md:text-5xl">Past Events</h2>
          <p className="mt-4 text-lg text-sp-muted md:text-xl">
            Photos and highlights from the gatherings that shaped our parish year.
          </p>
        </Reveal>

        {past.length > 0 ? (
          <div className="mt-12 space-y-16">
            {[...pastByYear].map(([year, yearEvents]) => (
              <div key={year}>
                {pastByYear.size > 1 && (
                  <div className="mb-8 flex items-center gap-5">
                    <h3 className="font-display text-4xl font-bold text-sp-gold-text tabular-nums">{year}</h3>
                    <span className="h-px flex-1 bg-sp-gold/40" />
                  </div>
                )}
                <ul className="grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
                  {yearEvents.map((event, i) => (
                    <li key={event.id}>
                      <Reveal delay={Math.min(i, 5) * 80}>
                        <PastEventCard
                          event={event}
                          coverSrc={eventCoverSrc(
                            event,
                            [...event.event_photos]
                              .sort((a, b) => a.created_at.localeCompare(b.created_at))
                              .map((p) => p.image_url)
                          )}
                          photoCount={event.event_photos.length}
                        />
                      </Reveal>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        ) : (
          <p className="mt-12 text-lg text-sp-muted">
            Once an event has taken place, its photos and highlights will appear here.
          </p>
        )}
      </section>

      <WelcomeClose primary={{ href: "/mass-schedule", label: "View Mass Schedule" }} secondary={{ href: "/organizations", label: "Join a group" }} />

      <SiteFooter />
    </main>
  );
}
