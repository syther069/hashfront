import { cn } from "../lib/cn.ts";

export interface ShotProps {
  /** file name in public/shots, without the extension */
  name: string;
  /** a real description; ignored when the screen is decorative */
  alt: string;
  width: number;
  height: number;
  /** only the first screen on the page loads eagerly */
  priority?: boolean;
  decorative?: boolean;
  /** says where the screen comes from, shown on the screen itself */
  label?: string;
  className?: string;
  imgClassName?: string;
}

/** A real screen, with fixed dimensions so the page never shifts while it loads. */
export function Shot({ name, alt, width, height, priority, decorative, label, className, imgClassName }: ShotProps) {
  return (
    <div className={cn("relative", className)}>
      <img
        src={`${import.meta.env.BASE_URL}shots/${name}.webp`}
        alt={decorative ? "" : alt}
        aria-hidden={decorative ? true : undefined}
        width={width}
        height={height}
        loading={priority ? "eager" : "lazy"}
        decoding="async"
        className={cn("h-full w-full object-cover object-top", imgClassName)}
      />
      {label && <span className="absolute bottom-2 left-2 rounded-[var(--r-ctl)] bg-[var(--base)] px-2 py-1 text-xs text-[var(--text)]">{label}</span>}
    </div>
  );
}
