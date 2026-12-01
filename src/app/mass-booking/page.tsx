// Mass Intention booking form (PRD §5.5), linked from the Home page's
// "Book a Mass" service. No hard capacity limit per date — bookings are
// informational for staff, who approve/reject in /admin/mass-bookings
// (tech spec §7 decision: "leave open, no hard limits").
import type { Metadata } from "next";
import { siteConfig } from "@/lib/site-config";
import { SiteFooter } from "@/components/site-footer";
import { submitMassBooking } from "./actions";
import { SubmitButton } from "@/components/submit-button";
import { Reveal } from "@/components/reveal";
import { PageHero } from "@/components/page/page-hero";
import { FormNotice, FormPanel, Steps, inputClass, labelClass, submitClass } from "@/components/page/form";
import { todayISODate } from "@/lib/events";

export const metadata: Metadata = {
	title: "Book a Mass Intention",
	description: "Book a Mass for thanksgiving, in memory of a loved one, or for a special intention.",
	alternates: { canonical: "/mass-booking" },
};

const STEPS = [
	{ title: "Send your request", body: "Tell us the intention and the date you'd like. We email you a copy." },
	{ title: "The office reviews it", body: "The parish office confirms the Mass, or contacts you about another date." },
	{ title: "Pray with us", body: "Your intention is offered at the Mass. You'll get an email once it's confirmed." },
];

export default async function MassBookingPage({
	searchParams,
}: {
	searchParams: Promise<{ success?: string; error?: string; email?: string }>;
}) {
	const { success, error, email } = await searchParams;

	return (
		<main className="flex-1">
			<PageHero
				title="Book a Mass Intention"
				slot="mass-booking/hero"
				subtitle="Offer a Mass for thanksgiving, for the repose of a loved one, a birthday, or any special intention."
				scrollTo="request"
			/>

			<section id="request" className="max-w-360 mx-auto scroll-mt-24 px-6 py-20 md:px-25 md:py-28">
				<div className="mx-auto grid max-w-6xl items-start gap-14 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-20">
					<Reveal className="lg:sticky lg:top-28">
						<h2 className="font-display text-3xl leading-tight font-semibold text-sp-green md:text-5xl">Your Intention</h2>
						<span aria-hidden className="mt-6 block h-0.5 w-14 bg-sp-gold" />
						<p className="mt-6 text-lg leading-relaxed text-sp-muted">
							Fill in the form and the parish office will take it from there.
						</p>
						<Steps steps={STEPS} />
					</Reveal>

					<Reveal delay={120}>
						<FormPanel>
							{success && (
								<FormNotice tone="success">
									Thank you — your Mass intention request has been submitted. Our parish office will confirm
									with you shortly.
									{email === "failed" && (
										<span className="mt-2 block font-normal">
											We couldn&rsquo;t send a confirmation email to the address you gave. If it might have a
											typo, please contact the parish office on {siteConfig.phones[0]} so they can reach you.
										</span>
									)}
								</FormNotice>
							)}
							{error && <FormNotice tone="error">{error}</FormNotice>}

							<form action={submitMassBooking} className="space-y-6">
								<div>
									<label className={labelClass} htmlFor="full_name">
										Your name
									</label>
									<input id="full_name" name="full_name" required autoComplete="name" className={inputClass} />
								</div>
								<div className="grid gap-6 md:grid-cols-2">
									<div>
										<label className={labelClass} htmlFor="email">
											Email
										</label>
										<input id="email" name="email" type="email" required autoComplete="email" className={inputClass} />
									</div>
									<div>
										<label className={labelClass} htmlFor="phone">
											Phone (optional)
										</label>
										<input id="phone" name="phone" type="tel" autoComplete="tel" className={inputClass} />
									</div>
								</div>
								<div>
									<label className={labelClass} htmlFor="intention_type">
										Intention
									</label>
									<input
										id="intention_type"
										name="intention_type"
										required
										placeholder="e.g. Thanksgiving, In memory of…, Healing"
										className={inputClass}
									/>
								</div>
								<div>
									<label className={labelClass} htmlFor="preferred_date">
										Preferred date
									</label>
									<input
										id="preferred_date"
										name="preferred_date"
										type="date"
										required
										min={todayISODate()}
										className={inputClass}
									/>
								</div>
								<div>
									<label className={labelClass} htmlFor="message">
										Additional notes (optional)
									</label>
									<textarea id="message" name="message" rows={4} className={inputClass} />
								</div>
								<SubmitButton pendingText="Submitting…" className={submitClass}>
									Submit Request
								</SubmitButton>
							</form>
						</FormPanel>
					</Reveal>
				</div>
			</section>

			<SiteFooter />
		</main>
	);
}
