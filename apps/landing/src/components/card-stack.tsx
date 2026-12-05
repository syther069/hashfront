import * as React from "react";
import { motion, useReducedMotion, useScroll, useTransform, type MotionValue } from "framer-motion";

export interface StackCard {
  id: string;
  title: string;
  body: string;
  shot: React.ReactNode;
}

/**
 * Screens that stack as you scroll, each one rising over the last as it shrinks and tilts away. The idea and the numbers
 * are adapted from Skiper 17 (StickyCard_002) by Skiper UI (https://skiper-ui.com/v1/skiper17), free version, credited
 * in CREDITS.md at the repository root. The source used GSAP ScrollTrigger; this version uses framer-motion's useScroll and a sticky frame.
 *
 * Changes from the source: cards hold a title and a real screen, and pinning is on only with motion allowed, so otherwise
 * the cards are a plain column.
 */
export function CardStack({ cards }: { cards: StackCard[] }) {
  const stage = React.useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const pinned = !reduced;
  // the stage is one screen tall per card, so the frame stays stuck for (cards - 1) screens of scrolling
  const { scrollYProgress } = useScroll({ target: stage, offset: ["start start", "end end"] });

  return (
    <div ref={stage} className="stack-stage" data-pinned={pinned ? "true" : undefined} style={pinned ? ({ "--cards": cards.length } as React.CSSProperties) : {}}>
      <div className="stack-frame">
        {cards.map((card, index) => (
          <StackItem key={card.id} card={card} index={index} count={cards.length} progress={scrollYProgress} pinned={pinned} />
        ))}
      </div>
    </div>
  );
}

function StackItem({ card, index, count, progress, pinned }: { card: StackCard; index: number; count: number; progress: MotionValue<number>; pinned: boolean }) {
  const steps = Math.max(count - 1, 1);
  const last = index === count - 1;
  // this card shrinks and tilts while the next one rises: progress from index/steps to (index+1)/steps
  const scale = useTransform(progress, last ? [0, 1] : [index / steps, (index + 1) / steps], last ? [1, 1] : [1, 0.7]);
  const rotate = useTransform(progress, last ? [0, 1] : [index / steps, (index + 1) / steps], last ? [0, 0] : [0, 5]);
  // this card rises over the previous one: progress from (index - 1)/steps to index/steps; the first card is already in place
  const y = useTransform(progress, index === 0 ? [0, 1] : [(index - 1) / steps, index / steps], index === 0 ? ["0%", "0%"] : ["110%", "0%"]);

  return (
    <motion.figure
      className="stack-card rounded-[var(--r-card)] bg-[var(--surface)] p-2 sm:p-3"
      style={pinned ? { y, scale, rotate } : {}}
    >
      <figcaption className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 px-3 pb-3 pt-2">
        <span className="text-xl font-bold tracking-tight text-[var(--ink)] sm:text-2xl">{card.title}</span>
        <span className="max-w-xl text-sm text-[var(--text)] sm:text-base">{card.body}</span>
      </figcaption>
      <div className="stack-shot relative overflow-hidden rounded-[var(--r-panel)] bg-[var(--base)]">{card.shot}</div>
    </motion.figure>
  );
}
