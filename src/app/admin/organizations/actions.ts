"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { deleteImageByUrl, uploadImage } from "@/lib/storage";
import type { Organization } from "@/types/database";

function revalidateGroups() {
  revalidatePath("/admin/organizations");
  revalidatePath("/organizations");
  revalidatePath("/about");
  revalidatePath("/");
}

function fail(message: string): never {
  redirect(`/admin/organizations?error=${encodeURIComponent(message)}`);
}

function photoFrom(formData: FormData) {
  const file = formData.get("image");
  return file instanceof File && file.size > 0 ? file : null;
}

// The photo (0014) is optional. If the group fails to save, the
// just-uploaded photo is removed so it doesn't sit orphaned in Storage.
export async function addOrganization(formData: FormData) {
  let image_url: string | null = null;
  const photo = photoFrom(formData);
  if (photo) {
    const uploaded = await uploadImage(photo, "organizations");
    if (!uploaded.ok) fail(uploaded.error);
    image_url = uploaded.url;
  }

  const supabase = await createClient();
  const { error } = await supabase.from("organizations").insert({
    name: String(formData.get("name")),
    description: String(formData.get("description") ?? "") || null,
    mission: String(formData.get("mission") ?? "") || null,
    meeting_schedule: String(formData.get("meeting_schedule") ?? "") || null,
    leadership_contacts: String(formData.get("leadership_contacts") ?? "") || null,
    how_to_join: String(formData.get("how_to_join") ?? "") || null,
    image_url,
  });

  revalidateGroups();

  if (error) {
    if (image_url) await deleteImageByUrl(image_url);
    fail(`Saving the group failed: ${error.message}`);
  }
}

// Adds or replaces an existing group's photo. The old file is removed only
// once the row points at the new one.
export async function setOrganizationPhoto(id: string, formData: FormData) {
  const photo = photoFrom(formData);
  if (!photo) fail("Choose a photo to upload.");

  const supabase = await createClient();
  const { data: existing } = await supabase
    .from("organizations")
    .select("image_url")
    .eq("id", id)
    .maybeSingle<Pick<Organization, "image_url">>();
  if (!existing) fail("That group no longer exists.");

  const uploaded = await uploadImage(photo, "organizations");
  if (!uploaded.ok) fail(uploaded.error);

  const { error } = await supabase.from("organizations").update({ image_url: uploaded.url }).eq("id", id);
  revalidateGroups();

  if (error) {
    await deleteImageByUrl(uploaded.url);
    fail(`Saving the photo failed: ${error.message}`);
  }
  if (existing.image_url) await deleteImageByUrl(existing.image_url);
}

export async function removeOrganizationPhoto(id: string) {
  const supabase = await createClient();
  const { data: existing } = await supabase
    .from("organizations")
    .select("image_url")
    .eq("id", id)
    .maybeSingle<Pick<Organization, "image_url">>();
  const { error } = await supabase.from("organizations").update({ image_url: null }).eq("id", id);
  revalidateGroups();
  if (!error && existing?.image_url) await deleteImageByUrl(existing.image_url);
}

export async function deleteOrganization(id: string) {
  const supabase = await createClient();
  const { data: org } = await supabase
    .from("organizations")
    .delete()
    .eq("id", id)
    .select("image_url")
    .maybeSingle<Pick<Organization, "image_url">>();

  revalidateGroups();

  if (org?.image_url) await deleteImageByUrl(org.image_url);
}
