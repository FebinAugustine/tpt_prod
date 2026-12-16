/**
 * Cloudinary delivery URLs: ask for the size actually displayed, in the best
 * format the browser accepts (f_auto: AVIF/WebP) at automatic quality (q_auto),
 * never upscaled (c_limit). Non-Cloudinary URLs are returned unchanged.
 */

const UPLOAD = "/image/upload/";

/** Responsive widths offered in srcset (CSS px × DPR are matched by the browser). */
export const IMAGE_WIDTHS = [160, 240, 320, 480, 640, 800, 1080, 1280, 1600] as const;

export function isCloudinary(url: string | undefined | null): url is string {
  return !!url && /^https:\/\/res\.cloudinary\.com\//.test(url) && url.includes(UPLOAD);
}

/** Cloudinary URL resized to `width` (unchanged for other hosts). */
export function cldUrl(url: string, width: number): string {
  if (!isCloudinary(url)) return url;
  const i = url.indexOf(UPLOAD) + UPLOAD.length;
  const rest = url.slice(i);
  // Already transformed (first path segment holds transformation params, e.g. "w_400,…")?
  // Keep the author's transformation and chain ours after it.
  return `${url.slice(0, i)}f_auto,q_auto,c_limit,w_${Math.round(width)}/${rest}`;
}

/** srcset for a Cloudinary image ("" for other hosts: plain src is used). */
export function cldSrcSet(url: string, maxWidth = 1600): string {
  if (!isCloudinary(url)) return "";
  return IMAGE_WIDTHS.filter((w) => w <= maxWidth)
    .map((w) => `${cldUrl(url, w)} ${w}w`)
    .join(", ");
}
