import Image from "next/image";
import Link from "next/link";
import { createPublicClient as createClient } from "@/lib/supabase/public";
import type { MassSchedule } from "@/types/database";
import { siteConfig } from "@/lib/site-config";
import { formatTime } from "@/lib/time";
import { FacebookIcon } from "./icons";

// Not part of the Figma footer design, but these pages have no other home
// in primary navigation, so a quiet secondary row keeps them reachable.
const MORE_LINKS = [
	{ href: "/organizations", label: "Groups & Societies" },
	{ href: "/homilies", label: "Homilies" },
	{ href: "/harvest", label: "Harvest & Thanksgiving" },
];

// Footer (Figma node 17:4809), with the "Worship with us" mass times pulled
// live from the mass_schedule table instead of hardcoded, so it never drifts
// out of sync with the admin-managed schedule.
//
// Layout matches the Figma frame: logo + wordmark sits inline with the
// three info columns (Contact Us / Worship with us / Parish Office),
// separated by vertical dividers (`md:divide-x`) rather than stacked in a
// plain grid — that inline-with-dividers arrangement is what the design
// actually shows, not a logo row above a separate column grid. Dividers
// only render at md+; on mobile everything stacks with plain spacing.
export async function SiteFooter() {
	const supabase = await createClient();
	const { data: schedule } = await supabase
		.from("mass_schedule")
		.select("*")
		.in("day_type", ["sunday", "weekday"])
		.order("day_type", { ascending: true })
		.order("time", { ascending: true })
		.returns<MassSchedule[]>();

	const weekday = schedule?.filter((s) => s.day_type === "weekday") ?? [];
	const sunday = schedule?.filter((s) => s.day_type === "sunday") ?? [];

	return (
		<footer className="relative isolate overflow-hidden bg-brand-600 px-6 py-12 text-white md:px-25 md:py-16">
			{/* The brand-mark texture (public/brand/pattern-mark.svg), as on the
			    parish office band: faint, gathered in the bottom-right corner,
			    the footer's emptiest spot, and kept clear of the seal. */}
			<div
				aria-hidden
				className="pointer-events-none absolute inset-0 -z-10 bg-[url('/brand/pattern-mark.svg')] bg-size-[112px_112px] bg-bottom-right opacity-[0.11] [mask-image:radial-gradient(70%_30%_at_100%_100%,#000_0%,rgb(0_0_0/0.45)_45%,transparent_80%)] md:[mask-image:radial-gradient(55%_75%_at_100%_100%,#000_0%,rgb(0_0_0/0.45)_40%,transparent_72%)]"
			/>
			<div className="flex flex-col gap-10 md:flex-row md:items-start md:divide-x md:divide-white/20">
				<div className="flex justify-center md:block md:pr-10">
					{/* Brand-kit stacked lockup (on-dark version), as the kit
					    recommends for footers. Centred on phones, where it sits
					    alone above the stacked columns. */}
					<Image
						src="/brand/lockup-stacked-on-dark.png"
						alt={`${siteConfig.parishName}, Basorun, Ibadan`}
						width={1386}
						height={1029}
						sizes="224px"
						className="h-auto w-48 md:w-56"
					/>
				</div>

				<div className="md:flex-1 md:px-10">
					<p className="mb-3 text-sm font-semibold text-sp-gold-light">Contact Us</p>
					<p className="text-sm">{siteConfig.address}</p>
				</div>

				<div className="md:flex-1 md:px-10">
					<p className="mb-3 text-sm font-semibold text-sp-gold-light">Worship with us (Mass)</p>
					<div className="space-y-1 text-sm">
						{weekday.length > 0 && (
							<p>Monday – Friday: {weekday.map((w) => formatTime(w.time)).join(", ")}</p>
						)}
						{sunday.map((s) => (
							<p key={s.id}>
								Sunday: {formatTime(s.time)}
								{s.label ? ` (${s.label})` : ""}
							</p>
						))}
						{weekday.length === 0 && sunday.length === 0 && (
							<p className="text-white/70">Schedule not set up yet.</p>
						)}
					</div>
				</div>

				<div className="md:flex-1 md:pl-10">
					<p className="mb-3 text-sm font-semibold text-sp-gold-light">
						Parish Office
					</p>
					<div className="space-y-1 text-sm">
						{siteConfig.phones.map((phone, i) => (
							<p key={i}>{phone}</p>
						))}
						<p>
							<a
								href={`mailto:${siteConfig.email}`}
								className="underline decoration-white/30 underline-offset-4 transition-colors hover:decoration-white"
							>
								{siteConfig.email}
							</a>
						</p>
					</div>
				</div>
			</div>

			<div className="mt-10 flex flex-wrap gap-x-6 gap-y-2 border-t border-white/20 pt-6 text-sm text-white/80">
				{MORE_LINKS.map((link) => (
					<Link
						key={link.href}
						href={link.href}
						className="transition-colors duration-200 hover:text-white"
					>
						{link.label}
					</Link>
				))}
			</div>

			<div className="mt-8 border-t border-white/20 pt-8">
				<div className="flex flex-col items-start gap-4 md:flex-row md:items-center md:justify-between">
					<p className="text-sm">
						© {new Date().getFullYear()} {siteConfig.parishName}. All rights
						reserved.
					</p>
					<div className="flex items-center gap-6">
						{/* <TwitterIcon className="size-6 transition-transform duration-200 hover:scale-110 hover:text-white/80" />
						<LinkedInIcon className="size-6 transition-transform duration-200 hover:scale-110 hover:text-white/80" /> */}
						<a
							href={siteConfig.facebookUrl}
							target="_blank"
							rel="noopener noreferrer"
							aria-label={`${siteConfig.parishName} on Facebook (opens in a new tab)`}
						>
							<FacebookIcon className="size-6 transition-transform duration-200 hover:scale-110 hover:text-white/80" />
						</a>
					</div>
				</div>
			</div>
		</footer>
	);
}
