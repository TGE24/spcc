import { beforeEach, describe, expect, it, vi } from "vitest";
import { addHeroVideoSlide, deleteHeroSlide } from "@/app/admin/hero/actions";
import { supabase } from "../helpers/supabase";
import { errorParam, form, redirectTarget } from "../helpers/next";

vi.mock("@/lib/storage", () => ({ uploadImage: vi.fn(), deleteImageByUrl: vi.fn(async () => {}) }));
const { deleteImageByUrl } = await import("@/lib/storage");

const BASE = "https://proj.supabase.co/storage/v1/object/public/site-images/hero/";
const fields = { video_url: `${BASE}a.mp4`, poster_url: `${BASE}a.webp`, heading: " Easter ", subheading: "" };

beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://proj.supabase.co");
  vi.mocked(deleteImageByUrl).mockClear();
});

describe("addHeroVideoSlide", () => {
  it("saves a video slide after the current last one", async () => {
    const db = supabase().respond("hero_slides", "select", { data: { sort_order: 2 } });
    expect(await redirectTarget(addHeroVideoSlide(form(fields)))).toBe("/admin/hero?saved=1");
    expect(db.callsTo("hero_slides", "insert")[0].payload).toEqual({
      image_url: `${BASE}a.mp4`,
      poster_url: `${BASE}a.webp`,
      media_type: "video",
      heading: "Easter",
      subheading: null,
      sort_order: 3,
    });
  });

  it.each([
    ["a video outside our bucket", { video_url: "https://evil.example/hero/a.mp4" }],
    ["a poster outside our bucket", { poster_url: "https://evil.example/a.webp" }],
    ["a video in another folder", { video_url: `${BASE.replace("/hero/", "/events/")}a.mp4` }],
    ["a path that escapes the hero folder", { video_url: `${BASE}x/../../a.mp4` }],
    ["the wrong file type", { video_url: `${BASE}a.webp` }],
    ["a missing video", { video_url: "" }],
  ])("refuses %s", async (_label, override) => {
    const db = supabase();
    const url = await redirectTarget(addHeroVideoSlide(form({ ...fields, ...override })));
    expect(errorParam(url)).toBe("That video upload didn't complete. Please try again.");
    expect(db.callsTo("hero_slides")).toHaveLength(0);
  });

  it("removes both uploaded files if the slide fails to save", async () => {
    supabase().respond("hero_slides", "insert", { error: { message: "rls" } });
    const url = await redirectTarget(addHeroVideoSlide(form(fields)));
    expect(errorParam(url)).toBe("Upload succeeded, but saving the slide failed: rls");
    expect(vi.mocked(deleteImageByUrl).mock.calls.map((c) => c[0])).toEqual([`${BASE}a.mp4`, `${BASE}a.webp`]);
  });
});

describe("deleteHeroSlide with a video", () => {
  it("removes the video and its poster", async () => {
    supabase().respond("hero_slides", "delete", {
      data: { id: "s", image_url: `${BASE}a.mp4`, poster_url: `${BASE}a.webp`, media_type: "video" },
    });
    await deleteHeroSlide("s");
    expect(vi.mocked(deleteImageByUrl).mock.calls.map((c) => c[0])).toEqual([`${BASE}a.mp4`, `${BASE}a.webp`]);
  });
});
