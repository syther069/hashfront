import * as React from "react";
import { AnimatePresence, motion, MotionConfig } from "framer-motion";
import { NavArrowDown } from "iconoir-react";
import { cn } from "../lib/cn.ts";

/**
 * A group of rows. An open row parts from its neighbours and the others stay joined. An original component; the way an
 * open row parts from its group takes its idea from the Skiper 103 preview (https://skiper-ui.com/v1/skiper103), whose
 * source is paid and was not used.
 */
const SPRING = { type: "spring", stiffness: 420, damping: 38, mass: 0.8 } as const;

function Panel({ id, open, children }: { id: string; open: boolean; children: React.ReactNode }) {
  return (
    <AnimatePresence initial={false}>
      {open && (
        <motion.div key="panel" id={id} initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={SPRING} className="overflow-hidden">
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function ExpandGroup({ items, className }: { items: { title: string; body: React.ReactNode }[]; className?: string }) {
  const baseId = React.useId();
  const [openRows, setOpenRows] = React.useState<ReadonlySet<number>>(new Set());
  const toggle = (index: number) =>
    setOpenRows((current) => {
      const next = new Set(current);
      if (!next.delete(index)) next.add(index);
      return next;
    });

  return (
    <MotionConfig reducedMotion="user">
      <ul className={className}>
        {items.map((item, index) => {
          const open = openRows.has(index);
          const parted = index > 0 && (open || openRows.has(index - 1));
          const roundTop = index === 0 || parted;
          const roundBottom = index === items.length - 1 || open || openRows.has(index + 1);
          return (
            <motion.li
              key={item.title}
              layout="position"
              animate={{ marginTop: parted ? 8 : 0, borderTopLeftRadius: roundTop ? 24 : 0, borderTopRightRadius: roundTop ? 24 : 0, borderBottomLeftRadius: roundBottom ? 24 : 0, borderBottomRightRadius: roundBottom ? 24 : 0 }}
              initial={false}
              transition={SPRING}
              className="overflow-hidden border-t border-[var(--base)] bg-[var(--surface)] first:border-t-0"
            >
              <h3>
                <button
                  type="button"
                  aria-expanded={open}
                  aria-controls={`${baseId}-${index}`}
                  onClick={() => toggle(index)}
                  className="flex min-h-14 w-full cursor-pointer items-center justify-between gap-4 px-5 py-4 text-left text-lg font-semibold text-[var(--ink)] transition-colors hover:bg-[var(--surface-hover)] sm:px-6"
                >
                  {item.title}
                  <NavArrowDown aria-hidden className={cn("h-5 w-5 shrink-0 transition-transform duration-300 motion-reduce:transition-none", open && "rotate-180")} />
                </button>
              </h3>
              <Panel id={`${baseId}-${index}`} open={open}>
                <div className="max-w-3xl px-5 pb-5 text-base leading-relaxed text-[var(--text)] sm:px-6">{item.body}</div>
              </Panel>
            </motion.li>
          );
        })}
      </ul>
    </MotionConfig>
  );
}
