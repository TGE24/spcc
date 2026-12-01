// Browser-side preparation of a hero video (used by the admin Hero page).
//
// Phone videos (an iPhone .mov is usually HEVC) don't play in every
// browser and are far too large for a page background. This converts any
// video the browser can decode into a web-friendly MP4 (H.264, the one
// codec every browser plays) with no audio track, at most 1080p and
// 30 seconds, using the browser's own hardware encoder via WebCodecs
// (mediabunny). It also grabs a WebP still from the first frame, shown
// while the video loads and to visitors who prefer reduced motion.
//
// Nothing here runs on the server: the results are uploaded straight to
// Storage from the browser, so large files never hit the app's request
// size limits.
import {
	ALL_FORMATS,
	BlobSource,
	BufferTarget,
	CanvasSink,
	Conversion,
	Input,
	Mp4OutputFormat,
	Output,
	QUALITY_MEDIUM,
} from "mediabunny";

export const MAX_VIDEO_SECONDS = 30;
export const MAX_VIDEO_BYTES = 50 * 1024 * 1024; // the Storage bucket's limit (0013)
const MAX_LONG_EDGE = 1920;

export const VIDEO_ACCEPT = "video/mp4,video/quicktime,video/webm,.mov,.mp4,.m4v,.webm";

export function isVideoFile(file: File) {
	return file.type.startsWith("video/") || /\.(mov|mp4|m4v|webm)$/i.test(file.name);
}

export class HeroVideoError extends Error {}

export type PreparedHeroVideo = { video: Blob; poster: Blob; seconds: number };

export async function prepareHeroVideo(
	file: File,
	onProgress?: (fraction: number) => void,
): Promise<PreparedHeroVideo> {
	if (typeof VideoEncoder === "undefined") {
		throw new HeroVideoError(
			"This browser can't convert videos. Please use an up-to-date Chrome, Edge or Safari.",
		);
	}

	const input = new Input({ source: new BlobSource(file), formats: ALL_FORMATS });
	const track = await input.getPrimaryVideoTrack().catch(() => null);
	if (!track) throw new HeroVideoError("That file doesn't contain a video we can read.");
	if (!(await track.canDecode())) {
		throw new HeroVideoError(
			"This browser can't read that video's format. Try Safari, or export it from your phone as an MP4.",
		);
	}

	const duration = await input.computeDuration();
	const longEdge = Math.max(track.displayWidth, track.displayHeight);
	const scale = longEdge > MAX_LONG_EDGE ? MAX_LONG_EDGE / longEdge : 1;
	// H.264 needs even dimensions.
	const even = (n: number) => Math.max(2, Math.round((n * scale) / 2) * 2);

	const output = new Output({
		format: new Mp4OutputFormat({ fastStart: "in-memory" }),
		target: new BufferTarget(),
	});
	const conversion = await Conversion.init({
		input,
		output,
		video: {
			codec: "avc",
			bitrate: QUALITY_MEDIUM,
			...(scale < 1 ? { width: even(track.displayWidth), height: even(track.displayHeight), fit: "fill" as const } : {}),
		},
		audio: { discard: true },
		trim: { end: Math.min(duration, MAX_VIDEO_SECONDS) },
		showWarnings: false,
	});
	if (!conversion.isValid) {
		throw new HeroVideoError("This browser can't convert that video. Try Chrome, Edge or Safari on a computer.");
	}
	conversion.onProgress = (p) => onProgress?.(p);
	await conversion.execute();

	const buffer = (output.target as BufferTarget).buffer;
	if (!buffer) throw new HeroVideoError("Converting the video failed. Please try again.");
	const video = new Blob([buffer], { type: "video/mp4" });
	if (video.size > MAX_VIDEO_BYTES) {
		throw new HeroVideoError("Even after converting, that video is over 50MB. Try a shorter clip.");
	}

	const poster = await posterFrom(track);
	return { video, poster, seconds: Math.min(duration, MAX_VIDEO_SECONDS) };
}

async function posterFrom(track: NonNullable<Awaited<ReturnType<Input["getPrimaryVideoTrack"]>>>) {
	const sink = new CanvasSink(track, { width: 1280, fit: "contain" });
	const frame = await sink.getCanvas(await track.getFirstTimestamp());
	if (!frame) throw new HeroVideoError("Couldn't read the video's first frame.");
	const canvas = frame.canvas;
	const blob =
		"convertToBlob" in canvas
			? await canvas.convertToBlob({ type: "image/webp", quality: 0.82 })
			: await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/webp", 0.82));
	if (!blob) throw new HeroVideoError("Couldn't save the video's poster image.");
	return blob;
}
