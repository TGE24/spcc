import fs from "node:fs";
import path from "node:path";

/**
 * Public URL for a photo slot in public/images (e.g. "about/hero" →
 * "/images/about/hero.jpg"), or null if that photo hasn't been added.
 * Public pages show a photo only when it exists: an "Add photo" box on a
 * live page reads as unfinished. See public/images/README.md.
 */
export function photoSlot(slot: string): string | null {
  const file = path.join(process.cwd(), "public", "images", `${slot}.jpg`);
  return fs.existsSync(file) ? `/images/${slot}.jpg` : null;
}
