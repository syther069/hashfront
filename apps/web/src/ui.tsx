// Small shared pieces: the brand mark, the loader and the error panel, so every page loads and fails the same way.
import { useId, useState, type ReactNode } from "react";
import { Check, Copy, InfoCircle, NavArrowDown, Refresh, WarningTriangle } from "./icons.tsx";

/** The Hashfront mark (docs/brand/hashfront-mark.svg): a hash made of four bars, one node lit. Brand colours, not theme colours. */
export function Logo() {
  return (
    <svg className="mark" viewBox="0 0 120 120" aria-hidden="true" focusable="false">
      <rect width="120" height="120" rx="28" fill="#111114" />
      <rect x="38" y="22" width="13" height="76" rx="6.5" fill="#5A5A63" />
      <rect x="69" y="22" width="13" height="76" rx="6.5" fill="#5A5A63" />
      <rect x="22" y="40" width="76" height="13" rx="6.5" fill="#F4F4F6" />
      <rect x="22" y="67" width="76" height="13" rx="6.5" fill="#9A9AA3" />
      <rect x="69" y="67" width="13" height="13" rx="3" fill="#F4F4F6" />
      <rect x="1" y="1" width="118" height="118" rx="27" fill="none" stroke="#2E2E33" strokeWidth="2" />
    </svg>
  );
}

/** Bouncing dots (loading.dev). The words say what is loading; the dots only show that it is. */
export function Dots({ small }: { small?: boolean }) {
  return (
    <div className={`ld-bouncing-dots${small ? " small" : ""}`} aria-hidden="true">
      {[0, 1, 2].map((i) => (
        <div key={i} className="ld-bouncing-dots-dot" style={{ ["--ld-step" as string]: i }} />
      ))}
    </div>
  );
}

export function Loading({ what }: { what: string }) {
  return (
    <div className="loading" role="status">
      <Dots />
      <span>{what}</span>
    </div>
  );
}

/** A failure that says what failed and offers the next action. The detail is what the system actually reported. */
export function ErrorPanel({ title, detail, onRetry, children }: { title: string; detail: string; onRetry?: () => void; children?: ReactNode }) {
  return (
    <section className="card panel-error" role="alert">
      <h2>
        <WarningTriangle className="icon" size={20} style={{ verticalAlign: "-3px", marginRight: 8 }} />
        {title}
      </h2>
      <p className="error">{detail}</p>
      {children}
      {onRetry && (
        <div className="row">
          <button type="button" onClick={onRetry}>
            <Refresh /> Try again
          </button>
        </div>
      )}
    </section>
  );
}

/** A value that is easy to copy: the text, and a button that says "Copied" when it worked. */
export function CopyField({ value, shown, label }: { value: string; shown?: string; label: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <span className="copyfield">
      <code title={value} translate="no">{shown ?? value}</code>
      <button
        type="button"
        className="icon-only"
        aria-label={copied ? `${label} copied` : `Copy ${label}`}
        title={copied ? "Copied" : `Copy ${label}`}
        onClick={() => {
          void navigator.clipboard?.writeText(value).then(() => {
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
          }, () => undefined);
        }}
      >
        {copied ? <Check size={16} /> : <Copy size={16} />}
      </button>
    </span>
  );
}

const wide = () => typeof window !== "undefined" && window.matchMedia?.("(min-width: 768px)").matches === true;

/**
 * A disclosure built on <details>: keyboard and screen-reader behaviour for free. `openOnWide` opens it on screens with
 * room (desktop) and leaves it closed on phones; the summary can carry a short hint or a count so a closed fold is not blind.
 */
export function Fold({ title, hint, badge, openOnWide, testId, children }: { title: string; hint?: string; badge?: string; openOnWide?: boolean; testId?: string; children: ReactNode }) {
  const [open, setOpen] = useState(() => Boolean(openOnWide) && wide());
  return (
    <details className="fold" open={open} onToggle={(e) => setOpen((e.currentTarget as HTMLDetailsElement).open)} {...(testId ? { "data-testid": testId } : {})}>
      <summary>
        <span className="fold-title">
          <strong>{title}</strong>
          {badge && <span className="pill">{badge}</span>}
        </span>
        {hint && <span className="muted small fold-hint">{hint}</span>}
        <NavArrowDown className="chev" />
      </summary>
      <div className="fold-body">{children}</div>
    </details>
  );
}

/** A small "?" next to a term: the plain-language meaning on hover, on keyboard focus, or on tap. The 44 px hit area has no layout cost. */
export function Tip({ term, children }: { term: string; children: ReactNode }) {
  const id = useId();
  // Esc hides it (WCAG 1.4.13); it comes back on the next hover or focus.
  // shortcut: Esc works while the button has focus; a mouse-only visitor just moves the pointer away.
  const [hidden, setHidden] = useState(false);
  return (
    <span className={hidden ? "tip tip-hidden" : "tip"} onMouseEnter={() => setHidden(false)} onFocus={() => setHidden(false)}>
      <button type="button" className="tip-btn" aria-label={`What is ${term}?`} aria-describedby={id} onKeyDown={(e) => e.key === "Escape" && setHidden(true)}>
        <InfoCircle size={16} />
      </button>
      <span role="tooltip" id={id} className="tip-bubble">
        {children}
      </span>
    </span>
  );
}
