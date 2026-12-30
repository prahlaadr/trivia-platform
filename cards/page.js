// Runs inside the browser page. render.mjs calls draw(side, set) and reads back problems.
const el = (cls, text, tag = "div") => {
  const e = document.createElement(tag);
  e.className = cls;
  if (text) e.textContent = text;
  return e;
};
// Curly quotes, and no line breaks inside hyphenated words (word joiners around the hyphen).
const typeset = (e) => {
  e.textContent = e.textContent
    .replace(/(^|[\s(])"/g, "$1\u201c").replace(/"/g, "\u201d").replace(/'/g, "\u2019")
    .replace(/(\S)-(?=\S)/g, "$1\u2060-\u2060");
  return e;
};
const color = (name) => getComputedStyle(document.documentElement).getPropertyValue(`--${name}`).trim();

// Gold kasavu border. Tiles repeat every 60px, so it runs unbroken from slide to slide.
function band() {
  const g = "var(--saffron)", r = "var(--madder)";
  let s = "";
  for (let x = 0; x < 1080; x += 60)
    s += `<path d="M${x} 62L${x + 30} 0L${x + 60} 62Z" fill="${g}"/><path d="M${x + 18} 62L${x + 30} 37L${x + 42} 62Z" fill="${r}"/>`;
  for (const [y, h, f] of [[62, 76, g], [94, 12, r], [150, 14, g], [176, 6, g]])
    s += `<rect y="${y}" width="1080" height="${h}" fill="${f}"/>`;
  return `<svg class="band" viewBox="0 0 1080 190">${s}</svg>`;
}

function shell(dark, right) {
  const card = el("card" + (dark ? " dark" : ""));
  card.insertAdjacentHTML("beforeend", band());
  const foot = el("foot");
  foot.append(el("", "@raamihoststrivia"), el("", right));
  card.append(foot);
  document.body.replaceChildren(card);
  return card;
}

// Largest size that fits the box, never breaking a word.
function fit(box, big, max, min) {
  for (let n = max; n >= min; n -= 2) {
    big.style.fontSize = n + "px";
    if (box.scrollHeight <= box.clientHeight && big.scrollWidth <= big.clientWidth) return [];
  }
  return [`text does not fit: "${big.textContent.slice(0, 40)}"`];
}

function words(set, side) {
  const answer = side === "answer";
  const card = shell(answer, answer ? "" : "Swipe for the answer");
  card.append(el("top", answer ? "The answer" : "Question of the day"));
  const main = el("main"), big = el("big", answer ? set.answer : set.question);
  main.append(typeset(big));
  if (answer && set.note) main.append(typeset(el("sub", set.note)));
  card.append(main);
  return fit(main, big, answer ? 260 : 124, 56);
}

function study(card, t) {
  const map = el("map");
  map.innerHTML = t.map;
  const side = el("side");
  if (t.inset) {
    const inset = el("inset");
    inset.innerHTML = t.inset.svg;
    side.append(inset, el("", t.inset.title, "h2"), el("", t.inset.text, "p"));
  }
  for (const k of t.key ?? []) {
    const row = el("key"), chip = el("", "", "i");
    chip.style.background = `var(--${k.color})`;
    row.append(chip, el("", k.label));
    side.append(row);
  }
  const scale = el("scale", t.scale.label), bar = el("", "", "b");
  bar.style.width = t.scale.px + "px";
  scale.append(bar);
  side.append(scale);
  side.insertAdjacentHTML("beforeend",
    `<svg class="north" viewBox="0 0 24 88"><text x="12" y="24" text-anchor="middle" font-size="28" font-weight="700" fill="var(--plantation)">N</text><path d="M12 88V50M12 36L1 60H23Z" stroke="var(--plantation)" stroke-width="4" fill="var(--plantation)"/></svg>`);
  card.append(map, side);
  if (t.overlay) card.insertAdjacentHTML("beforeend", `<div class="art">${t.overlay}</div>`);
  const last = [...side.querySelectorAll("p, .key")].at(-1);
  return last && last.getBoundingClientRect().bottom > scale.getBoundingClientRect().top - 8 ? ["the key runs into the scale bar"] : [];
}

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

async function piece(p) {
  const img = new Image();
  img.src = p.data;
  await img.decode();
  const [cx, cy, cw, ch] = p.crop ?? [0, 0, img.naturalWidth, img.naturalHeight];
  const c = el(p.treatment === "cutout" || p.outline ? "cutout" : "", "", "canvas");
  c.width = p.w * 2;
  c.height = Math.round((c.width * ch) / cw);
  const g = c.getContext("2d", { willReadFrequently: true });
  g.drawImage(img, cx, cy, cw, ch, 0, 0, c.width, c.height);
  if (p.treatment !== "plain") {
    const d = g.getImageData(0, 0, c.width, c.height), v = d.data;
    const lo = rgb(color(p.ink ?? "plantation")), hi = rgb(color(p.tint ?? "cream"));
    const edge = p.threshold ?? 175;
    for (let i = 0; i < v.length; i += 4) {
      const l = 0.3 * v[i] + 0.59 * v[i + 1] + 0.11 * v[i + 2];
      if (p.treatment === "duotone" || p.tint) {
        const m = Math.min(1, Math.max(0, (l - (p.black ?? 30)) / ((p.white ?? 225) - (p.black ?? 30))));
        for (let k = 0; k < 3; k++) v[i + k] = lo[k] + (hi[k] - lo[k]) * m;
      }
      if (p.treatment === "cutout") v[i + 3] = 255 * Math.min(1, Math.max(0, (edge + 15 - l) / 30)); // cutout: drop the pale backing
    }
    g.putImageData(d, 0, 0);
  }
  Object.assign(c.style, { left: p.x + "px", top: p.y + "px", width: p.w + "px", transform: `rotate(${p.rotate ?? 0}deg)` });
  return c;
}

// One SVG that fills the card between the title and the border.
function drawing(card, t) {
  card.insertAdjacentHTML("beforeend", `<div class="art drawing">${t.art}</div>`);
  const small = [...card.querySelectorAll(".drawing text")].filter((e) => parseFloat(getComputedStyle(e).fontSize) < 22);
  const wide = [...card.querySelectorAll(".drawing text")].filter((e) => {
    const b = e.getBoundingClientRect();
    return b.left < 60 || b.right > 1020 || b.bottom > 1000;
  });
  return small.map((e) => `text too small for a phone: "${e.textContent}"`).concat(wide.map((e) => `text too close to the edge: "${e.textContent}"`));
}

async function collage(card, t) {
  const box = el("collage");
  for (const p of t.pieces) box.append(await piece(p));
  let lines = "";
  for (const l of t.labels ?? []) {
    if (!l.to) continue;
    const mark = (c, w) => `<path d="M${l.x + 20} ${l.y + 20}L${l.to[0]} ${l.to[1]}" stroke="var(--${c})" stroke-width="${w}"/><circle cx="${l.to[0]}" cy="${l.to[1]}" r="10" fill="none" stroke="var(--${c})" stroke-width="${w}"/>`;
    lines += mark("cream", 12) + mark("madder", 5);
  }
  box.insertAdjacentHTML("beforeend", `<svg class="layer" viewBox="0 0 1080 1000">${lines}</svg>`);
  for (const l of t.labels ?? []) {
    const tag = el("tag", l.text);
    Object.assign(tag.style, { left: l.x + "px", top: l.y + "px" });
    box.append(tag);
  }
  card.prepend(box);
  return [...box.querySelectorAll(".tag")].filter((e) => e.getBoundingClientRect().right > 1046).map((e) => `label too close to the edge: "${e.textContent}"`);
}

window.draw = async (side, set) => {
  await Promise.all([500, 600, 700].map((w) => document.fonts.load(`${w} 40px Karma`)));
  if (side !== "third") return words(set, side);
  const t = set.third, card = shell(false, t.credit);
  const title = el("title big", t.title);
  card.append(typeset(title));
  const bad = fit(title, title, 62, 40);
  return bad.concat(await { study, drawing, collage }[t.form](card, t));
};
