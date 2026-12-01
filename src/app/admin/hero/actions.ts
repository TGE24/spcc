"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { deleteImageByUrl, uploadImage } from "@/lib/storage";
import type { HeroSlide } from "@/types/database";

// New slides are appended after the current highest sort_order, so moves
// can safely swap distinct, already-unique values (see moveHeroSlide).
export async function addHeroSlide(formData: FormData) {
  const image = formData.get("image");
  if (!(image instanceof File) || image.size === 0) {
    redirect(`/admin/hero?error=${encodeURIComponent("Please choose an image to upload.")}`);
  }

  const uploaded = await uploadImage(image, "hero");
  if (!uploaded.ok) {
    redirect(`/admin/hero?error=${encodeURIComponent(uploaded.error)}`);
  }
  const imageUrl = uploaded.url;

  const heading = String(formData.get("heading") ?? "").trim() || null;
  const subheading = String(formData.get("subheading") ?? "").trim() || null;

  const supabase = await createClient();
  const { data: top } = await supabase
    .from("hero_slides")
    .select("sort_order")
    .order("sort_order", { ascending: false })
    .limit(1)
    .maybeSingle<{ sort_order: number }>();

  const { error: insertError } = await supabase.from("hero_slides").insert({
    image_url: imageUrl,
    heading,
    subheading,
    sort_order: (top?.sort_order ?? -1) + 1,
  });

  revalidatePath("/admin/hero");
  revalidatePath("/");

  if (insertError) {
    // The file made it into Storage but the row failed (RLS, a bad
    // constraint, a transient DB error) — clean up the now-orphaned
    // upload rather than leaving a file nothing points to, and surface
    // the failure instead of silently doing nothing (the previous
    // version of this action didn't check this error at all).
    await deleteImageByUrl(imageUrl);
    redirect(`/admin/hero?error=${encodeURIComponent("Upload succeeded, but saving the slide failed: " + insertError.message)}`);
  }
}

export async function deleteHeroSlide(id: string) {
  const supabase = await createClient();
  const { data: slide } = await supabase
    .from("hero_slides")
    .delete()
    .eq("id", id)
    .select()
    .single<HeroSlide>();

  revalidatePath("/admin/hero");
  revalidatePath("/");

  // Best-effort — the row is already gone either way; this just keeps the
  // bucket from accumulating files nothing points to anymore.
  if (slide) {
    await deleteImageByUrl(slide.image_url);
    if (slide.poster_url) await deleteImageByUrl(slide.poster_url);
  }
}

// Video slides (0013). The browser has already converted the video and
// uploaded it and its poster to Storage (src/lib/hero-video.ts), so only
// their URLs arrive here. They must point into our own bucket's hero
// folder: the hero can't be pointed at someone else's file.
function isOurHeroFile(url: string, ext: string) {
  const base = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/site-images/hero/`;
  return url.startsWith(base) && !url.slice(base.length).includes("/") && url.endsWith(ext);
}

export async function addHeroVideoSlide(formData: FormData) {
  const videoUrl = String(formData.get("video_url") ?? "");
  const posterUrl = String(formData.get("poster_url") ?? "");
  if (!isOurHeroFile(videoUrl, ".mp4") || !isOurHeroFile(posterUrl, ".webp")) {
    redirect(`/admin/hero?error=${encodeURIComponent("That video upload didn't complete. Please try again.")}`);
  }

  const heading = String(formData.get("heading") ?? "").trim() || null;
  const subheading = String(formData.get("subheading") ?? "").trim() || null;

  const supabase = await createClient();
  const { data: top } = await supabase
    .from("hero_slides")
    .select("sort_order")
    .order("sort_order", { ascending: false })
    .limit(1)
    .maybeSingle<{ sort_order: number }>();

  const { error } = await supabase.from("hero_slides").insert({
    image_url: videoUrl,
    poster_url: posterUrl,
    media_type: "video",
    heading,
    subheading,
    sort_order: (top?.sort_order ?? -1) + 1,
  });

  revalidatePath("/admin/hero");
  revalidatePath("/");

  if (error) {
    await Promise.all([deleteImageByUrl(videoUrl), deleteImageByUrl(posterUrl)]);
    redirect(`/admin/hero?error=${encodeURIComponent("Upload succeeded, but saving the slide failed: " + error.message)}`);
  }
  redirect("/admin/hero?saved=1");
}

export async function moveHeroSlide(id: string, direction: "up" | "down") {
  const supabase = await createClient();
  const { data: slides } = await supabase
    .from("hero_slides")
    .select("id, sort_order")
    .order("sort_order", { ascending: true })
    .returns<{ id: string; sort_order: number }[]>();

  if (!slides) return;
  const index = slides.findIndex((s) => s.id === id);
  const swapIndex = direction === "up" ? index - 1 : index + 1;
  if (index === -1 || swapIndex < 0 || swapIndex >= slides.length) return;

  const current = slides[index];
  const swapWith = slides[swapIndex];

  await Promise.all([
    supabase.from("hero_slides").update({ sort_order: swapWith.sort_order }).eq("id", current.id),
    supabase.from("hero_slides").update({ sort_order: current.sort_order }).eq("id", swapWith.id),
  ]);

  revalidatePath("/admin/hero");
  revalidatePath("/");
}

// hero_settings is a single row, upserted by id like priest_message. Blank
// fields save as null, which puts the built-in copy back (src/lib/hero.ts).
export async function saveHeroDefaults(formData: FormData) {
  const supabase = await createClient();

  const id = String(formData.get("id") ?? "") || undefined;
  const heading = String(formData.get("heading") ?? "").trim() || null;
  const subheading = String(formData.get("subheading") ?? "").trim() || null;

  const { error } = id
    ? await supabase
        .from("hero_settings")
        .update({ heading, subheading, updated_at: new Date().toISOString() })
        .eq("id", id)
    : await supabase.from("hero_settings").insert({ heading, subheading });

  revalidatePath("/admin/hero");
  revalidatePath("/");

  if (error) {
    redirect(`/admin/hero?error=${encodeURIComponent("Saving the default headline failed: " + error.message)}`);
  }
  redirect("/admin/hero?saved=1");
}
