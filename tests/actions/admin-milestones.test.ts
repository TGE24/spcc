import { beforeEach, describe, expect, it, vi } from "vitest";
import { revalidatePath } from "next/cache";
import { addMilestone, deleteMilestone } from "@/app/admin/history/actions";
import { supabase } from "../helpers/supabase";
import { errorParam, form, imageFile, redirectTarget } from "../helpers/next";

vi.mock("@/lib/storage", () => ({
  uploadImage: vi.fn(async () => ({ ok: true, url: "https://cdn/history/new.jpg" })),
  deleteImageByUrl: vi.fn(async () => {}),
}));
const { uploadImage, deleteImageByUrl } = await import("@/lib/storage");

beforeEach(() => {
  vi.mocked(uploadImage).mockClear();
  vi.mocked(deleteImageByUrl).mockClear();
});

const fields = { year: " 1962 ", title: "  First Mass in Basorun ", body: "" };

describe("addMilestone", () => {
  it("saves a trimmed milestone without a photo and returns to the list", async () => {
    const db = supabase();
    const url = await redirectTarget(addMilestone(form(fields)));
    expect(db.callsTo("parish_milestones", "insert")[0].payload).toEqual({
      year: 1962,
      title: "First Mass in Basorun",
      body: null,
      image_url: null,
    });
    expect(uploadImage).not.toHaveBeenCalled();
    expect(revalidatePath).toHaveBeenCalledWith("/about");
    expect(url).toBe("/admin/history?added=1#milestones");
  });

  it("uploads the photo into the history folder", async () => {
    const db = supabase();
    await redirectTarget(addMilestone(form({ ...fields, body: "In a rented hall.", image: imageFile() })));
    expect(uploadImage).toHaveBeenCalledWith(expect.any(File), "history");
    expect(db.callsTo("parish_milestones", "insert")[0].payload).toMatchObject({
      body: "In a rented hall.",
      image_url: "https://cdn/history/new.jpg",
    });
  });

  it.each([
    [{ title: "  " }, "Give the milestone a short title."],
    [{ year: "" }, "Enter a year between 1800 and 2026."],
    [{ year: "1799" }, "Enter a year between 1800 and 2026."],
    [{ year: "2027" }, "Enter a year between 1800 and 2026."],
    [{ year: "1962.5" }, "Enter a year between 1800 and 2026."],
    [{ year: "nineteen" }, "Enter a year between 1800 and 2026."],
  ])("rejects %o without saving", async (override, message) => {
    const db = supabase();
    const url = await redirectTarget(addMilestone(form({ ...fields, ...override })));
    expect(errorParam(url.replace("#milestones", ""))).toBe(message);
    expect(url.endsWith("#milestones")).toBe(true);
    expect(db.callsTo("parish_milestones")).toHaveLength(0);
  });

  it("accepts this year", async () => {
    expect(await redirectTarget(addMilestone(form({ ...fields, year: "2026" })))).toBe("/admin/history?added=1#milestones");
  });

  it("reports a rejected photo without saving", async () => {
    vi.mocked(uploadImage).mockResolvedValueOnce({ ok: false, error: "That image is too large — please keep it under 5MB." });
    const db = supabase();
    const url = await redirectTarget(addMilestone(form({ ...fields, image: imageFile() })));
    expect(errorParam(url.replace("#milestones", ""))).toBe("That image is too large — please keep it under 5MB.");
    expect(db.callsTo("parish_milestones")).toHaveLength(0);
  });

  it("removes the uploaded photo if the milestone fails to save", async () => {
    supabase().respond("parish_milestones", "insert", { error: { message: "rls" } });
    const url = await redirectTarget(addMilestone(form({ ...fields, image: imageFile() })));
    expect(deleteImageByUrl).toHaveBeenCalledWith("https://cdn/history/new.jpg");
    expect(errorParam(url.replace("#milestones", ""))).toBe("Saving the milestone failed: rls");
  });
});

describe("deleteMilestone", () => {
  it("deletes the milestone and its photo", async () => {
    const db = supabase().respond("parish_milestones", "delete", { data: { id: "m1", image_url: "https://cdn/x.jpg" } });
    await deleteMilestone("m1");
    expect(db.callsTo("parish_milestones", "delete")[0].filters).toContainEqual(["eq", ["id", "m1"]]);
    expect(deleteImageByUrl).toHaveBeenCalledWith("https://cdn/x.jpg");
    expect(revalidatePath).toHaveBeenCalledWith("/about");
  });

  it("skips cleanup for a milestone without a photo, or one already gone", async () => {
    supabase().respond("parish_milestones", "delete", { data: { id: "m1", image_url: null } });
    await deleteMilestone("m1");
    supabase().respond("parish_milestones", "delete", { data: null });
    await deleteMilestone("m2");
    expect(deleteImageByUrl).not.toHaveBeenCalled();
  });
});
