// The rule-and-cross ornament from the home hero: two fading gold rules
// either side of a small Latin cross. Takes its colour from `currentColor`
// (Light Gold on dark, Mitre Gold on light).
export function Ornament({ className = "" }: { className?: string }) {
	return (
		<div aria-hidden className={`flex items-center gap-3 ${className}`}>
			<span className="h-px w-14 bg-linear-to-r from-transparent to-current opacity-80 md:w-20" />
			<svg viewBox="0 0 12 16" className="h-4 w-3" fill="currentColor">
				<path d="M5 0h2v5h5v2H7v9H5V7H0V5h5z" />
			</svg>
			<span className="h-px w-14 bg-linear-to-l from-transparent to-current opacity-80 md:w-20" />
		</div>
	);
}
