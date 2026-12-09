/** Media helpers for local captures and externally hosted images. */

import { safeImageSrc } from "./safe-url";

const supportsImageParams = (src: string) =>
  /^https:\/\/images\.pexels\.com\//.test(src);

const supportsScreenshotWidth = (src: string) =>
  /^https:\/\/image\.thum\.io\/get\/.*\/width\/\d+\//.test(src);

/**
 * Only add responsive parameters to the image CDN that supports them.
 * Screenshot URLs and local assets must remain unchanged.
 */
export function imageUrl(base: string, w: number, h?: number) {
  const safe = safeImageSrc(base);
  if (!safe) return "";
  if (supportsScreenshotWidth(safe)) {
    return safe.replace(/\/width\/\d+\//, `/width/${w}/`);
  }
  if (!supportsImageParams(safe)) return safe;
  const params = new URLSearchParams({
    auto: "compress,format",
    cs: "tinysrgb",
    w: String(w),
  });
  if (h) {
    params.set("h", String(h));
    params.set("fit", "crop");
  }
  return `${safe}?${params.toString()}`;
}

export const IMAGE_WIDTHS = [640, 960, 1280, 1600, 2000] as const;

/** Do not advertise synthetic resolutions for local or screenshot URLs. */
export function srcSet(base: string, widths: readonly number[] = IMAGE_WIDTHS) {
  if (!supportsImageParams(base) && !supportsScreenshotWidth(base)) return undefined;
  return widths.map((w) => `${imageUrl(base, w)} ${w}w`).join(", ");
}
