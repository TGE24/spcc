// Hero for every inner public page, in the home page's language: the
// page's photo settling slowly into place (or, with no photo yet, a St.
// Patrick Green field lit from above with gold and woven with the brand
// mark), a dark scrim, the title in
// Cinzel, the gold rule-and-cross ornament, a line of subtext, and an
// optional slot for page-specific extras (section links, founding year).
import Image from "next/image";
import type { ReactNode } from "react";
import { SiteHeader } from "@/components/site-header";
import { Ornament } from "./ornament";
import { photoSlot } from "@/lib/photos";

export function PageHero({
	title,
	subtitle,
	photo,
	slot,
	children,
	scrollTo,
	scrollLabel = "Scroll to content",
	tall = false,
}: {
	title: string;
	subtitle?: ReactNode;
	/** A photo URL (e.g. an event cover). Wins over `slot`. */
	photo?: string | null;
	/** A public/images slot, used only if its file exists. */
	slot?: string;
	children?: ReactNode;
	/** Adds a nodding scroll cue linking to this anchor id. */
	scrollTo?: string;
	scrollLabel?: string;
	tall?: boolean;
}) {
	const image = photo ?? (slot ? photoSlot(slot) : null);

	return (
		<section
			className={`relative flex items-center justify-center overflow-hidden bg-sp-green ${
				tall ? "h-[78vh] min-h-130" : "min-h-[62vh] py-36"
			}`}
		>
			{image ? (
				<Image
					src={image}
					alt=""
					fill
					sizes="100vw"
					preload
					fetchPriority="high"
					className="animate-[about-settle_14s_cubic-bezier(0.16,1,0.3,1)_both] object-cover"
				/>
			) : (
				<>
					<div
						aria-hidden
						className="absolute inset-0 bg-[radial-gradient(70%_60%_at_50%_0%,rgb(215_186_120/0.16),transparent_70%),radial-gradient(60%_50%_at_100%_100%,rgb(47_90_52/0.6),transparent_70%)]"
					/>
					{/* The brand mark woven across the field (public/brand/
					    pattern-mark.svg), gathered at the edges and cleared from
					    the centre so it never sits behind the title, drifting
					    very slowly. */}
					<div
						aria-hidden
						className="absolute inset-0 overflow-hidden opacity-[0.13] [mask-image:radial-gradient(ellipse_120%_38%_at_50%_54%,transparent_55%,rgb(0_0_0/0.55)_80%,#000_100%)] md:[mask-image:radial-gradient(ellipse_55%_60%_at_50%_55%,transparent_25%,rgb(0_0_0/0.55)_60%,#000_100%)]"
					>
						{/* Only the pattern moves; the mask above stays put. */}
						<div className="absolute -top-28 -left-28 h-[calc(100%+14rem)] w-[calc(100%+14rem)] animate-[mark-drift_90s_linear_infinite] bg-[url('/brand/pattern-mark.svg')] bg-size-[112px_112px]" />
					</div>
				</>
			)}
			{image && <div className="absolute inset-0 bg-black/55" />}
			<div className="absolute inset-0 bg-linear-to-b from-black/40 via-transparent to-[#0b1f14]/80" />
			<SiteHeader />

			<div className="relative flex max-w-3xl animate-[hero-in_1100ms_cubic-bezier(0.22,1,0.36,1)_both] flex-col items-center px-6 pt-16 text-center">
				<h1 className="font-display text-4xl leading-[1.12] font-bold text-balance text-sp-parchment drop-shadow-[0_2px_24px_rgba(0,0,0,0.35)] sm:text-5xl md:text-6xl">
					{title}
				</h1>
				<Ornament className="mt-6 text-sp-gold-light" />
				{subtitle && (
					<p className="mt-6 max-w-xl text-base leading-relaxed text-pretty text-sp-parchment/85 md:text-lg">
						{subtitle}
					</p>
				)}
				{children}
			</div>

			{scrollTo && (
				<a
					href={`#${scrollTo}`}
					aria-label={scrollLabel}
					className="absolute bottom-8 left-1/2 flex size-11 -translate-x-1/2 items-center justify-center rounded-full border border-sp-parchment/30 text-sp-parchment/80 transition-colors hover:border-sp-gold-light hover:text-sp-gold-light"
				>
					<svg viewBox="0 0 20 20" fill="none" className="size-5 animate-[scroll-cue_2.4s_ease-in-out_infinite]" aria-hidden>
						<path d="M5 8l5 5 5-5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
					</svg>
				</a>
			)}
		</section>
	);
}
