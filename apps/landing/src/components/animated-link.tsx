import type { ReactNode } from "react";
import { ArrowUpRight } from "iconoir-react";
import { cn } from "../lib/cn.ts";

/**
 * Animated links, adapted from Skiper 40 by Skiper UI (https://skiper-ui.com/v1/skiper40). Free version, credited in
 * CREDITS.md at the repository root.
 *
 * Changes from the source: plain <a> in place of next/link, an Iconoir arrow, real focus states as well as hover, and
 * only the three underline variants (the block variants were not needed).
 */
type Variant = "slide" | "grow" | "center";

const LINE =
  "before:pointer-events-none before:absolute before:bottom-0 before:left-0 before:h-[0.07em] before:min-h-px before:w-full before:bg-current before:content-[''] before:scale-x-0 before:transition-transform before:duration-300 before:ease-[cubic-bezier(0.4,0,0.2,1)] motion-reduce:before:transition-none hover:before:scale-x-100 focus-visible:before:scale-x-100";

const VARIANTS: Record<Variant, string> = {
  slide: `${LINE} before:origin-right hover:before:origin-left focus-visible:before:origin-left`,
  grow: `${LINE} before:origin-left hover:before:origin-right focus-visible:before:origin-right`,
  center: `${LINE} before:origin-center`,
};

export function AnimatedLink({ href, variant = "slide", arrow, className, children }: { href: string; variant?: Variant; arrow?: boolean; className?: string; children: ReactNode }) {
  const external = /^https?:/.test(href);
  const showArrow = arrow ?? external;
  return (
    <a href={href} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})} className={cn("group/link relative inline-flex w-fit items-center", VARIANTS[variant], className)}>
      {children}
      {showArrow && <ArrowUpRight aria-hidden className="ml-[0.3em] size-[0.8em] shrink-0 translate-y-1 opacity-0 transition-all duration-300 group-hover/link:translate-y-0 group-hover/link:opacity-100 group-focus-visible/link:translate-y-0 group-focus-visible/link:opacity-100 motion-reduce:transition-none" />}
    </a>
  );
}
