// Shared look for the public request forms (Mass booking, baptism request,
// harvest pledge): the form sits on a white "paper" panel ringed in gold,
// like the letter half of the priest's-message card, with brand-toned
// fields and notices.
import type { ReactNode } from "react";

export const inputClass =
	"w-full rounded-xl border border-sp-gold/40 bg-white px-4 py-3 text-base text-sp-ink placeholder:text-sp-muted/60 transition-colors duration-200 focus:border-sp-green focus:outline-none focus:ring-4 focus:ring-sp-green/10";

export const labelClass = "mb-1.5 block text-sm font-medium text-sp-ink";

export const submitClass =
	"w-full rounded-full bg-sp-green px-7 py-4 text-base font-medium text-sp-parchment shadow-[0_8px_20px_-10px_rgba(18,52,29,0.6)] hover:bg-sp-vestment";

export function FormPanel({ children, className = "" }: { children: ReactNode; className?: string }) {
	return (
		<div className={`rounded-3xl bg-white p-6 shadow-xl ring-1 shadow-black/5 ring-sp-gold/25 md:p-10 ${className}`}>
			{children}
		</div>
	);
}

export function FormNotice({ tone, children }: { tone: "success" | "error"; children: ReactNode }) {
	return (
		<div
			role={tone === "success" ? "status" : "alert"}
			className={`mb-8 rounded-2xl border px-5 py-4 text-sm leading-relaxed ${
				tone === "success"
					? "border-sp-green/15 bg-sp-sage/40 font-medium text-sp-green"
					: "border-red-200 bg-red-50 font-medium text-red-800"
			}`}
		>
			{children}
		</div>
	);
}

/** A numbered "what happens next" list, set beside a form. */
export function Steps({ steps }: { steps: { title: string; body: string }[] }) {
	return (
		<ol className="mt-10 space-y-6">
			{steps.map((step, i) => (
				<li key={step.title} className="flex gap-5">
					<span
						aria-hidden
						className="flex size-11 shrink-0 items-center justify-center rounded-full border border-sp-gold/60 bg-white font-display text-lg font-bold text-sp-green"
					>
						{i + 1}
					</span>
					<div>
						<p className="font-semibold text-sp-ink">{step.title}</p>
						<p className="mt-1 leading-relaxed text-sp-muted">{step.body}</p>
					</div>
				</li>
			))}
		</ol>
	);
}
