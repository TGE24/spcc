"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { deleteImageByUrl, uploadImage } from "@/lib/storage";
import type { ParishMilestone } from "@/types/database";

// parish_history is a single row (content = newline-separated paragraphs,
// rendered as one paragraph per line on /about). Upsert-by-id so repeated
// saves update the same row instead of accumulating duplicates.
export async function saveHistory(formData: FormData) {
  const supabase = await createClient();

  const id = String(formData.get("id") ?? "") || undefined;
  const content = String(formData.get("content") ?? "");
  const founding_date = String(formData.get("founding_date") ?? "") || null;
  const founding_priest = String(formData.get("founding_priest") ?? "") || null;

  if (id) {
    await supabase
      .from("parish_history")
      .update({ content, founding_date, founding_priest, updated_at: new Date().toISOString() })
      .eq("id", id);
  } else {
    await supabase.from("parish_history").insert({ content, founding_date, founding_priest });
  }

  revalidatePath("/admin/history");
  revalidatePath("/about");
}

// Timeline milestones (0012). The photo is optional; when the row fails to
// save, the just-uploaded photo is removed so it doesn't sit orphaned in
// Storage.
export async function addMilestone(formData: FormData) {
  const fail = (message: string): never =>
    redirect(`/admin/history?error=${encodeURIComponent(message)}#milestones`);

  const year = Number(String(formData.get("year") ?? "").trim());
  const title = String(formData.get("title") ?? "").trim();
  const body = String(formData.get("body") ?? "").trim() || null;
  const thisYear = new Date().getFullYear();

  if (!title) fail("Give the milestone a short title.");
  if (!Number.isInteger(year) || year < 1800 || year > thisYear) {
    fail(`Enter a year between 1800 and ${thisYear}.`);
  }

  let image_url: string | null = null;
  const image = formData.get("image");
  if (image instanceof File && image.size > 0) {
    const uploaded = await uploadImage(image, "history");
    if (!uploaded.ok) fail(uploaded.error);
    else image_url = uploaded.url;
  }

  const supabase = await createClient();
  const { error } = await supabase.from("parish_milestones").insert({ year, title, body, image_url });

  revalidatePath("/admin/history");
  revalidatePath("/about");

  if (error) {
    if (image_url) await deleteImageByUrl(image_url);
    fail(`Saving the milestone failed: ${error.message}`);
  }
  redirect("/admin/history?added=1#milestones");
}

export async function deleteMilestone(id: string) {
  const supabase = await createClient();
  const { data: milestone } = await supabase
    .from("parish_milestones")
    .delete()
    .eq("id", id)
    .select()
    .maybeSingle<ParishMilestone>();

  revalidatePath("/admin/history");
  revalidatePath("/about");

  if (milestone?.image_url) await deleteImageByUrl(milestone.image_url);
}
