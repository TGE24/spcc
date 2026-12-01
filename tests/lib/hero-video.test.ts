import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// mediabunny drives the browser's WebCodecs encoder, which jsdom doesn't
// have; these tests pin down what we ask it for and how failures surface.
const conversion = {
  isValid: true,
  onProgress: undefined as undefined | ((p: number) => void),
  execute: vi.fn(async () => {
    conversion.onProgress?.(0.5);
    conversion.onProgress?.(1);
  }),
};
const track = {
  displayWidth: 3840,
  displayHeight: 2160,
  canDecode: vi.fn(async () => true),
  getFirstTimestamp: vi.fn(async () => 0),
};
const state = { duration: 45, buffer: new ArrayBuffer(1024) as ArrayBuffer | null, frame: true };
const init = vi.fn<(opts: Record<string, unknown>) => Promise<typeof conversion>>(async () => conversion);

vi.mock("mediabunny", () => ({
  ALL_FORMATS: [],
  QUALITY_MEDIUM: "medium",
  BlobSource: class {},
  BufferTarget: class {
    get buffer() {
      return state.buffer;
    }
  },
  Mp4OutputFormat: class {
    constructor(public opts: unknown) {}
  },
  Output: class {
    target: unknown;
    constructor(opts: { target: unknown }) {
      this.target = opts.target;
    }
  },
  Input: class {
    getPrimaryVideoTrack = vi.fn(async () => track);
    computeDuration = vi.fn(async () => state.duration);
  },
  CanvasSink: class {
    getCanvas = vi.fn(async () =>
      state.frame
        ? { canvas: { convertToBlob: async () => new Blob(["p"], { type: "image/webp" }) }, timestamp: 0, duration: 0 }
        : null,
    );
  },
  Conversion: { init: (opts: Record<string, unknown>) => init(opts) },
}));

const { prepareHeroVideo, isVideoFile, HeroVideoError } = await import("@/lib/hero-video");
const mov = () => new File(["x"], "IMG_0001.MOV", { type: "video/quicktime" });

beforeEach(() => {
  vi.stubGlobal("VideoEncoder", class {});
  Object.assign(track, { displayWidth: 3840, displayHeight: 2160 });
  track.canDecode.mockResolvedValue(true);
  Object.assign(state, { duration: 45, buffer: new ArrayBuffer(1024), frame: true });
  conversion.isValid = true;
  init.mockClear();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("isVideoFile", () => {
  it.each([
    ["clip.mov", "video/quicktime", true],
    ["clip.MOV", "", true],
    ["clip.mp4", "video/mp4", true],
    ["clip.webm", "", true],
    ["photo.jpg", "image/jpeg", false],
  ])("%s (%s) → %s", (name, type, expected) => {
    expect(isVideoFile(new File(["x"], name, { type }))).toBe(expected);
  });
});

describe("prepareHeroVideo", () => {
  it("converts to a silent H.264 MP4, capped at 1080p and 30 seconds, with a WebP poster", async () => {
    const progress: number[] = [];
    const result = await prepareHeroVideo(mov(), (p) => progress.push(p));

    const opts = init.mock.calls[0][0] as Record<string, any>;
    expect(opts.video).toMatchObject({ codec: "avc", width: 1920, height: 1080, fit: "fill" });
    expect(opts.audio).toEqual({ discard: true });
    expect(opts.trim).toEqual({ end: 30 });
    expect(result.video.type).toBe("video/mp4");
    expect(result.poster.type).toBe("image/webp");
    expect(result.seconds).toBe(30);
    expect(progress).toEqual([0.5, 1]);
  });

  it("keeps small videos at their own size and length", async () => {
    Object.assign(track, { displayWidth: 1280, displayHeight: 720 });
    state.duration = 12;
    await prepareHeroVideo(mov());
    const opts = init.mock.calls[0][0] as Record<string, any>;
    expect(opts.video.width).toBeUndefined();
    expect(opts.trim).toEqual({ end: 12 });
  });

  it("scales portrait phone video by its long edge, to even dimensions", async () => {
    Object.assign(track, { displayWidth: 2160, displayHeight: 3841 });
    await prepareHeroVideo(mov());
    const opts = init.mock.calls[0][0] as Record<string, any>;
    expect(opts.video.height).toBe(1920);
    expect(opts.video.width % 2).toBe(0);
  });

  it.each([
    ["no video encoder in the browser", () => vi.unstubAllGlobals(), /can't convert videos/],
    ["a format the browser can't decode", () => track.canDecode.mockResolvedValue(false), /can't read that video's format/],
    ["a conversion the browser can't do", () => (conversion.isValid = false), /can't convert that video/],
    ["an empty result", () => (state.buffer = null), /Converting the video failed/],
    ["a result still over 50MB", () => (state.buffer = new ArrayBuffer(50 * 1024 * 1024 + 1)), /over 50MB/],
    ["an unreadable first frame", () => (state.frame = false), /first frame/],
  ])("explains %s", async (_label, arrange, message) => {
    arrange();
    const err = await prepareHeroVideo(mov()).catch((e) => e);
    expect(err).toBeInstanceOf(HeroVideoError);
    expect(err.message).toMatch(message);
  });
});
