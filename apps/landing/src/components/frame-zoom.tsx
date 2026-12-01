import * as React from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";

/**
 * A screen that fills the view, then draws back into a rounded frame as you scroll. An original section; the idea comes
 * from the Skiper 29 preview (https://skiper-ui.com/v1/preview/skiper29), whose source is paid and was not used.
 * Under reduced motion it is simply a framed screen. The caption sits at the bottom so it never covers the screen's content.
 */
export function FrameZoom({ shot, children }: { shot: React.ReactNode; children: React.ReactNode }) {
  const ref = React.useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const clipPath = useTransform(scrollYProgress, [0, 0.85], ["inset(0% 0% 0% 0% round 0px)", "inset(9% 6% 9% 6% round 24px)"]);
  const scale = useTransform(scrollYProgress, [0, 0.85], [1.1, 1]);

  return (
    <div ref={ref} className="relative h-[200vh] bg-[var(--base)] motion-reduce:h-auto">
      <div className="sticky top-0 h-svh overflow-hidden motion-reduce:static motion-reduce:h-auto motion-reduce:p-4">
        <motion.div className="relative h-full overflow-hidden bg-[var(--base)] md:bg-[var(--raised)] motion-reduce:h-[70vh] motion-reduce:rounded-[var(--r-card)] motion-reduce:[clip-path:none]!" style={reduced ? {} : { clipPath }}>
          <motion.div className="absolute inset-0 motion-reduce:transform-none!" style={reduced ? {} : { scale }}>
            {shot}
          </motion.div>
        </motion.div>
        {/* outside the clipped frame, so the clip never cuts it: it sits in the margin the frame leaves at the bottom */}
        <div className="absolute inset-x-0 bottom-0 z-10 bg-gradient-to-t from-[var(--base)] to-transparent px-4 pb-3 pt-10 text-center motion-reduce:static motion-reduce:bg-none motion-reduce:pb-0 motion-reduce:pt-4">{children}</div>
      </div>
    </div>
  );
}
