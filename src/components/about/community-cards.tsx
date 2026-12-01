// About page "Be part of our community": the parish's groups as picture
// cards, each the group's photo (from /admin/organizations) with its name
// beneath, linking to its entry on /organizations.
//
// A group without a photo yet gets a St. Patrick Green card with the parish
// emblem over the faint brand-mark texture (its name still sits beneath),
// so the grid never shows an empty box. Before the office adds any groups, the cards fall back to the
// groups the parish already names.
import Link from "next/link";
import type { Organization } from "@/types/database";
import { Reveal } from "@/components/reveal";
import { ArrowRightIcon } from "@/components/icons";
import { siteConfig } from "@/lib/site-config";
import { GroupCardMedia } from "@/components/groups/group-card-media";

type Group = Pick<Organization, "id" | "name" | "meeting_schedule" | "image_url">;

const FALLBACK_GROUPS = [
	"Catholic Men Organization (CMO)",
	"Catholic Women Organization (CWO)",
	"CYON",
	"Choir",
	"Church Wardens",
	"Lectors",
	"Young Christian Workers (YCW)",
];

export function CommunityCards({ groups }: { groups: Group[] | null }) {
	const cards =
		groups && groups.length > 0
			? groups.map((g) => ({
					key: g.id,
					name: g.name,
					detail: g.meeting_schedule,
					image: g.image_url,
					href: `/organizations#org-${g.id}`,
				}))
			: FALLBACK_GROUPS.map((name) => ({ key: name, name, detail: null, image: null, href: "/organizations" }));
	const phone = siteConfig.phones[0];

	return (
		<section className="band max-w-360 mx-auto px-6 py-20 md:px-25 md:py-28">
			<div className="flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
				<Reveal className="max-w-2xl">
					<h2 className="font-display text-3xl leading-tight font-semibold text-balance text-sp-green md:text-5xl">
						Be part of our community
					</h2>
					<p className="mt-5 text-lg leading-relaxed text-sp-muted">
						Find a group or society that fits where you are in life, and grow in faith alongside people who share
						it. The parish office can tell you how to join
						{phone && (
							<>
								{" "}
								(<span className="whitespace-nowrap">{phone}</span>)
							</>
						)}
						.
					</p>
				</Reveal>
				<Reveal delay={80}>
					<Link
						href="/organizations"
						className="group inline-flex shrink-0 items-center gap-2 rounded-full bg-sp-green px-7 py-4 text-base font-medium text-sp-parchment shadow-[0_8px_20px_-10px_rgba(18,52,29,0.6)] transition-all duration-200 hover:bg-sp-vestment active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sp-gold"
					>
						Explore all groups
						<ArrowRightIcon className="size-5 transition-transform duration-300 group-hover:translate-x-1" />
					</Link>
				</Reveal>
			</div>

			<ul className="mt-14 grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 md:gap-x-6 lg:grid-cols-4">
				{cards.map((card, i) => (
					<li key={card.key}>
						<Reveal delay={Math.min(i, 7) * 70}>
							<Link
								href={card.href}
								className="group block rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sp-gold"
							>
								<div className="relative aspect-4/5 overflow-hidden rounded-2xl bg-sp-green shadow-lg ring-1 shadow-black/10 ring-sp-gold/20">
									<GroupCardMedia name={card.name} image={card.image} />
									<span
										aria-hidden
										className="absolute top-3 right-3 flex size-9 translate-y-1 items-center justify-center rounded-full bg-sp-parchment/90 text-sp-green opacity-0 shadow-sm transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100 [@media(hover:none)]:hidden"
									>
										<ArrowRightIcon className="size-4" />
									</span>
								</div>
								<p className="mt-4 font-semibold text-balance text-sp-ink transition-colors group-hover:text-sp-green md:text-lg">
									{card.name}
								</p>
								{card.detail && <p className="mt-1 text-sm text-sp-muted">{card.detail}</p>}
							</Link>
						</Reveal>
					</li>
				))}
			</ul>
		</section>
	);
}
