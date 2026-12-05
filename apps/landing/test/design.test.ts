// The landing page's design tokens, measured: the palette, the contrast of every text and control pair that is used, and
// the links in content.ts. Same method as apps/web/test/design.test.ts. If a token changes, this says whether the page is
// still readable; if a link points at a repo file that does not exist, this fails.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { INCIDENTS, LINKS, UNIT_TESTS } from "../src/content.ts";

const css = readFileSync(path.join(import.meta.dirname, "../src/index.css"), "utf8");
const start = css.indexOf("@theme static {");
const root = css.slice(start, css.indexOf("\n}", start));

type RGB = [number, number, number];
const hex = (h: string): RGB => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as RGB;

/** Resolves a token: a hex value, a var(), or color-mix(in srgb, A p%, B) (straight sRGB mix, as the browser does). */
function token(name: string): RGB {
  const m = new RegExp(`--${name}:\\s*([^;]+);`).exec(root);
  assert.ok(m, `--${name} is not defined`);
  return resolve(m[1]!.trim());
}
function resolve(v: string): RGB {
  if (v.startsWith("#")) return hex(v.length === 4 ? `#${[...v.slice(1)].map((c) => c + c).join("")}` : v);
  const ref = /^var\(--([a-z0-9-]+)\)$/.exec(v);
  if (ref) return token(ref[1]!);
  const mix = /^color-mix\(in srgb,\s*(.+?)\s+(\d+)%,\s*(.+)\)$/.exec(v);
  assert.ok(mix, `cannot resolve ${v}`);
  const a = resolve(mix[1]!);
  const b = resolve(mix[3]!);
  const p = Number(mix[2]) / 100;
  return a.map((x, i) => Math.round(x * p + b[i]! * (1 - p))) as RGB;
}

const lum = ([r, g, b]: RGB) => {
  const f = (c: number) => ((c /= 255) <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
};
const ratio = (a: RGB, b: RGB) => {
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
};
const R = (n: string) => token(n);

test("the three palette colours are the ones from the status page", () => {
  assert.deepEqual([R("base"), R("surface"), R("accent")], [hex("#111114"), hex("#2e2e33"), hex("#9a9aa3")]);
  assert.deepEqual([R("bad"), R("good")], [hex("#ff6b5e"), hex("#3fbf95")]);
});

test("ink, text and muted pass 4.5:1 on every ground they sit on, including the three WhereList grounds and the hover row", () => {
  const grounds = ["base", "raised", "surface", "ground-3", "surface-hover"];
  for (const g of grounds) {
    for (const t of ["ink", "text"]) assert.ok(ratio(R(t), R(g)) >= 4.5, `${t} on ${g}: ${ratio(R(t), R(g)).toFixed(2)}`);
  }
  // muted is never used on the hover fill (the FAQ rows use ink there)
  for (const g of ["base", "raised", "surface", "ground-3"]) assert.ok(ratio(R("muted"), R(g)) >= 4.5, `muted on ${g}: ${ratio(R("muted"), R(g)).toFixed(2)}`);
});

test("the accent as text (key facts, the lit list row) passes 4.5:1 on the base and on the cards", () => {
  for (const g of ["base", "raised", "surface"]) assert.ok(ratio(R("accent"), R(g)) >= 4.5, `accent on ${g}: ${ratio(R("accent"), R(g)).toFixed(2)}`);
});

test("the primary action (base text on the accent fill), at rest and on hover, passes 4.5:1", () => {
  assert.ok(ratio(R("base"), R("accent")) >= 4.5, ratio(R("base"), R("accent")).toFixed(2));
  assert.ok(ratio(R("base"), R("primary-hover")) >= 4.5);
});

test("the secondary button (ink on raised, and on its hover fill) passes 4.5:1", () => {
  assert.ok(ratio(R("ink"), R("raised")) >= 4.5);
  assert.ok(ratio(R("ink"), R("surface")) >= 4.5);
});

test("status colours pass 4.5:1 as text, and the screen labels (text on base) pass too", () => {
  for (const bg of ["base", "raised", "bad-tint"]) assert.ok(ratio(R("bad"), R(bg)) >= 4.5, `bad on ${bg}`);
  assert.ok(ratio(R("good"), R("base")) >= 4.5);
  assert.ok(ratio(R("text"), R("base")) >= 4.5);
});

test("control borders and the focus ring reach 3:1 (WCAG non-text contrast)", () => {
  // the secondary button border sits on the base and on raised; the focus ring can sit on any ground
  for (const bg of ["base", "raised"]) assert.ok(ratio(R("line-strong"), R(bg)) >= 3, `border on ${bg}: ${ratio(R("line-strong"), R(bg)).toFixed(2)}`);
  for (const bg of ["base", "raised", "surface", "ground-3"]) assert.ok(ratio(R("ink"), R(bg)) >= 3, `focus ring on ${bg}`);
});

test("one font family is loaded, from the supplied Space Grotesk file, with its licence next to it", () => {
  assert.match(css, /font-family:\s*"Space Grotesk";[\s\S]*SpaceGrotesk-Variable\.ttf/);
  assert.match(readFileSync(path.join(import.meta.dirname, "../src/fonts/OFL.txt"), "utf8"), /SIL OPEN FONT LICENSE/);
});

test("motion respects reduced-motion preferences", () => {
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)[\s\S]*animation: none/);
});

test("every link in content.ts is https, and every GitHub file link points at a file that exists in this repository", () => {
  const repoRoot = path.resolve(import.meta.dirname, "../../..");
  const urls = [...Object.values(LINKS), ...INCIDENTS.flatMap((i) => i.sources.map((s) => s.href))];
  for (const url of urls) {
    assert.ok(url.startsWith("https://"), url);
    const m = /^https:\/\/github\.com\/syther069\/hashfront\/blob\/main\/(.+)$/.exec(url);
    if (m) assert.ok(existsSync(path.join(repoRoot, m[1]!)), `${url} does not exist locally`);
  }
});

test("every screen the page uses exists as a .webp with the og image beside it", () => {
  const publicDir = path.join(import.meta.dirname, "../public");
  const app = readFileSync(path.join(import.meta.dirname, "../src/App.tsx"), "utf8");
  const names = new Set([...app.matchAll(/(?:shots\(\s*|name=)"([a-z-]+)"/g)].map((m) => m[1]!).concat(["guard-overlay", "guard-overlay-card"]));
  assert.ok(names.size >= 6);
  for (const name of names) assert.ok(existsSync(path.join(publicDir, "shots", `${name}.webp`)), `missing shots/${name}.webp`);
  assert.ok(existsSync(path.join(publicDir, "og.png")));
});

test("CREDITS.md credits Skiper UI (its free version requires attribution) and keeps Iconoir's MIT notice", () => {
  const credits = readFileSync(path.join(import.meta.dirname, "../../../CREDITS.md"), "utf8");
  assert.match(credits, /Skiper UI/);
  assert.match(credits, /animated-link\.tsx/);
  assert.match(credits, /card-stack\.tsx/);
  assert.match(credits, /Iconoir/);
  assert.match(credits, /Copyright \(c\) 2021 Luca Burgio/);
});

test("the unit-test count on the landing page is the one in the README", () => {
  const readme = readFileSync(path.join(import.meta.dirname, "../../../README.md"), "utf8");
  const m = /\| unit \(`npm test`\) \| (\d+) \|/.exec(readme);
  assert.ok(m, "README has no unit-test row");
  assert.equal(UNIT_TESTS, Number(m[1]));
});
