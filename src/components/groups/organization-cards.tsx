"use client";
// /organizations: the parish's groups as picture cards (the same cards as
// the About page), with each group's name set on the bottom of its card.
// Choosing a card opens a panel with the group's full details: mission,
// meeting schedule, leadership, and how to join.
//
// Each card keeps the #org-<id> anchor the home and About pages link to;
// arriving with that hash opens the group's panel straight away. The panel
// is a native <dialog>, so focus, Esc and the backdrop come for free.
import { useEffect, useRef, useState } from "react";
import type { Organization } from "@/types/database";
import { Reveal } from "@/components/reveal";
import { CloseIcon } from "@/components/icons";
import { GroupCardMedia } from "./group-card-media";

export function OrganizationCards({ groups }: { groups: Organization[] }) {
	const dialogRef = useRef<HTMLDialogElement>(null);
	const [openId, setOpenId] = useState<string | null>(null);
	const open = groups.find((g) => g.id === openId) ?? null;

	function show(id: string) {
		setOpenId(id);
		dialogRef.current?.showModal();
		history.replaceState(null, "", `#org-${id}`);
	}

	function close() {
		dialogRef.current?.close();
	}

	// Deep links from the home and About pages.
	useEffect(() => {
		const id = window.location.hash.replace(/^#org-/, "");
		if (!id || !groups.some((g) => g.id === id)) return;
		document.getElementById(`org-${id}`)?.scrollIntoView({ block: "center" });
		const frame = requestAnimationFrame(() => show(id));
		return () => cancelAnimationFrame(frame);
		// Run once, on arrival.
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, []);

	const facts = open
		? ([
				["Our mission", open.mission],
				["Meeting schedule", open.meeting_schedule],
				["Leadership", open.leadership_contacts],
				["How to join", open.how_to_join],
			].filter((f) => Boolean(f[1])) as [string, string][])
		: [];

	return (
		<>
			<ul className="grid grid-cols-2 gap-4 md:grid-cols-3 md:gap-6 lg:grid-cols-4">
				{groups.map((group, i) => (
					<li key={group.id} id={`org-${group.id}`} className="scroll-mt-28">
						<Reveal delay={Math.min(i, 7) * 70}>
							<button
								type="button"
								onClick={() => show(group.id)}
								aria-haspopup="dialog"
								className="group relative block aspect-4/5 w-full overflow-hidden rounded-2xl text-left shadow-lg ring-1 shadow-black/10 ring-sp-gold/20 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sp-gold"
							>
								<GroupCardMedia name={group.name} image={group.image_url} emblemHigh />
								{/* Name on the card, over a shade that keeps it legible on any photo. */}
								<span
									aria-hidden
									className="absolute inset-x-0 bottom-0 h-2/3 bg-linear-to-t from-[#0b1f14]/90 via-[#0b1f14]/45 to-transparent"
								/>
								<span className="absolute inset-x-0 bottom-0 p-3.5 md:p-5">
									<span className="block font-display text-base leading-tight font-semibold text-balance text-sp-parchment sm:text-lg md:text-xl">
										{group.name}
									</span>
									{group.meeting_schedule && (
										<span className="mt-1.5 block text-xs leading-snug text-sp-parchment/75 md:text-sm">
											{group.meeting_schedule}
										</span>
									)}
									<span className="mt-2.5 hidden items-center gap-1.5 text-xs font-medium text-sp-gold-light sm:inline-flex">
										<span className="h-px w-5 bg-sp-gold-light/70 transition-all duration-300 group-hover:w-8" />
										Learn more
									</span>
								</span>
							</button>
						</Reveal>
					</li>
				))}
			</ul>

			<dialog
				ref={dialogRef}
				aria-labelledby="group-title"
				onClose={() => {
					setOpenId(null);
					history.replaceState(null, "", window.location.pathname);
				}}
				onClick={(e) => {
					if (e.target === e.currentTarget) close();
				}}
				className="m-auto max-h-[calc(100dvh-32px)] w-[calc(100%-32px)] max-w-2xl overflow-y-auto rounded-3xl bg-white p-0 text-sp-ink shadow-2xl shadow-black/20 backdrop:bg-[#0b1f14]/60 backdrop:backdrop-blur-[2px] open:animate-[rsvp-in_220ms_cubic-bezier(0.16,1,0.3,1)]"
			>
				{open && (
					<article>
						{open.image_url && (
							// eslint-disable-next-line @next/next/no-img-element
							<img src={open.image_url} alt={open.name} className="aspect-16/9 w-full object-cover" />
						)}
						<div className="p-6 md:p-10">
							<div className="flex items-start justify-between gap-4">
								<h2 id="group-title" className="font-display text-2xl leading-tight font-semibold text-balance text-sp-green md:text-3xl">
									{open.name}
								</h2>
								<button
									type="button"
									onClick={close}
									aria-label="Close"
									className="-mt-1 -mr-2 flex size-9 shrink-0 items-center justify-center rounded-full text-sp-muted transition hover:bg-sp-sage/40 hover:text-sp-ink"
								>
									<CloseIcon className="size-5" />
								</button>
							</div>
							<span aria-hidden className="mt-5 block h-0.5 w-14 bg-sp-gold" />
							{open.description && (
								<p className="mt-6 text-lg leading-relaxed text-pretty text-sp-muted">{open.description}</p>
							)}
							{facts.length > 0 && (
								<dl className="mt-8 grid gap-x-10 gap-y-6 sm:grid-cols-2">
									{facts.map(([label, value]) => (
										<div key={label} className="border-t border-sp-gold/30 pt-4">
											<dt className="text-sm text-sp-muted">{label}</dt>
											<dd className="mt-1 leading-relaxed text-sp-ink">{value}</dd>
										</div>
									))}
								</dl>
							)}
							{!open.description && facts.length === 0 && (
								<p className="mt-6 text-lg text-sp-muted">
									Ask at the parish office to find out more about this group and how to join.
								</p>
							)}
						</div>
					</article>
				)}
			</dialog>
		</>
	);
}
