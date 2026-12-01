// Admin: Parish History (PRD §5.3 admin features). Two parts, both shown
// on /about:
//  - the history text (single record, one paragraph per line), with the
//    founding date and priest; the page shows default text until it's saved;
//  - dated milestones (0012) that make up the page's timeline.
import { createClient } from "@/lib/supabase/server";
import type { ParishHistory, ParishMilestone } from "@/types/database";
import { addMilestone, deleteMilestone, saveHistory } from "./actions";
import {
  AdminAlert,
  AdminButton,
  AdminCard,
  AdminEmptyState,
  AdminFileInput,
  AdminInput,
  AdminLabel,
  AdminPageHeader,
  AdminSectionLabel,
  AdminTextarea,
} from "@/components/admin/ui";

export default async function AdminHistoryPage({
  searchParams,
}: {
  searchParams?: Promise<{ error?: string; added?: string }>;
} = {}) {
  const { error, added } = (await searchParams) ?? {};
  const supabase = await createClient();
  const [{ data: history }, { data: milestones }] = await Promise.all([
    supabase.from("parish_history").select("*").limit(1).maybeSingle<ParishHistory>(),
    supabase
      .from("parish_milestones")
      .select("*")
      .order("year", { ascending: true })
      .order("created_at", { ascending: true })
      .returns<ParishMilestone[]>(),
  ]);
  const thisYear = new Date().getFullYear();

  return (
    <div className="max-w-2xl space-y-8">
      <AdminPageHeader
        title="Parish History"
        description="The story told on the public About page: the history text below, and a timeline of dated milestones."
      />

      <AdminCard>
        <AdminSectionLabel>History text</AdminSectionLabel>
        <form action={saveHistory} className="grid gap-4">
          <input type="hidden" name="id" defaultValue={history?.id ?? ""} />
          <div>
            <AdminLabel htmlFor="content">One paragraph per line</AdminLabel>
            <AdminTextarea
              id="content"
              name="content"
              rows={8}
              placeholder={"Our parish was founded with...\nOver the years, we have grown...\nToday, we continue to..."}
              defaultValue={history?.content ?? ""}
            />
            <p className="mt-1.5 text-xs text-neutral-500">
              Until you save something here, the About page shows general placeholder text.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <AdminLabel htmlFor="founding_date">Founding date</AdminLabel>
              <AdminInput id="founding_date" name="founding_date" type="date" defaultValue={history?.founding_date ?? ""} />
            </div>
            <div>
              <AdminLabel htmlFor="founding_priest">Founding priest</AdminLabel>
              <AdminInput
                id="founding_priest"
                name="founding_priest"
                placeholder="Optional"
                defaultValue={history?.founding_priest ?? ""}
              />
            </div>
          </div>
          <div>
            <AdminButton type="submit">Save</AdminButton>
          </div>
        </form>
      </AdminCard>

      <section id="milestones" className="scroll-mt-8 space-y-4">
        <AdminCard>
          <AdminSectionLabel>Add a milestone</AdminSectionLabel>
          <p className="-mt-2 mb-4 text-sm text-neutral-400">
            Each milestone becomes a stop on the About page timeline, in year order. A photo is optional
            but brings the story to life.
          </p>
          {error && <AdminAlert>{error}</AdminAlert>}
          {added && <AdminAlert tone="success">Milestone added to the timeline.</AdminAlert>}
          <form action={addMilestone} className="grid gap-4">
            <div className="grid gap-4 sm:grid-cols-[8rem_1fr]">
              <div>
                <AdminLabel htmlFor="year">Year</AdminLabel>
                <AdminInput id="year" name="year" type="number" inputMode="numeric" min={1800} max={thisYear} required />
              </div>
              <div>
                <AdminLabel htmlFor="title">Title</AdminLabel>
                <AdminInput id="title" name="title" required placeholder="e.g. First Mass celebrated in Basorun" />
              </div>
            </div>
            <div>
              <AdminLabel htmlFor="body">What happened (optional)</AdminLabel>
              <AdminTextarea id="body" name="body" rows={3} />
            </div>
            <div>
              <AdminLabel htmlFor="milestone-image">Photo (optional)</AdminLabel>
              <AdminFileInput id="milestone-image" name="image" accept="image/jpeg,image/png,image/webp,image/gif" />
            </div>
            <div>
              <AdminButton type="submit">Add Milestone</AdminButton>
            </div>
          </form>
        </AdminCard>

        {milestones && milestones.length > 0 ? (
          <ol className="space-y-3">
            {milestones.map((m) => (
              <li key={m.id}>
                <AdminCard className="flex items-start gap-4">
                  {m.image_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={m.image_url} alt="" className="size-16 shrink-0 rounded-lg object-cover" />
                  ) : (
                    <span className="flex size-16 shrink-0 items-center justify-center rounded-lg border border-white/10 font-display text-lg text-neutral-300">
                      {m.year}
                    </span>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-medium text-brand-700">{m.year}</p>
                    <p className="font-medium text-neutral-100">{m.title}</p>
                    {m.body && <p className="mt-1 text-sm text-neutral-400">{m.body}</p>}
                  </div>
                  <form action={deleteMilestone.bind(null, m.id)}>
                    <AdminButton variant="danger">Delete</AdminButton>
                  </form>
                </AdminCard>
              </li>
            ))}
          </ol>
        ) : (
          <AdminEmptyState>No milestones yet. The About page shows the history text on its own until you add some.</AdminEmptyState>
        )}
      </section>
    </div>
  );
}
