// The quiet closing section shared by inner pages: the ornament, "You Are
// Always Welcome" in Cinzel, a short invitation, and two next steps.
import Link from "next/link";
import { Reveal } from "@/components/reveal";
import { ArrowRightIcon } from "@/components/icons";
import { Ornament } from "./ornament";

type Action = { href: string; label: string };

export function WelcomeClose({
	primary = { href: "/mass-schedule", label: "Join us for Mass" },
	secondary = { href: "/events", label: "See upcoming events" },
}: {
	primary?: Action;
	secondary?: Action;
}) {
	return (
		<section className="max-w-360 mx-auto px-6 py-24 text-center md:px-25 md:py-32">
			<Reveal className="mx-auto max-w-2xl">
				<Ornament className="justify-center text-sp-gold" />
				<h2 className="mt-8 font-display text-3xl font-semibold text-sp-green md:text-5xl">You Are Always Welcome</h2>
				<p className="mt-6 text-lg leading-relaxed text-sp-muted md:text-xl">
					Whether you are visiting for the first time or looking for a spiritual home, come as you are,
					and be part of a community that cares, supports and grows together in faith.
				</p>
				<div className="mt-10 flex flex-wrap items-center justify-center gap-3">
					<Link href={primary.href} className={`group ${primaryButton}`}>
						{primary.label}
						<ArrowRightIcon className="size-5 transition-transform duration-300 group-hover:translate-x-1" />
					</Link>
					<Link href={secondary.href} className={secondaryButton}>
						{secondary.label}
					</Link>
				</div>
			</Reveal>
		</section>
	);
}

export const primaryButton =
	"inline-flex items-center justify-center gap-2 rounded-full bg-sp-green px-7 py-4 text-base font-medium text-sp-parchment shadow-[0_8px_20px_-10px_rgba(18,52,29,0.6)] transition-all duration-200 hover:bg-sp-vestment active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sp-gold";

export const secondaryButton =
	"inline-flex items-center justify-center rounded-full border border-sp-green/30 px-7 py-4 text-base font-medium text-sp-green transition-all duration-200 hover:border-sp-green hover:bg-sp-green/5 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sp-gold";
