// Annual Harvest & Thanksgiving pledge page (PRD §5.10), linked from Home's
// Harvest CTA. Pledges are informational: payment is handled offline
// (parish office follow-up), per the PRD's V1 scope.
//
// Highlights come from the harvest photos staff upload in
// /admin/harvest-photos, then any static gallery files in
// public/images/harvest/gallery-N.jpg; the section hides when there are none.
import type { Metadata } from "next";
import { createPublicClient as createClient } from "@/lib/supabase/public";
import { safeQuery } from "@/lib/supabase/safe-query";
import type { HarvestPhoto } from "@/types/database";
import { SiteFooter } from "@/components/site-footer";
import { submitHarvestPledge } from "./actions";
import { SubmitButton } from "@/components/submit-button";
import { Reveal } from "@/components/reveal";
import { PageHero } from "@/components/page/page-hero";
import { FormNotice, FormPanel, Steps, inputClass, labelClass, submitClass } from "@/components/page/form";
import { photoSlot } from "@/lib/photos";

const GALLERY_SLOTS = [1, 2, 3, 4, 5, 6].map((n) => `harvest/gallery-${n}`);

const STEPS = [
	{ title: "Make your pledge", body: "As a family, a group, or a society. It takes a minute." },
	{ title: "We’ll be in touch", body: "The parish office contacts you to arrange payment. Nothing is paid on the website." },
	{ title: "Give thanks together", body: "Bring your offering to our Harvest Thanksgiving celebration as one parish family." },
];

export const metadata: Metadata = {
	title: "Harvest & Thanksgiving",
	description:
		"Join our annual Harvest & Thanksgiving celebration — submit a pledge as a family, group, or society.",
	alternates: { canonical: "/harvest" },
};

export default async function HarvestPage({
	searchParams,
}: {
	searchParams: Promise<{ success?: string; error?: string }>;
}) {
	const { success, error } = await searchParams;
	const supabase = await createClient();
	const uploaded = await safeQuery(
		supabase.from("harvest_photos").select("*").order("sort_order", { ascending: true }).returns<HarvestPhoto[]>(),
	);
	const highlights = [
		...(uploaded ?? []).map((p) => p.image_url),
		...GALLERY_SLOTS.map(photoSlot).filter((src): src is string => Boolean(src)),
	];

	return (
		<main className="flex-1">
			<PageHero
				title="Annual Harvest & Thanksgiving"
				slot="harvest/hero"
				subtitle="Each year our parish family gathers to thank God for the blessings of the year, and to give back toward the growth and upkeep of our church."
				scrollTo="pledge"
			/>

			<section id="pledge" className="max-w-360 mx-auto scroll-mt-24 px-6 py-20 md:px-25 md:py-28">
				<div className="mx-auto grid max-w-6xl items-start gap-14 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-20">
					<Reveal className="lg:sticky lg:top-28">
						<h2 className="font-display text-3xl leading-tight font-semibold text-sp-green md:text-5xl">Make a Pledge</h2>
						<span aria-hidden className="mt-6 block h-0.5 w-14 bg-sp-gold" />
						<p className="mt-6 text-lg leading-relaxed text-sp-muted">
							Pledges may be made as a family, a group, or a society. No payment is collected on this page.
						</p>
						<Steps steps={STEPS} />
					</Reveal>

					<Reveal delay={120}>
						<FormPanel>
							{success && <FormNotice tone="success">Thank you for your pledge — the parish office will be in touch.</FormNotice>}
							{error && <FormNotice tone="error">{error}</FormNotice>}

							<form action={submitHarvestPledge} className="space-y-6">
								<div>
									<label className={labelClass} htmlFor="pledger_name">
										Name (individual, family, group, or society)
									</label>
									<input id="pledger_name" name="pledger_name" required className={inputClass} />
								</div>
								<div>
									<label className={labelClass} htmlFor="category">
										Pledging as
									</label>
									<select id="category" name="category" className={inputClass}>
										<option value="family">Family</option>
										<option value="group">Group</option>
										<option value="society">Society</option>
									</select>
								</div>
								<div>
									<label className={labelClass} htmlFor="pledge_details">
										Pledge details (optional)
									</label>
									<textarea
										id="pledge_details"
										name="pledge_details"
										rows={4}
										placeholder="What you're pledging, and any notes for the parish office"
										className={inputClass}
									/>
								</div>
								<SubmitButton pendingText="Submitting…" className={submitClass}>
									Submit Pledge
								</SubmitButton>
							</form>
						</FormPanel>
					</Reveal>
				</div>
			</section>

			{highlights.length > 0 && (
				<section id="highlights" className="max-w-360 mx-auto band scroll-mt-24 px-6 py-20 md:px-25 md:py-24">
					<Reveal className="mx-auto max-w-2xl text-center">
						<h2 className="font-display text-3xl font-semibold text-sp-green md:text-4xl">Highlights</h2>
						<p className="mt-4 text-lg text-sp-muted">Moments from this year&rsquo;s and past harvest celebrations.</p>
					</Reveal>
					<ul className="mx-auto mt-12 grid max-w-6xl grid-cols-2 gap-4 md:grid-cols-3">
						{highlights.map((src, i) => (
							<li key={src}>
								<Reveal delay={Math.min(i, 5) * 80} className="group overflow-hidden rounded-2xl shadow-lg shadow-black/5">
									{/* eslint-disable-next-line @next/next/no-img-element */}
									<img
										src={src}
										alt={`Harvest Thanksgiving, photo ${i + 1}`}
										loading="lazy"
										className="aspect-square w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
									/>
								</Reveal>
							</li>
						))}
					</ul>
				</section>
			)}

			<SiteFooter />
		</main>
	);
}
