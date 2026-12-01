// Mass Schedule: data-driven from mass_schedule so it never drifts from
// what staff enter in /admin/mass-schedule. Set as a timetable in the home
// page's language: the times in Cinzel gold, each Mass named, then the
// special celebrations on a St. Patrick Green band.
import type { Metadata } from "next";
import { createPublicClient as createClient } from "@/lib/supabase/public";
import { safeQuery } from "@/lib/supabase/safe-query";
import type { MassSchedule } from "@/types/database";
import { SiteFooter } from "@/components/site-footer";
import { Reveal } from "@/components/reveal";
import { PageHero } from "@/components/page/page-hero";
import { WelcomeClose } from "@/components/page/welcome-close";
import { formatDayLong, formatTime } from "@/lib/time";

// Cached, rebuilt in the background at most every 5 minutes, and straight
// away when staff save a change (revalidatePath in the admin actions).
export const revalidate = 300;

export const metadata: Metadata = {
	title: "Mass Schedule",
	description: "Sunday, weekday, and special Mass times at Saint Patrick Parish.",
	alternates: { canonical: "/mass-schedule" },
};

const ORDINALS = ["First", "Second", "Third", "Fourth"];
const VENUE = "Church Auditorium";

function Timetable({
	title,
	days,
	masses,
	nameFor,
}: {
	title: string;
	days: string;
	masses: MassSchedule[];
	nameFor: (m: MassSchedule, i: number) => string | null;
}) {
	return (
		<div>
			<h2 className="font-display text-3xl font-semibold text-sp-green md:text-4xl">{title}</h2>
			<p className="mt-2 text-sp-muted">
				{days} · {VENUE}
			</p>
			{masses.length > 0 ? (
				<ul className="mt-8 border-t border-sp-gold/40">
					{masses.map((m, i) => {
						const name = nameFor(m, i);
						return (
							<li key={m.id} className="flex items-baseline gap-6 border-b border-sp-gold/40 py-5">
								<span className="w-36 shrink-0 font-display text-3xl font-bold text-sp-gold-text tabular-nums md:text-4xl">
									{formatTime(m.time)}
								</span>
								{name && <span className="text-lg text-sp-ink">{name}</span>}
							</li>
						);
					})}
				</ul>
			) : (
				<p className="mt-8 border-y border-sp-gold/40 py-6 text-sp-muted">
					Times will be posted here soon. Please contact the parish office in the meantime.
				</p>
			)}
		</div>
	);
}

export default async function MassSchedulePage() {
	const supabase = await createClient();
	const schedule = await safeQuery(
		supabase
			.from("mass_schedule")
			.select("*")
			.order("day_type", { ascending: true })
			.order("time", { ascending: true })
			.returns<MassSchedule[]>(),
	);

	const weekday = schedule?.filter((s) => s.day_type === "weekday") ?? [];
	const sunday = schedule?.filter((s) => s.day_type === "sunday") ?? [];
	const special = schedule?.filter((s) => s.day_type === "special") ?? [];

	return (
		<main className="flex-1">
			<PageHero
				title="Mass Schedule"
				slot="mass-schedule/hero"
				subtitle="Join us in worship and experience the presence of God through our daily and Sunday Mass celebrations."
				scrollTo="times"
			/>

			<section id="times" className="max-w-360 mx-auto scroll-mt-24 px-6 py-20 md:px-25 md:py-28">
				<div className="mx-auto grid max-w-6xl gap-16 lg:grid-cols-2 lg:gap-24">
					<Reveal>
						<Timetable
							title="Sunday Mass"
							days="Sundays"
							masses={sunday}
							nameFor={(m, i) => m.label || `${ORDINALS[i] ?? "Additional"} Mass`}
						/>
					</Reveal>
					<Reveal delay={120}>
						<Timetable title="Weekday Mass" days="Monday – Friday" masses={weekday} nameFor={(m) => m.label} />
					</Reveal>
				</div>
			</section>

			<section className="band-green max-w-360 mx-auto px-6 py-20 md:px-25 md:py-28">
				<div className="mx-auto max-w-4xl">
					<Reveal className="text-center">
						<h2 className="font-display text-3xl font-semibold text-sp-parchment md:text-5xl">Special Masses</h2>
						<p className="mx-auto mt-5 max-w-2xl text-lg leading-relaxed text-sp-sage/85">
							Holy Days, Feast Days and special celebrations are announced in advance. Check our events page or
							contact the parish office for updates.
						</p>
					</Reveal>
					{special.length > 0 && (
						<ul className="mt-12 border-t border-sp-gold/30">
							{special.map((s, i) => (
								<li key={s.id} className="border-b border-sp-gold/30">
									<Reveal
										delay={Math.min(i, 5) * 80}
										className="grid gap-2 py-6 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-baseline sm:gap-8"
									>
										<div>
											<p className="font-display text-xl font-semibold text-sp-gold-light md:text-2xl">{s.special_name}</p>
											<p className="mt-1 text-sp-parchment/80">
												{s.special_date ? formatDayLong(s.special_date) : "Date to be announced"}
											</p>
										</div>
										<p className="font-display text-2xl text-sp-parchment tabular-nums">{formatTime(s.time)}</p>
									</Reveal>
								</li>
							))}
						</ul>
					)}
				</div>
			</section>

			<WelcomeClose primary={{ href: "/mass-booking", label: "Book a Mass intention" }} />
			<SiteFooter />
		</main>
	);
}
