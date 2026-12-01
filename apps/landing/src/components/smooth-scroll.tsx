import * as React from "react";
import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

/**
 * Smooths wheel scrolling, as the Skiper 30 and 17 sources do. Touch scrolling stays native. It is off under reduced
 * motion and is destroyed on leaving. It keeps ScrollTrigger (the pinned card stack) in step with the smoothed scroll.
 */
export function SmoothScroll() {
  React.useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    gsap.registerPlugin(ScrollTrigger);
    const lenis = new Lenis({ autoRaf: true, anchors: true });
    lenis.on("scroll", ScrollTrigger.update);
    return () => lenis.destroy();
  }, []);
  return null;
}
