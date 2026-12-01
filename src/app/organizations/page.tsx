// Organizations — full detail listing (PRD §5.4). The home and About pages
// show a short register of the same data and link here (each row deep-links
// to its group's #org-<id> anchor): description, mission, meeting schedule,
// leadership contacts, how to join.
import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { safeQuery } from "@/lib/supabase/safe-query";
import type { Organization } from "@/types/database";
import { SiteFooter } from "@/components/site-footer";
import { Reveal } from "@/components/reveal";
import { PageHero } from "@/components/page/page-hero";
import { WelcomeClose } from "@/components/page/welcome-close";
import { siteConfig } from "@/lib/site-config";

export const metadata: Metadata = {
	title: "Pious Societies & Organizations",
	description:
		"Meet the societies and ministries of Saint Patrick Parish — their mission, meeting times, and how to join.",
	alternates: { canonical: "/organizations" },
};

const KNOWN_GROUPS =
	"Church Wardens, Lectors, Choir, CYON, Young Christian Workers (YCW), Catholic Men Organization (CMO), and Catholic Women Organization (CWO)";

export default async function OrganizationsPage() {
	const supabase = await createClient();
	const organizations = await safeQuery(
		supabase.from("organizations").select("*").order("name").returns<Organization[]>(),
	);

	return (
		<main className="flex-1">
			<PageHero
				title="Parish Groups & Societies"
				slot="organizations/hero"
				subtitle="Find your place in our community. Each group is a way to pray, serve and grow alongside fellow parishioners."
			/>

			<section className="max-w-360 mx-auto px-6 py-20 md:px-25 md:py-24">
				<div className="mx-auto max-w-5xl">
					{!organizations || organizations.length === 0 ? (
						<p className="border-y border-sp-gold/40 py-10 text-center text-lg leading-relaxed text-sp-muted">
							Groups will be listed here once the parish office adds them. In the meantime, ask at the parish
							office ({siteConfig.phones[0]}) about {KNOWN_GROUPS}.
						</p>
					) : (
						<ul className="border-t border-sp-gold/40">
							{organizations.map((org, i) => {
								const facts = [
									["Our mission", org.mission],
									["Meeting schedule", org.meeting_schedule],
									["Leadership", org.leadership_contacts],
									["How to join", org.how_to_join],
								].filter((f): f is [string, string] => Boolean(f[1]));
								return (
									<li key={org.id} id={`org-${org.id}`} className="scroll-mt-28 border-b border-sp-gold/40">
										<Reveal
											delay={Math.min(i, 5) * 80}
											className="grid gap-8 py-10 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] md:gap-14 md:py-12"
										>
											<div>
												<h2 className="font-display text-2xl font-semibold text-balance text-sp-green md:text-3xl">{org.name}</h2>
												{org.description && (
													<p className="mt-4 text-lg leading-relaxed text-pretty text-sp-muted">{org.description}</p>
												)}
											</div>
											{facts.length > 0 && (
												<dl className="grid gap-x-10 gap-y-6 self-start sm:grid-cols-2">
													{facts.map(([label, value]) => (
														<div key={label} className="border-t border-sp-gold/30 pt-4">
															<dt className="text-sm text-sp-muted">{label}</dt>
															<dd className="mt-1 leading-relaxed text-sp-ink">{value}</dd>
														</div>
													))}
												</dl>
											)}
										</Reveal>
									</li>
								);
							})}
						</ul>
					)}
				</div>
			</section>

			<WelcomeClose />
			<SiteFooter />
		</main>
	);
}
