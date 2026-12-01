"use client";
// The /about timeline: the parish's milestones strung on a gold thread.
//
// The thread draws downward as the reader scrolls (never retracting), and each milestone
// "arrives" as it reaches the reading line (a little below the middle of
// the screen): its node fills with gold, its year wipes in like a fresh
// inscription, and its story rises into place. Arrival is one-way, so
// scrolling back up never un-tells the story.
//
// One scroll listener (rAF-throttled) drives everything by writing a CSS
// variable and data attributes, so scrolling never re-renders React. With
// reduced motion the thread and every milestone simply start complete.
import { useEffect, useRef } from "react";

export type TimelineItem = {
	id: string;
	year: string;
	title: string;
	body?: string | null;
	imageUrl?: string | null;
	/** The closing "today" stop: drawn quieter, with no photo. */
	closing?: boolean;
};

const READING_LINE = 0.62; // fraction of the viewport height
const THREAD_TOP = 8; // px: the thread starts at top-2
const NODE_CENTER = 19; // px from a stop's top to the middle of its node
const CROSS_TOP = 4; // px from the closing stop's top to the top of its cross

export function HistoryTimeline({ items }: { items: TimelineItem[] }) {
	const listRef = useRef<HTMLDivElement>(null);

	useEffect(() => {
		const list = listRef.current;
		if (!list) return;
		const stops = Array.from(list.querySelectorAll<HTMLElement>("[data-stop]"));

		// End the thread at the last node (the closing cross), not at the
		// bottom of the last stop's text.
		const endThread = () => {
			const last = stops.at(-1);
			if (!last) return;
			// A closing stop ends at the top of its cross; others at the dot's centre.
			const end = last.querySelector("[data-cross]") ? CROSS_TOP : NODE_CENTER;
			list.style.setProperty("--thread-end", `${last.offsetTop + end - THREAD_TOP}px`);
		};
		endThread();

		const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
		if (reduce) {
			list.style.setProperty("--thread", "1");
			stops.forEach((s) => (s.dataset.state = "arrived"));
			list.dataset.ready = "true";
			return;
		}

		let frame = 0;
		let drawn = 0; // the thread only ever grows, like the arrivals
		const update = () => {
			frame = 0;
			const rect = list.getBoundingClientRect();
			const line = window.innerHeight * READING_LINE;
			const progress = Math.min(1, Math.max(0, (line - rect.top) / Math.max(rect.height, 1)));
			if (progress > drawn) {
				drawn = progress;
				list.style.setProperty("--thread", drawn.toFixed(4));
			}
			for (const stop of stops) {
				if (stop.dataset.state === "arrived") continue;
				stop.dataset.state = stop.getBoundingClientRect().top < line ? "arrived" : "waiting";
			}
		};
		const onScroll = () => {
			if (!frame) frame = requestAnimationFrame(update);
		};
		const onResize = () => {
			endThread();
			onScroll();
		};

		list.style.setProperty("--thread", "0");
		update();
		// Only now does anything hide: before this (no JS, slow hydration)
		// the whole story is visible and the thread fully drawn.
		list.dataset.ready = "true";
		window.addEventListener("scroll", onScroll, { passive: true });
		window.addEventListener("resize", onResize);
		return () => {
			if (frame) cancelAnimationFrame(frame);
			window.removeEventListener("scroll", onScroll);
			window.removeEventListener("resize", onResize);
		};
	}, []);

	const threadClass =
		"absolute top-2 bottom-2 left-[19px] w-px [height:var(--thread-end,auto)] md:left-1/2 md:-translate-x-1/2";

	return (
		// The thread lines sit beside the list, not inside it: an <ol> may only
		// contain <li>s, or the accessibility tree reads as malformed.
		<div ref={listRef} data-timeline className="group/list relative mx-auto max-w-5xl">
			<span aria-hidden className={`${threadClass} bg-sp-gold/25`} />
			<span
				aria-hidden
				className={`${threadClass} origin-top bg-sp-gold group-data-[ready=true]/list:scale-y-(--thread)`}
			/>
		<ol className="relative">
			{items.map((item, i) => {
				const right = i % 2 === 1;
				return (
					<li
						key={item.id}
						data-stop
						className="group/stop relative grid pb-16 pl-14 last:pb-0 md:grid-cols-2 md:gap-x-20 md:pb-24 md:pl-0"
					>
						{/* Node on the thread: a gold dot, or the cross that ends it */}
						{item.closing ? (
							<span
								aria-hidden
								data-cross
								className="absolute top-1 left-[13px] flex h-[22px] w-[13px] items-center justify-center text-sp-gold transition-opacity duration-700 group-data-[state=waiting]/stop:opacity-30 md:left-1/2 md:-translate-x-1/2"
							>
								<svg viewBox="0 0 12 16" className="h-[18px] w-[13px]" fill="currentColor">
									<path d="M5 0h2v5h5v2H7v9H5V7H0V5h5z" />
								</svg>
							</span>
						) : (
							<span
								aria-hidden
								className="absolute top-3 left-[12px] flex size-[15px] items-center justify-center rounded-full border border-sp-gold bg-sp-parchment transition-colors duration-500 group-data-[state=waiting]/stop:border-sp-gold/60 md:left-1/2 md:-translate-x-1/2"
							>
								<span className="size-[7px] rounded-full bg-sp-gold transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-data-[state=waiting]/stop:scale-0" />
							</span>
						)}

						{/* Year: inscribed (wiped in) on arrival, then rides beside its story */}
						<p
							className={`font-display leading-none font-bold text-sp-gold-text tabular-nums transition-[clip-path] duration-1000 ease-[cubic-bezier(0.16,1,0.3,1)] group-data-[state=waiting]/stop:[clip-path:inset(0_100%_0_0)] md:pt-1 ${
								item.closing ? "text-4xl md:text-5xl" : "text-5xl md:text-6xl"
							} ${right ? "md:col-start-1 md:row-start-1 md:text-right" : "md:col-start-2 md:row-start-1"}`}
						>
							{item.year}
						</p>

						{/* The story */}
						<div
							className={`mt-4 transition-[opacity,translate] delay-150 duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-data-[state=waiting]/stop:translate-y-6 group-data-[state=waiting]/stop:opacity-0 md:mt-0 md:row-span-2 ${
								right ? "md:col-start-2 md:row-start-1" : "md:col-start-1 md:row-start-1 md:text-right"
							}`}
						>
							<h3
								className={`text-2xl font-semibold text-balance text-sp-green md:text-[1.75rem] ${
									item.closing ? "font-display tracking-normal" : "tracking-tight"
								}`}
							>
								{item.title}
							</h3>
							{item.body && (
								<p className="mt-3 text-lg leading-relaxed text-pretty text-sp-muted">{item.body}</p>
							)}
						</div>

						{/* Photo: under the year on wide screens, so both sides of the
						    thread carry the story; after the text on phones. */}
						{item.imageUrl && (
							<div
								className={`mt-6 overflow-hidden rounded-2xl shadow-lg ring-1 shadow-black/10 ring-sp-gold/20 transition-opacity delay-300 duration-700 group-data-[state=waiting]/stop:opacity-0 md:row-start-2 ${
									right ? "md:col-start-1" : "md:col-start-2"
								}`}
							>
								{/* eslint-disable-next-line @next/next/no-img-element */}
								<img
									src={item.imageUrl}
									alt={`${item.title}, ${item.year}`}
									loading="lazy"
									className="aspect-4/3 w-full object-cover transition-transform duration-[1.6s] ease-out group-data-[state=waiting]/stop:scale-105"
								/>
							</div>
						)}
					</li>
				);
			})}
		</ol>
		</div>
	);
}
