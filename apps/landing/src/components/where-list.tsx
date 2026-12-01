import * as React from "react";
import { AnimatePresence, motion, MotionConfig } from "framer-motion";

export interface WhereItem {
  mark: React.ReactNode;
  title: string;
  body: string;
  /** shown beside the list on wide screens, where it follows the row in focus (decorative there) */
  shot: React.ReactNode;
  /** the same screen with a real alt text, shown inside the row on narrow screens */
  inlineShot: React.ReactNode;
  /** links or notes that must stay reachable: the wide-screen panel is aria-hidden, so nothing focusable may live in a shot */
  extra?: React.ReactNode;
}

/** The ground behind the list changes with the row in focus. Light text keeps AA contrast on all three. */
const GROUNDS = ["var(--surface)", "var(--raised)", "var(--ground-3)"] as const;

/**
 * A large list where the row in focus sets the colour of the whole section and shows its screen beside it. An original
 * section; the idea comes from the Skiper 24 preview (https://skiper-ui.com/v1/skiper24), whose source is paid and was
 * not used. Every word stays readable whichever row is active. On narrow screens each row carries its own screen.
 */
export function WhereList({ id, heading, items }: { id: string; heading: React.ReactNode; items: WhereItem[] }) {
  const [active, setActive] = React.useState(0);
  const rows = React.useRef<(HTMLLIElement | null)[]>([]);

  React.useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setActive(rows.current.indexOf(entry.target as HTMLLIElement));
        }
      },
      { rootMargin: "-45% 0px -45% 0px" },
    );
    rows.current.forEach((row) => row && observer.observe(row));
    return () => observer.disconnect();
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <section id={id} className="relative scroll-mt-6 px-4 py-20 text-[var(--ink)] transition-colors duration-500 motion-reduce:transition-none sm:px-8 lg:py-32" style={{ backgroundColor: GROUNDS[active % GROUNDS.length] }}>
        <div className="mx-auto max-w-6xl">
          {heading}
          <div className="mt-12 grid grid-cols-[minmax(0,1fr)] gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:gap-16">
            <ul>
              {items.map((item, index) => (
                <li
                  key={item.title}
                  ref={(element) => {
                    rows.current[index] = element;
                  }}
                  onPointerEnter={(event) => {
                    if (event.pointerType === "mouse") setActive(index);
                  }}
                  className="border-t border-[var(--line-strong)] py-8 lg:py-12"
                >
                  <div className={`transition-opacity duration-300 motion-reduce:transition-none ${active === index ? "opacity-100" : "lg:opacity-70"}`}>
                    <span className="block w-fit text-[var(--accent)]">{item.mark}</span>
                    <h3 className="mt-4 text-[clamp(1.75rem,3.4vw,2.75rem)] font-bold leading-[1.08] tracking-[-0.025em]">{item.title}</h3>
                  </div>
                  <p className="mt-3 max-w-xl text-base leading-relaxed text-[var(--text)]">{item.body}</p>
                  {item.extra && <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-[var(--ink)]">{item.extra}</div>}
                  <div className="mt-6 overflow-hidden rounded-[var(--r-panel)] bg-[var(--base)] lg:hidden">{item.inlineShot}</div>
                </li>
              ))}
            </ul>
            <div aria-hidden className="hidden lg:block">
              <div className="sticky top-[18vh] aspect-[16/10] overflow-hidden rounded-[var(--r-card)] bg-[var(--base)]">
                <AnimatePresence initial={false}>
                  <motion.div key={active} className="absolute inset-0" initial={{ opacity: 0, scale: 1.04 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}>
                    {items[active]?.shot}
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>
          </div>
        </div>
      </section>
    </MotionConfig>
  );
}
