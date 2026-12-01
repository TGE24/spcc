// Admin: manage Parish Groups & Societies (PRD §5.4 admin features).
import { createClient } from "@/lib/supabase/server";
import type { Organization } from "@/types/database";
import { addOrganization, deleteOrganization, removeOrganizationPhoto, setOrganizationPhoto } from "./actions";
import {
  AdminAlert,
  AdminButton,
  AdminCard,
  AdminEmptyState,
  AdminFileInput,
  AdminInput,
  AdminLabel,
  AdminPageHeader,
  AdminTextarea,
} from "@/components/admin/ui";

export default async function AdminOrganizationsPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  const supabase = await createClient();
  const { data: organizations } = await supabase
    .from("organizations")
    .select("*")
    .order("name")
    .returns<Organization[]>();

  return (
    <div className="max-w-2xl space-y-8">
      <AdminPageHeader
        title="Organizations"
        description="Parish groups and societies shown on the public site. A photo of each group appears on its card on the About page."
      />
      {error && <AdminAlert>{error}</AdminAlert>}

      <AdminCard>
        <h2 className="text-sm font-semibold text-neutral-200">Add a group or society</h2>
        <form action={addOrganization} className="mt-4 grid gap-4">
          <div>
            <AdminLabel htmlFor="name">Name</AdminLabel>
            <AdminInput id="name" name="name" required placeholder="Choir" />
          </div>
          <div>
            <AdminLabel htmlFor="description">Description</AdminLabel>
            <AdminTextarea id="description" name="description" rows={2} />
          </div>
          <div>
            <AdminLabel htmlFor="mission">Mission</AdminLabel>
            <AdminTextarea id="mission" name="mission" rows={2} />
          </div>
          <div>
            <AdminLabel htmlFor="meeting_schedule">Meeting schedule</AdminLabel>
            <AdminInput id="meeting_schedule" name="meeting_schedule" placeholder="Sundays after 10am Mass" />
          </div>
          <div>
            <AdminLabel htmlFor="leadership_contacts">Leadership contacts</AdminLabel>
            <AdminInput id="leadership_contacts" name="leadership_contacts" />
          </div>
          <div>
            <AdminLabel htmlFor="how_to_join">How to join</AdminLabel>
            <AdminInput id="how_to_join" name="how_to_join" />
          </div>
          <div>
            <AdminLabel htmlFor="image">Group photo (optional)</AdminLabel>
            <AdminFileInput id="image" name="image" accept="image/jpeg,image/png,image/webp,image/gif" />
          </div>
          <div>
            <AdminButton type="submit">Add</AdminButton>
          </div>
        </form>
      </AdminCard>

      <div className="space-y-3">
        {!organizations?.length ? (
          <AdminEmptyState>No groups yet.</AdminEmptyState>
        ) : (
          organizations.map((org) => (
            <AdminCard key={org.id} className="space-y-4">
              <div className="flex items-start gap-4">
                {org.image_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={org.image_url} alt="" className="size-16 shrink-0 rounded-lg object-cover" />
                ) : (
                  <span className="flex size-16 shrink-0 items-center justify-center rounded-lg border border-dashed border-white/15 text-[10px] text-neutral-500">
                    No photo
                  </span>
                )}
                <div className="min-w-0 flex-1">
                  <p className="font-medium text-neutral-100">{org.name}</p>
                  {org.description && <p className="mt-1 text-sm text-neutral-400">{org.description}</p>}
                </div>
                <form action={deleteOrganization.bind(null, org.id)}>
                  <AdminButton type="submit" variant="danger">
                    Delete
                  </AdminButton>
                </form>
              </div>
              <div className="flex flex-wrap items-center gap-3 border-t border-white/5 pt-4">
                <form action={setOrganizationPhoto.bind(null, org.id)} className="flex flex-1 flex-wrap items-center gap-3">
                  <AdminFileInput
                    name="image"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    required
                    aria-label={`Photo for ${org.name}`}
                    className="min-w-0 flex-1"
                  />
                  <AdminButton type="submit" variant="subtle">
                    {org.image_url ? "Replace photo" : "Add photo"}
                  </AdminButton>
                </form>
                {org.image_url && (
                  <form action={removeOrganizationPhoto.bind(null, org.id)}>
                    <AdminButton type="submit" variant="danger">
                      Remove photo
                    </AdminButton>
                  </form>
                )}
              </div>
            </AdminCard>
          ))
        )}
      </div>
    </div>
  );
}
