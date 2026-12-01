// The picture part of a parish group card, shared by the About page and
// /organizations: the group's photo, or, before one is added, a St. Patrick
// Green panel with the parish emblem over the faint brand-mark texture.
// Fills its (relative, sized) parent; zooms gently on group-hover. With
// `emblemHigh` the emblem sits in the upper part, clear of a name set on
// the card.
export function GroupCardMedia({
	name,
	image,
	emblemHigh = false,
}: {
	name: string;
	image: string | null;
	/** Sit the emblem in the upper part, leaving room for a name on the card. */
	emblemHigh?: boolean;
}) {
	return image ? (
		// eslint-disable-next-line @next/next/no-img-element
		<img
			src={image}
			alt={name}
			loading="lazy"
			className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
		/>
	) : (
		<div
			className={`absolute inset-0 flex justify-center bg-sp-green ${emblemHigh ? "items-start pt-[16%]" : "items-center"}`}
		>
			<div
				aria-hidden
				className="absolute inset-0 bg-[url('/brand/pattern-mark.svg')] bg-size-[112px_112px] opacity-[0.1] [mask-image:radial-gradient(closest-side,transparent_35%,#000)]"
			/>
			{/* The emblem: the kit's logo for placements between 48px and the seal's 120px minimum. */}
			{/* eslint-disable-next-line @next/next/no-img-element */}
			<img
				src="/brand/emblem-256.webp"
				alt=""
				className="relative size-20 rounded-full ring-2 ring-sp-gold/50 ring-offset-4 ring-offset-sp-green transition-transform duration-700 ease-out group-hover:scale-105 md:size-24"
			/>
		</div>
	);
}
