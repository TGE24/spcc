// Homilies listing (PRD §5.7) — audio playback via the native <audio>
// element, sourced from audio_url (staff paste a hosted link in
// /admin/homilies; no file upload/storage pipeline needed for V1).
// Filterable by priest and by year (PRD: "Filter by date or priest").
//
// Laid out as a register: each homily a gold-ruled row with its date set
// in Cinzel, like an entry in the parish's sermon book.
import type { Metadata } from "next";
import { createPublicClient as createClient } from "@/lib/supabase/public";
import { safeQuery } from "@/lib/supabase/safe-query";
import type { Homily } from "@/types/database";
import { SiteFooter } from "@/components/site-footer";
import { Reveal } from "@/components/reveal";
import { PageHero } from "@/components/page/page-hero";
import { WelcomeClose } from "@/components/page/welcome-close";

export const metadata: Metadata = {
	title: "Homilies",
	description:
		"Listen to or download recorded homilies from Saint Patrick Parish, filterable by priest and year.",
	alternates: { canonical: "/homilies" },
};

const selectClass =
	"rounded-full border border-sp-gold/40 bg-white px-4 py-2.5 text-sm text-sp-ink transition-colors duration-200 focus:border-sp-green focus:outline-none focus:ring-2 focus:ring-sp-green/15";

export default async function HomiliesPage({
	searchParams,
}: {
	searchParams: Promise<{ priest?: string; year?: string }>;
}) {
	const { priest, year } = await searchParams;

	const supabase = await createClient();
	const allHomilies = await safeQuery(
		supabase.from("homilies").select("*").order("date", { ascending: false }).returns<Homily[]>(),
	);

	const priests = Array.from(
		new Set((allHomilies ?? []).map((h) => h.priest_name).filter((p): p is string => Boolean(p))),
	).sort();
	const years = Array.from(new Set((allHomilies ?? []).map((h) => h.date.slice(0, 4)))).sort((a, b) =>
		b.localeCompare(a),
	);

	const homilies = (allHomilies ?? []).filter((h) => {
		if (priest && h.priest_name !== priest) return false;
		if (year && !h.date.startsWith(year)) return false;
		return true;
	});

	return (
		<main className="flex-1">
			<PageHero title="Homilies" slot="homilies/hero" subtitle="Listen back to recent homilies from our priests." />

			<section className="max-w-360 mx-auto px-6 py-20 md:px-25 md:py-24">
				<div className="mx-auto max-w-4xl">
					{(priests.length > 0 || years.length > 0) && (
						<form method="get" className="mb-12 flex flex-wrap items-end gap-3">
							{priests.length > 0 && (
								<div>
									<label className="mb-1.5 block text-sm text-sp-muted" htmlFor="priest">
										Priest
									</label>
									<select id="priest" name="priest" defaultValue={priest ?? ""} className={selectClass}>
										<option value="">All priests</option>
										{priests.map((p) => (
											<option key={p} value={p}>
												{p}
											</option>
										))}
									</select>
								</div>
							)}
							{years.length > 0 && (
								<div>
									<label className="mb-1.5 block text-sm text-sp-muted" htmlFor="year">
										Year
									</label>
									<select id="year" name="year" defaultValue={year ?? ""} className={selectClass}>
										<option value="">All years</option>
										{years.map((y) => (
											<option key={y} value={y}>
												{y}
											</option>
										))}
									</select>
								</div>
							)}
							<button
								type="submit"
								className="rounded-full bg-sp-green px-5 py-2.5 text-sm font-medium text-sp-parchment transition-all duration-200 hover:bg-sp-vestment active:scale-[0.97]"
							>
								Apply
							</button>
							{(priest || year) && (
								<a
									href="/homilies"
									className="px-2 py-2.5 text-sm text-sp-muted underline-offset-4 transition-colors duration-200 hover:text-sp-green hover:underline"
								>
									Clear
								</a>
							)}
						</form>
					)}

					{homilies.length === 0 ? (
						<p className="border-y border-sp-gold/40 py-10 text-center text-lg text-sp-muted">
							{priest || year ? "No homilies match those filters." : "No homilies posted yet — check back soon."}
						</p>
					) : (
						<ol className="border-t border-sp-gold/40">
							{homilies.map((homily, i) => {
								const date = new Date(`${homily.date}T00:00:00`);
								return (
									<li key={homily.id} className="border-b border-sp-gold/40">
										<Reveal
											delay={Math.min(i, 5) * 80}
											className="grid gap-5 py-8 sm:grid-cols-[6.5rem_minmax(0,1fr)] sm:gap-8"
										>
											<p className="font-display text-sp-gold-text">
												<span className="block text-4xl leading-none font-bold tabular-nums">{date.getDate()}</span>
												<span className="mt-1 block text-sm tracking-[0.12em]">
													{date.toLocaleDateString("en-GB", { month: "short", year: "numeric" })}
												</span>
											</p>
											<div className="min-w-0">
												<h2 className="text-xl font-semibold tracking-tight text-sp-green md:text-2xl">{homily.title}</h2>
												{(homily.priest_name || homily.bible_reference) && (
													<p className="mt-1 text-sm text-sp-muted">
														{[homily.priest_name, homily.bible_reference].filter(Boolean).join(" · ")}
													</p>
												)}
												<audio controls preload="none" className="mt-5 w-full accent-sp-green" src={homily.audio_url}>
													<a href={homily.audio_url}>Listen to {homily.title}</a>
												</audio>
												<a
													href={homily.audio_url}
													download
													className="mt-3 inline-block text-sm font-medium text-sp-green underline decoration-sp-gold/60 underline-offset-4 transition-colors duration-200 hover:decoration-sp-green"
												>
													Download audio
												</a>
											</div>
										</Reveal>
									</li>
								);
							})}
						</ol>
					)}
				</div>
			</section>

			<WelcomeClose />
			<SiteFooter />
		</main>
	);
}
