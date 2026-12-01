"use client";
// "Add a slide" on /admin/hero. Takes a photo or a video.
//
// A photo goes through the normal server action (addHeroSlide), resized in
// the browser first by AdminFileInput.
//
// A video is converted in the browser (src/lib/hero-video.ts: MP4 with no
// audio, at most 1080p and 30s, plus a WebP poster), uploaded straight to
// Storage with the staff member's own session (the same bucket policies
// as every other upload), and only then saved with addHeroVideoSlide,
// which receives just the two URLs.
import { useRef, useState } from "react";
import { addHeroSlide, addHeroVideoSlide } from "./actions";
import { createClient } from "@/lib/supabase/client";
import { AdminAlert, AdminButton, AdminFileInput, AdminInput, AdminLabel } from "@/components/admin/ui";
import { HeroVideoError, MAX_VIDEO_SECONDS, VIDEO_ACCEPT, isVideoFile, prepareHeroVideo } from "@/lib/hero-video";

const IMAGE_ACCEPT = "image/jpeg,image/png,image/webp,image/gif";

type Status =
	| { step: "idle" }
	| { step: "converting"; progress: number }
	| { step: "uploading" }
	| { step: "error"; message: string };

async function upload(blob: Blob, ext: "mp4" | "webp") {
	const supabase = createClient();
	const path = `hero/${crypto.randomUUID()}.${ext}`;
	const { error } = await supabase.storage
		.from("site-images")
		.upload(path, blob, { contentType: blob.type, upsert: false });
	if (error) throw new HeroVideoError(`Uploading failed: ${error.message}`);
	return supabase.storage.from("site-images").getPublicUrl(path).data.publicUrl;
}

export function HeroSlideForm() {
	const [status, setStatus] = useState<Status>({ step: "idle" });
	const fileRef = useRef<HTMLInputElement>(null);
	const busy = status.step === "converting" || status.step === "uploading";

	async function submit(formData: FormData) {
		// Read the file from the input itself: AdminFileInput may have swapped
		// in a resized copy after the user picked it.
		const file = fileRef.current?.files?.[0] ?? formData.get("image");
		if (!(file instanceof File) || file.size === 0 || !isVideoFile(file)) {
			await addHeroSlide(formData);
			return;
		}

		try {
			setStatus({ step: "converting", progress: 0 });
			const { video, poster } = await prepareHeroVideo(file, (progress) =>
				setStatus({ step: "converting", progress }),
			);
			setStatus({ step: "uploading" });
			const [videoUrl, posterUrl] = await Promise.all([upload(video, "mp4"), upload(poster, "webp")]);

			const fields = new FormData();
			fields.set("video_url", videoUrl);
			fields.set("poster_url", posterUrl);
			fields.set("heading", String(formData.get("heading") ?? ""));
			fields.set("subheading", String(formData.get("subheading") ?? ""));
			await addHeroVideoSlide(fields);
		} catch (error) {
			// The server action finishes with a redirect, which Next signals by
			// throwing; let that through.
			if (!(error instanceof HeroVideoError)) throw error;
			setStatus({ step: "error", message: error.message });
		}
	}

	return (
		<form action={submit} className="grid gap-4 md:grid-cols-2">
			<div className="md:col-span-2">
				<AdminLabel htmlFor="image">Photo or video</AdminLabel>
				<AdminFileInput
					ref={fileRef}
					id="image"
					name="image"
					accept={`${IMAGE_ACCEPT},${VIDEO_ACCEPT}`}
					required
					disabled={busy}
					onChange={() => setStatus({ step: "idle" })}
				/>
				<p className="mt-1.5 text-xs text-neutral-500">
					Photos: JPEG, PNG, WebP or GIF, resized automatically. Videos: MOV, MP4 or WebM, converted to a
					silent, looping web video (first {MAX_VIDEO_SECONDS} seconds, up to 1080p).
				</p>
			</div>
			<div>
				<AdminLabel htmlFor="heading">Headline for this slide (optional)</AdminLabel>
				<AdminInput id="heading" name="heading" placeholder="Uses the default headline" disabled={busy} />
			</div>
			<div>
				<AdminLabel htmlFor="subheading">Subtext for this slide (optional)</AdminLabel>
				<AdminInput id="subheading" name="subheading" placeholder="Uses the default subtext" disabled={busy} />
			</div>

			{status.step === "converting" && (
				<div className="md:col-span-2" aria-live="polite">
					<div className="flex justify-between text-xs text-neutral-400">
						<span>Converting video for the web… keep this page open.</span>
						<span className="tabular-nums">{Math.round(status.progress * 100)}%</span>
					</div>
					<div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10">
						<div
							className="h-full rounded-full bg-brand-700 transition-[width] duration-300"
							style={{ width: `${Math.round(status.progress * 100)}%` }}
						/>
					</div>
				</div>
			)}
			{status.step === "uploading" && (
				<p className="text-xs text-neutral-400 md:col-span-2" aria-live="polite">
					Uploading video…
				</p>
			)}
			{status.step === "error" && (
				<div className="md:col-span-2">
					<AdminAlert>{status.message}</AdminAlert>
				</div>
			)}

			<div className="md:col-span-2">
				<AdminButton type="submit" disabled={busy}>
					{busy ? "Working…" : "Add Slide"}
				</AdminButton>
			</div>
		</form>
	);
}
