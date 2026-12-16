import type { ImgHTMLAttributes } from "react";
import { cldSrcSet, cldUrl, isCloudinary } from "../../utils/cloudinary";

interface CloudImageProps extends Omit<ImgHTMLAttributes<HTMLImageElement>, "src" | "srcSet" | "sizes"> {
  src: string;
  alt: string;
  /** CSS width the image is shown at, e.g. "(min-width: 1024px) 25vw, 50vw". */
  sizes: string;
  /** Largest width worth offering (keeps tiny thumbnails from listing 1600w). */
  maxWidth?: number;
  /** Above-the-fold hero: load eagerly with high priority (LCP). */
  priority?: boolean;
}

/**
 * <img> that asks Cloudinary for the displayed size in AVIF/WebP at automatic
 * quality. Plain <img> (not next/image) so the VPS doesn't re-process images
 * Cloudinary already serves from its CDN.
 */
export default function CloudImage({ src, alt, sizes, maxWidth = 1600, priority = false, ...rest }: CloudImageProps) {
  const fallbackWidth = Math.min(maxWidth, 800);
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={isCloudinary(src) ? cldUrl(src, fallbackWidth) : src}
      srcSet={cldSrcSet(src, maxWidth) || undefined}
      sizes={isCloudinary(src) ? sizes : undefined}
      alt={alt}
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : "auto"}
      decoding="async"
      {...rest}
    />
  );
}
