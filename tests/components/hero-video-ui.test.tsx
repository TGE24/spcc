import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { HeroSlider } from "@/components/hero-slider";
import { HeroSlideForm } from "@/app/admin/hero/hero-slide-form";
import { heroSlide } from "../helpers/fixtures";

vi.mock("@/app/admin/hero/actions", () => ({ addHeroSlide: vi.fn(async () => {}), addHeroVideoSlide: vi.fn(async () => {}) }));
vi.mock("@/lib/compress-image", () => ({ compressImage: vi.fn(async (f: File) => f) }));
vi.mock("@/lib/hero-video", async (importOriginal) => {
  const real = await importOriginal<typeof import("@/lib/hero-video")>();
  return { ...real, prepareHeroVideo: vi.fn() };
});
const upload = vi.fn(async (path: string) => ({ data: { path }, error: null as unknown }));
vi.mock("@/lib/supabase/client", () => ({
  createClient: () => ({
    storage: {
      from: () => ({
        upload,
        getPublicUrl: (path: string) => ({ data: { publicUrl: `https://cdn/${path}` } }),
      }),
    },
  }),
}));

const { addHeroSlide, addHeroVideoSlide } = await import("@/app/admin/hero/actions");
const { prepareHeroVideo, HeroVideoError } = await import("@/lib/hero-video");

beforeEach(() => {
  HTMLMediaElement.prototype.play = vi.fn(async () => {});
  HTMLMediaElement.prototype.pause = vi.fn();
  window.matchMedia = vi.fn(() => ({ matches: false }) as MediaQueryList);
  vi.mocked(addHeroSlide).mockClear();
  vi.mocked(addHeroVideoSlide).mockClear();
  upload.mockClear();
});

describe("HeroSlider with a video slide", () => {
  const video = heroSlide({ id: "v", media_type: "video", image_url: "/v.mp4", poster_url: "/v.webp" });
  const photo = heroSlide({ id: "p", image_url: "/p.jpg" });

  it("plays the video silently on a constant loop, with its poster", async () => {
    const { container } = render(<HeroSlider slides={[video]} defaults={{ heading: "H", subheading: "S" }} />);
    const el = container.querySelector("video")!;
    expect(el).toHaveAttribute("src", "/v.mp4");
    expect(el).toHaveAttribute("poster", "/v.webp");
    expect(el.loop).toBe(true);
    expect(el.muted).toBe(true);
    expect(el).toHaveAttribute("playsinline");
    // Starts once the page has finished loading, not before.
    await vi.waitFor(() => expect(HTMLMediaElement.prototype.play).toHaveBeenCalled());
  });

  it("stays on the poster for visitors on data saver", async () => {
    Object.defineProperty(navigator, "connection", { value: { saveData: true }, configurable: true });
    render(<HeroSlider slides={[video]} defaults={{ heading: "H", subheading: "S" }} />);
    await new Promise((r) => setTimeout(r, 20));
    expect(HTMLMediaElement.prototype.play).not.toHaveBeenCalled();
    delete (navigator as { connection?: unknown }).connection;
  });

  it("doesn't download the video until it may play", () => {
    const { container } = render(<HeroSlider slides={[video]} defaults={{ heading: "H", subheading: "S" }} />);
    expect(container.querySelector("video")).toHaveAttribute("preload", "none");
  });

  it("pauses the video while another slide is showing", async () => {
    render(<HeroSlider slides={[photo, video]} defaults={{ heading: "H", subheading: "S" }} />);
    expect(HTMLMediaElement.prototype.pause).toHaveBeenCalled();
    vi.mocked(HTMLMediaElement.prototype.play).mockClear();
    await userEvent.click(screen.getByRole("button", { name: "Next slide" }));
    await vi.waitFor(() => expect(HTMLMediaElement.prototype.play).toHaveBeenCalled());
  });

  it("stays on the poster for people who prefer reduced motion", () => {
    window.matchMedia = vi.fn(() => ({ matches: true }) as MediaQueryList);
    render(<HeroSlider slides={[video]} defaults={{ heading: "H", subheading: "S" }} />);
    expect(HTMLMediaElement.prototype.play).not.toHaveBeenCalled();
    expect(HTMLMediaElement.prototype.pause).toHaveBeenCalled();
  });
});

// userEvent.upload sets `files` in a way jsdom's constraint validation
// doesn't see, so a `required` file input would block the submit.
function fileInput() {
  const input = screen.getByLabelText("Photo or video");
  input.removeAttribute("required");
  return input;
}

describe("HeroSlideForm", () => {
  it("accepts photos and videos, including .mov", () => {
    render(<HeroSlideForm />);
    const accept = screen.getByLabelText("Photo or video").getAttribute("accept")!;
    expect(accept).toContain("image/jpeg");
    expect(accept).toContain("video/quicktime");
    expect(accept).toContain(".mov");
  });

  it("sends a photo through the normal upload", async () => {
    render(<HeroSlideForm />);
    await userEvent.upload(fileInput(), new File(["x"], "a.jpg", { type: "image/jpeg" }));
    await userEvent.click(screen.getByRole("button", { name: "Add Slide" }));
    expect(addHeroSlide).toHaveBeenCalled();
    expect(prepareHeroVideo).not.toHaveBeenCalled();
  });

  it("converts a video, uploads it and its poster, then saves the slide", async () => {
    vi.mocked(prepareHeroVideo).mockImplementation(async (_f, onProgress) => {
      onProgress?.(0.4);
      return { video: new Blob(["v"], { type: "video/mp4" }), poster: new Blob(["p"], { type: "image/webp" }), seconds: 10 };
    });
    render(<HeroSlideForm />);
    await userEvent.upload(fileInput(), new File(["x"], "IMG.MOV", { type: "video/quicktime" }));
    await userEvent.type(screen.getByLabelText("Headline for this slide (optional)"), "Easter");
    await userEvent.click(screen.getByRole("button", { name: "Add Slide" }));

    await vi.waitFor(() => expect(addHeroVideoSlide).toHaveBeenCalled());
    const paths = upload.mock.calls.map((c) => c[0]);
    expect(paths.some((p) => /^hero\/[0-9a-f-]+\.mp4$/.test(p))).toBe(true);
    expect(paths.some((p) => /^hero\/[0-9a-f-]+\.webp$/.test(p))).toBe(true);
    const sent = Object.fromEntries(vi.mocked(addHeroVideoSlide).mock.calls[0][0] as FormData);
    expect(sent.video_url).toMatch(/^https:\/\/cdn\/hero\/.+\.mp4$/);
    expect(sent.poster_url).toMatch(/\.webp$/);
    expect(sent.heading).toBe("Easter");
    expect(addHeroSlide).not.toHaveBeenCalled();
  });

  it("explains a video the browser can't convert, without saving", async () => {
    vi.mocked(prepareHeroVideo).mockRejectedValue(new HeroVideoError("This browser can't read that video's format."));
    render(<HeroSlideForm />);
    await userEvent.upload(fileInput(), new File(["x"], "IMG.MOV", { type: "video/quicktime" }));
    await userEvent.click(screen.getByRole("button", { name: "Add Slide" }));
    expect(await screen.findByText("This browser can't read that video's format.")).toBeInTheDocument();
    expect(addHeroVideoSlide).not.toHaveBeenCalled();
    expect(upload).not.toHaveBeenCalled();
  });
});
