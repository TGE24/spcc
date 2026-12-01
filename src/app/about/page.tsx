// About Us: the parish's story, told in the home page's visual language.
//
//   1. Hero: the church photo settling slowly into place under the parish
//      name in Cinzel, with the founding year when it's known.
//   2. Our History: the history text from /admin/history as a pastoral
//      letter (drop-cap lead), beside the founding facts.
//   3. Through the years: the dated milestones (0012) on a gold thread that
//      draws as you scroll (components/about/history-timeline.tsx).
//   4. Archival photos, when any have been added to public/images/about.
//   5. A green band on what parish life asks of us, then the groups
//      register shared with the home page, and a welcome to close.
//
// Photo slots render only when their file exists: a history page with
// "Add public/images/…" boxes in it reads as unfinished.
import type { Metadata } from "next";
import { createPublicClient as createClient } from "@/lib/supabase/public";
import { safeQuery } from "@/lib/supabase/safe-query";
import type { Organization, ParishHistory, ParishMilestone } from "@/types/database";
import { SiteFooter } from "@/components/site-footer";
import { Reveal } from "@/components/reveal";
import { HistoryTimeline, type TimelineItem } from "@/components/about/history-timeline";
import { CommunityCards } from "@/components/about/community-cards";
import { PageHero } from "@/components/page/page-hero";
import { Ornament } from "@/components/page/ornament";
import { WelcomeClose } from "@/components/page/welcome-close";
import { photoSlot as photo } from "@/lib/photos";
import { formatDayLong } from "@/lib/time";

// Cached, rebuilt in the background at most every 5 minutes, and straight
// away when staff save a change (revalidatePath in the admin actions).
export const revalidate = 300;

const DEFAULT_HISTORY = [
	"Our parish was founded with a deep desire to create a place of worship and community for God's people.",
	"Over the years, we have grown in faith and numbers, expanding our ministries, strengthening our outreach, and building a strong spiritual foundation for future generations.",
	"Today, we continue to uphold the values and traditions that have shaped our journey, while embracing new ways to serve and connect with our community.",
];

const MISSION_POINTS = [
	{ title: "Grow in faith", body: "Through prayer, teachings, and the sacraments." },
	{ title: "Build meaningful relationships", body: "Within a loving and supportive community." },
	{ title: "Serve others", body: "Through outreach and acts of compassion." },
	{ title: "Participate actively", body: "In church programs and activities." },
];

const ARCHIVE_SLOTS = [1, 2, 3, 4].map((n) => `about/history-gallery-${n}`);

export const metadata: Metadata = {
	title: "About Us",
	description:
		"The story of St. Patrick's Catholic Church, Basorun: our history, the milestones that shaped the parish, and the community that makes up parish life.",
	alternates: { canonical: "/about" },
};

export default async function AboutPage() {
	const supabase = await createClient();
	const [history, milestones, organizations] = await Promise.all([
		safeQuery(supabase.from("parish_history").select("*").limit(1).maybeSingle<ParishHistory>()),
		safeQuery(
			supabase
				.from("parish_milestones")
				.select("*")
				.order("year", { ascending: true })
				.order("created_at", { ascending: true })
				.returns<ParishMilestone[]>(),
		),
		safeQuery(supabase.from("organizations").select("id, name, meeting_schedule, image_url").order("name").returns<Organization[]>()),
	]);

	const historyParagraphs = history?.content?.trim()
		? history.content.split("\n").map((p) => p.trim()).filter(Boolean)
		: DEFAULT_HISTORY;
	const [lead, ...rest] = historyParagraphs;
	const foundingYear = history?.founding_date ? history.founding_date.slice(0, 4) : null;

	// The timeline: saved milestones; or, before any exist, the founding
	// itself when its date is known. A closing "today" stop ends the thread.
	const stops: TimelineItem[] = (milestones ?? []).map((m) => ({
		id: m.id,
		year: String(m.year),
		title: m.title,
		body: m.body,
		imageUrl: m.image_url,
	}));
	if (stops.length === 0 && history?.founding_date) {
		stops.push({
			id: "founded",
			year: foundingYear!,
			title: "The parish is founded",
			body: history.founding_priest ? `Under ${history.founding_priest}.` : null,
		});
	}
	if (stops.length > 0) {
		stops.push({
			id: "today",
			year: "Today",
			title: "Our story continues",
			body: "Every Mass, baptism and gathering adds to it. Come and be part of the next chapter.",
			closing: true,
		});
	}

	const heroPhoto = photo("about/hero");
	const historyPhoto = photo("about/history");
	const communityPhoto = photo("about/community");
	const archive = ARCHIVE_SLOTS.map(photo).filter((src): src is string => Boolean(src));

	return (
		<main className="flex-1">
			{/* 1 · Hero */}
			<PageHero
				tall
				title="About Our Parish"
				photo={heroPhoto}
				scrollTo="story"
				scrollLabel="Read our story"
				subtitle="A welcoming Catholic community in Basorun, Ibadan, dedicated to worship, service and spiritual growth, where everyone is invited to belong."
			>
				{foundingYear && (
					<p className="mt-5 font-display text-sm tracking-[0.18em] text-sp-gold-light">
						Serving Basorun since {foundingYear}
					</p>
				)}
			</PageHero>

			{/* 2 · Our History */}
			<section id="story" className="max-w-360 mx-auto scroll-mt-20 px-6 py-20 md:px-25 md:py-28">
				<div className="mx-auto grid max-w-6xl gap-12 lg:grid-cols-[minmax(0,4fr)_minmax(0,7fr)] lg:gap-20">
					<Reveal className="lg:pt-2">
						<h2 className="font-display text-3xl leading-tight font-semibold text-sp-green md:text-5xl">
							Our History
						</h2>
						<span aria-hidden className="mt-6 block h-0.5 w-14 bg-sp-gold" />
						{(history?.founding_date || history?.founding_priest) && (
							<dl className="mt-10 divide-y divide-sp-gold/30 border-y border-sp-gold/30">
								{history.founding_date && (
									<div className="py-4">
										<dt className="text-sm text-sp-muted">Founded</dt>
										<dd className="mt-1 font-display text-xl text-sp-green">
											{formatDayLong(history.founding_date)}
										</dd>
									</div>
								)}
								{history.founding_priest && (
									<div className="py-4">
										<dt className="text-sm text-sp-muted">Founding priest</dt>
										<dd className="mt-1 font-display text-xl text-sp-green">{history.founding_priest}</dd>
									</div>
								)}
							</dl>
						)}
					</Reveal>

					<Reveal delay={120}>
						<p className="text-xl leading-relaxed font-medium text-pretty text-sp-green first-letter:float-left first-letter:mt-1 first-letter:mr-2 first-letter:font-display first-letter:font-bold first-letter:text-[4.25rem] first-letter:leading-[0.8] first-letter:text-sp-gold-text md:text-2xl md:leading-relaxed">
							{lead}
						</p>
						{rest.length > 0 && (
							<div className="mt-6 space-y-5 text-lg leading-relaxed text-pretty text-sp-muted">
								{rest.map((p, i) => (
									<p key={i}>{p}</p>
								))}
							</div>
						)}
					</Reveal>
				</div>

				{historyPhoto && (
					<Reveal delay={160} className="mx-auto mt-16 max-w-6xl overflow-hidden rounded-3xl shadow-xl shadow-black/10">
						{/* eslint-disable-next-line @next/next/no-img-element */}
						<img src={historyPhoto} alt="Inside St. Patrick's Catholic Church, Basorun" className="aspect-[16/7] w-full object-cover" />
					</Reveal>
				)}
			</section>

			{/* 3 · Through the years */}
			{stops.length > 0 && (
				<section className="max-w-360 mx-auto band px-6 py-20 md:px-25 md:py-28" aria-labelledby="timeline-title">
					<Reveal className="mx-auto mb-16 max-w-2xl text-center md:mb-24">
						<h2 id="timeline-title" className="font-display text-3xl font-semibold text-sp-green md:text-5xl">
							Through the Years
						</h2>
						<Ornament className="mt-6 justify-center text-sp-gold" />
					</Reveal>
					<HistoryTimeline items={stops} />
				</section>
			)}

			{/* 4 · From the archive */}
			{archive.length > 0 && (
				<section className="max-w-360 mx-auto px-6 py-20 md:px-25">
					<Reveal>
						<h2 className="font-display text-3xl font-semibold text-sp-green md:text-4xl">From the Archive</h2>
					</Reveal>
					<ul className="mt-10 grid grid-cols-2 gap-4 md:grid-cols-4">
						{archive.map((src, i) => (
							<li key={src}>
								<Reveal delay={i * 90} className="group overflow-hidden rounded-2xl">
									{/* eslint-disable-next-line @next/next/no-img-element */}
									<img
										src={src}
										alt={`Archival photo ${i + 1} of the parish`}
										className="aspect-square w-full object-cover sepia-[0.25] transition-[filter,transform] duration-700 ease-out group-hover:scale-105 group-hover:sepia-0"
									/>
								</Reveal>
							</li>
						))}
					</ul>
				</section>
			)}

			{/* 5 · Parish life */}
			<section className="band-green max-w-360 mx-auto px-6 py-20 md:px-25 md:py-28">
				<div className={`grid items-center gap-14 ${communityPhoto ? "lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-20" : ""}`}>
					<div>
						<Reveal className="max-w-2xl">
							<h2 className="font-display text-3xl leading-tight font-semibold text-balance text-sp-parchment md:text-5xl">
								More than a place of worship. A family.
							</h2>
							<p className="mt-5 text-lg leading-relaxed text-sp-sage/85 md:text-xl">
								Through our groups, ministries and organizations, every member can find connection and
								purpose in the life of the church. We encourage one another to:
							</p>
						</Reveal>
						<ul className={`mt-12 grid border-t border-sp-gold/30 sm:grid-cols-2 ${communityPhoto ? "" : "lg:grid-cols-4"}`}>
							{MISSION_POINTS.map((point, i) => (
								<li key={point.title} className="border-b border-sp-gold/30 py-7 sm:pr-8">
									<Reveal delay={i * 110}>
										<h3 className="font-display text-xl font-semibold text-sp-gold-light md:text-2xl">{point.title}</h3>
										<p className="mt-2 leading-relaxed text-sp-parchment/85">{point.body}</p>
									</Reveal>
								</li>
							))}
						</ul>
					</div>
					{communityPhoto && (
						<Reveal delay={160} className="overflow-hidden rounded-3xl shadow-2xl shadow-black/30 ring-1 ring-sp-gold/25">
							{/* eslint-disable-next-line @next/next/no-img-element */}
							<img src={communityPhoto} alt="Parishioners of St. Patrick's together" className="aspect-4/5 w-full object-cover" />
						</Reveal>
					)}
				</div>
			</section>

			{/* 6 · Groups as picture cards */}
			<CommunityCards groups={organizations} />

			{/* 7 · Welcome */}
			<WelcomeClose />

			<SiteFooter />
		</main>
	);
}
