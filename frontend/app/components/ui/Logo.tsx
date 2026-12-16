import { useId } from "react";

/**
 * Brand mark: white dumbbell on the green gradient — the same geometry as the
 * Android launcher icon (mobile/store/make_store_assets.py, 108-unit grid).
 */
export function LogoMark({ className = "w-8 h-8" }: { className?: string }) {
  const gid = useId();
  return (
    <svg viewBox="0 0 108 108" className={className} aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#27BD55" />
          <stop offset="1" stopColor="#127833" />
        </linearGradient>
      </defs>
      <rect width="108" height="108" rx="26" fill={`url(#${gid})`} />
      <g fill="#fff">
        <rect x="30" y="38" width="10" height="32" rx="3" />
        <rect x="40" y="44" width="5.5" height="20" rx="2" />
        <rect x="44.5" y="51.25" width="19" height="5.5" rx="1.5" />
        <rect x="62.5" y="44" width="5.5" height="20" rx="2" />
        <rect x="68" y="38" width="10" height="32" rx="3" />
      </g>
    </svg>
  );
}

/** Mark + wordmark, for the navbar and footer (dark backgrounds). */
export default function Logo({
  className = "",
  textClassName = "text-lg md:text-xl font-bold tracking-tight text-white",
}: {
  className?: string;
  textClassName?: string;
}) {
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <LogoMark />
      <span className={textClassName}>The Power Trainer</span>
    </span>
  );
}
