// Parish Projects (PRD §5.9): what the parish is building, with budgets and
// progress, managed from /admin/projects. Each project is a gold-ruled
// entry with its facts set out beside the description.
import type { Metadata } from "next";
import { createPublicClient as createClient } from "@/lib/supabase/public";
import { safeQuery } from "@/lib/supabase/safe-query";
import type { Project } from "@/types/database";
import { SiteFooter } from "@/components/site-footer";
import { Reveal } from "@/components/reveal";
import { PageHero } from "@/components/page/page-hero";
import { WelcomeClose } from "@/components/page/welcome-close";

// Cached, rebuilt in the background at most every 5 minutes, and straight
// away when staff save a change (revalidatePath in the admin actions).
export const revalidate = 300;

export const metadata: Metadata = {
	title: "Parish Projects",
	description: "Ongoing and completed projects at Saint Patrick Parish, with budgets and progress updates.",
	alternates: { canonical: "/projects" },
};

export default async function ProjectsPage() {
	const supabase = await createClient();
	const projects = await safeQuery(
		supabase.from("projects").select("*").order("created_at", { ascending: false }).returns<Project[]>(),
	);

	return (
		<main className="flex-1">
			<PageHero
				title="Parish Projects"
				slot="projects/hero"
				subtitle="See what we’re building together as a community."
			/>

			<section className="max-w-360 mx-auto px-6 py-20 md:px-25 md:py-24">
				<div className="mx-auto max-w-5xl">
					{!projects || projects.length === 0 ? (
						<p className="border-y border-sp-gold/40 py-10 text-center text-lg text-sp-muted">
							No projects posted yet — check back soon.
						</p>
					) : (
						<ul className="border-t border-sp-gold/40">
							{projects.map((project, i) => (
								<li key={project.id} className="border-b border-sp-gold/40">
									<Reveal
										delay={Math.min(i, 5) * 80}
										className="grid gap-8 py-10 md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] md:gap-14 md:py-12"
									>
										<div>
											<h2 className="font-display text-2xl font-semibold text-balance text-sp-green md:text-3xl">
												{project.title}
											</h2>
											{project.description && (
												<p className="mt-4 text-lg leading-relaxed text-pretty text-sp-muted">{project.description}</p>
											)}
										</div>
										{(project.budget_details || project.progress_update) && (
											<dl className="divide-y divide-sp-gold/30 self-start border-y border-sp-gold/30">
												{project.budget_details && (
													<div className="py-4">
														<dt className="text-sm text-sp-muted">Budget</dt>
														<dd className="mt-1 text-sp-ink">{project.budget_details}</dd>
													</div>
												)}
												{project.progress_update && (
													<div className="py-4">
														<dt className="text-sm text-sp-muted">Progress</dt>
														<dd className="mt-1 text-sp-ink">{project.progress_update}</dd>
													</div>
												)}
											</dl>
										)}
									</Reveal>
								</li>
							))}
						</ul>
					)}
				</div>
			</section>

			<WelcomeClose primary={{ href: "/harvest", label: "Support through the Harvest" }} />
			<SiteFooter />
		</main>
	);
}
