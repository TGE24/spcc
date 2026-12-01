// Organizations (PRD §5.4): every parish group as a picture card with its
// name on the card; choosing one opens its full details (description,
// mission, meeting schedule, leadership contacts, how to join). The home and
// About pages link here with #org-<id>, which opens that group directly.
// See components/groups/organization-cards.tsx.
import type { Metadata } from "next";
import { createPublicClient as createClient } from "@/lib/supabase/public";
import { safeQuery } from "@/lib/supabase/safe-query";
import type { Organization } from "@/types/database";
import { SiteFooter } from "@/components/site-footer";
import { OrganizationCards } from "@/components/groups/organization-cards";
import { PageHero } from "@/components/page/page-hero";
import { WelcomeClose } from "@/components/page/welcome-close";
import { siteConfig } from "@/lib/site-config";

// Cached, rebuilt in the background at most every 5 minutes, and straight
// away when staff save a change (revalidatePath in the admin actions).
export const revalidate = 300;

export const metadata: Metadata = {
	title: "Pious Societies & Organizations",
	description:
		"Meet the societies and ministries of Saint Patrick Parish — their mission, meeting times, and how to join.",
	alternates: { canonical: "/organizations" },
};

// Shown before the office adds any groups in /admin/organizations: the
// groups the parish already names, as emblem cards whose panel points
// people to the parish office.
const FALLBACK_GROUPS: Organization[] = [
	"Catholic Men Organization (CMO)",
	"Catholic Women Organization (CWO)",
	"Choir",
	"Church Wardens",
	"CYON",
	"Lectors",
	"Young Christian Workers (YCW)",
].map((name) => ({
	id: `known-${name.toLowerCase().replace(/[^a-z]+/g, "-").replace(/^-|-$/g, "")}`,
	name,
	description: null,
	mission: null,
	meeting_schedule: null,
	leadership_contacts: null,
	how_to_join: null,
	image_url: null,
	created_at: "",
}));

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
				<div className="mx-auto max-w-6xl">
					<OrganizationCards groups={organizations && organizations.length > 0 ? organizations : FALLBACK_GROUPS} />
					{(!organizations || organizations.length === 0) && (
						<p className="mt-12 text-center text-sp-muted">
							To find out more about any of these groups, or how to join, call the parish office on{" "}
							<a
								href={`tel:${siteConfig.phones[0].replace(/\s+/g, "")}`}
								className="whitespace-nowrap font-medium text-sp-green underline decoration-sp-gold/60 underline-offset-4 hover:decoration-sp-green"
							>
								{siteConfig.phones[0]}
							</a>
							.
						</p>
					)}
				</div>
			</section>

			<WelcomeClose />
			<SiteFooter />
		</main>
	);
}
