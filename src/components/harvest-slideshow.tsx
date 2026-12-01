"use client";
// Home page Harvest photos as a slideshow: the main frame slides to the
// next photo every few seconds, and the small inset over its corner shows
// the one coming up (click it to go there). Dots jump to any photo.
//
// Pauses while hovered or focused so nobody fights the timer, and doesn't
// auto-advance at all for visitors who prefer reduced motion (they can
// still use the dots and the inset).
import Image from "next/image";
import { useCallback, useEffect, useState } from "react";

const INTERVAL_MS = 5000;
const ALT = "Parishioners at a past Harvest Thanksgiving celebration";

export function HarvestSlideshow({ images }: { images: string[] }) {
	const [index, setIndex] = useState(0);
	const [paused, setPaused] = useState(false);
	const count = images.length;
	const next = (index + 1) % count;

	useEffect(() => {
		if (paused || count < 2) return;
		if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
		const id = setInterval(() => setIndex((i) => (i + 1) % count), INTERVAL_MS);
		return () => clearInterval(id);
	}, [paused, count]);

	const goTo = useCallback((i: number) => setIndex(((i % count) + count) % count), [count]);

	return (
		<div
			className="relative pb-10 sm:pr-10 sm:pb-14"
			onMouseEnter={() => setPaused(true)}
			onMouseLeave={() => setPaused(false)}
			onFocus={() => setPaused(true)}
			onBlur={() => setPaused(false)}
			role="region"
			aria-roledescription="carousel"
			aria-label="Harvest Thanksgiving photos"
		>
			<div className="relative overflow-hidden rounded-3xl shadow-xl shadow-black/10">
				<ul
					className="flex transition-transform duration-[900ms] ease-[cubic-bezier(0.65,0,0.35,1)]"
					style={{ transform: `translateX(-${index * 100}%)` }}
				>
					{images.map((src, i) => (
						<li
							key={src + i}
							className="w-full shrink-0"
							aria-roledescription="slide"
							aria-label={`${i + 1} of ${count}`}
							aria-hidden={i !== index}
						>
							<div className="relative aspect-4/3 overflow-hidden">
								<Image
									src={src}
									alt={ALT}
									fill
									sizes="(min-width: 1024px) 560px, 100vw"
									className={`object-cover transition-transform duration-[6s] ease-out ${
										i === index ? "scale-105" : "scale-100"
									}`}
								/>
							</div>
						</li>
					))}
				</ul>

				<div className="absolute right-0 bottom-4 left-0 flex justify-center gap-2 sm:justify-start sm:pl-5">
					{images.map((src, i) => (
						<button
							key={src + i}
							type="button"
							aria-label={`Show photo ${i + 1}`}
							aria-current={i === index}
							onClick={() => goTo(i)}
							className={`h-2 rounded-full shadow-sm shadow-black/30 transition-all duration-300 ${
								i === index ? "w-6 bg-white" : "w-2 bg-white/55 hover:bg-white/85"
							}`}
						/>
					))}
				</div>
			</div>

			{/* Inset: the photo coming up next. On small screens it would crowd
			    the main frame, so it only appears from sm up. */}
			<button
				type="button"
				onClick={() => goTo(next)}
				aria-label="Next photo"
				className="group absolute right-0 bottom-0 hidden w-2/5 overflow-hidden rounded-2xl shadow-lg ring-8 shadow-black/15 ring-background focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sp-gold sm:block"
			>
				<span className="relative block aspect-square">
					{images.map((src, i) => (
						<Image
							key={src + i}
							src={src}
							alt=""
							fill
							sizes="240px"
							className={`object-cover transition-[opacity,transform] duration-700 ease-out group-hover:scale-105 ${
								i === next ? "opacity-100" : "opacity-0"
							}`}
						/>
					))}
				</span>
			</button>
		</div>
	);
}
