// Renders one question of the day set: three 1080x1350 images, a caption and a credits file.
// Usage: node render.mjs <folder with set.json>
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join, resolve, extname, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { createRequire } from "node:module";

// require() also finds a globally installed Playwright, as in cloud threads.
const { chromium } = createRequire(import.meta.url)("playwright");

const here = fileURLToPath(new URL(".", import.meta.url));
const dir = resolve(process.argv[2] ?? "");
if (!process.argv[2]) throw new Error("Usage: node render.mjs <folder with set.json>");
const repo = resolve(here, "..") + sep;
if ((dir + sep).startsWith(repo) && dir !== join(here, "example"))
  throw new Error("This repo is public. Keep question sets outside it.");

const raw = readFileSync(join(dir, "set.json"), "utf8");
const set = JSON.parse(raw);
const problems = [];
if (raw.includes("\u2014")) problems.push("set.json contains an em dash");
for (const k of ["question", "answer", "third"]) if (!set[k]) problems.push(`set.json is missing "${k}"`);

const text = (f) => readFileSync(join(dir, f), "utf8");
const t = set.third ?? {};
// "Original" is for art drawn for the set.
const LICENSES = ["CC0", "Public domain", "CC BY 4.0", "Original"];
const credits = [];
if (t.form === "study") {
  if (!t.source) problems.push("a study needs a source for its facts");
  credits.push(`Map facts: ${t.source}`);
  t.map = text(t.map);
  if (t.overlay) t.overlay = text(t.overlay);
  if (t.inset) t.inset.svg = text(t.inset.svg);
} else if (t.form === "drawing") {
  if (!t.source) problems.push("a drawing needs a source for its facts");
  credits.push(`Original drawing. Facts: ${t.source}`);
  t.art = text(t.art);
} else if (t.form === "collage") {
  for (const p of t.pieces) {
    if (!p.source || !p.credit) problems.push(`${p.file}: needs a source and a credit`);
    if (!LICENSES.includes(p.license)) problems.push(`${p.file}: license "${p.license}" is not one of ${LICENSES.join(", ")}`);
    credits.push(`${p.credit}\n  License: ${p.license}\n  Source: ${p.source}`);
    const type = { ".png": "png", ".svg": "svg+xml" }[extname(p.file)] ?? "jpeg";
    p.data = `data:image/${type};base64,${readFileSync(join(dir, p.file)).toString("base64")}`;
  }
} else problems.push('third.form must be "study", "drawing" or "collage"');
if (problems.length) throw new Error(problems.join("\n"));

const out = join(dir, "out");
mkdirSync(out, { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1080, height: 1350 } });
await page.goto(pathToFileURL(join(here, "card.html")).href);
for (const [i, side] of ["question", "answer", "third"].entries()) {
  problems.push(...(await page.evaluate(([s, d]) => window.draw(s, d), [side, set])));
  await page.screenshot({ path: join(out, `${i + 1}-${side}.png`) });
}
await browser.close();

// CC BY images must be credited where people see the post, so they go in the caption too.
const by = (t.pieces ?? []).filter((p) => p.license === "CC BY 4.0").map((p) => `Image: ${p.credit} (CC BY 4.0)`);
const caption = [
  set.question,
  set.prompt ?? "Drop your guess in the comments before you swipe. No Googling.",
  ...by,
  ["trivia", "questionoftheday", "pubtrivia", "trivianight", ...(set.tags ?? [])].map((x) => "#" + x).join(" "),
].join("\n\n");
writeFileSync(join(out, "caption.txt"), caption + "\n");
writeFileSync(join(out, "credits.txt"), credits.join("\n\n") + "\n");
if (problems.length) throw new Error("Rendered, but check these:\n" + problems.join("\n"));
console.log("Wrote", out);
