// The hero: the same paper of letters as the rest of the page, out of which a person in profile
// resolves and speaks. Blue rings leave the mouth and travel toward the headline: the voice on its
// way to becoming text.
//
// Calm on purpose: the background letters never change, the person's letters change one now and
// then, and only the rings move. Text keeps a clean margin of paper around it, as everywhere else.
// The still letters are drawn once into a cached layer; a frame copies it and draws the person and
// the rings on top.

import { content } from "./letters.js";

// Letters of the scripts people dictate in, not code: the voice is made of every language.
const SET = [..."afkpdinsglqvwzrtmeyhbAKRSTMवखजरहचठगझतमनकशلعليتطقضحأمنسب国他你的她有说话字写日本語あいうえおかきくけこ한국어말글Ελληνικάжизньсловоதமிழ்বাংলাગુજરાતીעבריתไทย"].filter((c) => !/\p{M}/u.test(c));
const FONT = '10px "Geist", system-ui, sans-serif';
const CW = 10, CH = 13; // the page's letter grid (letters.js), so the hero reads as the same paper
const INK = "27 27 27";
const VOICE = "42 114 212";
const FIELD = 0.13; // the background letters, as on the rest of the page

/** A head and shoulders in profile, facing right, in a unit box. The mouth is at (0.765, 0.575). */
const BUST =
  "M0.02 1 C0.04 0.86 0.14 0.8 0.26 0.77 C0.28 0.7 0.27 0.64 0.24 0.58 C0.12 0.5 0.1 0.3 0.2 0.17 " +
  "C0.3 0.04 0.52 0 0.64 0.08 C0.72 0.13 0.74 0.22 0.73 0.28 L0.74 0.31 C0.75 0.34 0.76 0.37 0.79 0.42 " +
  "L0.82 0.46 C0.8 0.48 0.77 0.49 0.75 0.49 C0.76 0.51 0.77 0.53 0.76 0.55 C0.74 0.56 0.74 0.57 0.75 0.58 " +
  "C0.76 0.6 0.75 0.62 0.73 0.63 C0.73 0.66 0.72 0.69 0.68 0.71 C0.62 0.73 0.56 0.72 0.52 0.72 " +
  "C0.52 0.76 0.53 0.79 0.56 0.81 C0.7 0.85 0.8 0.9 0.84 1 Z";

const clamp01 = (v) => Math.max(0, Math.min(1, v));

function layout(canvas) {
  const box = canvas.getBoundingClientRect();
  const width = Math.max(1, box.width);
  const height = Math.max(1, box.height);
  const cols = Math.ceil(width / CW);
  const rows = Math.ceil(height / CH);
  const count = cols * rows;

  // Wide: the person on the left, speaking toward the words on the right. Narrow: at the top.
  const wide = width > 860;
  const s = wide ? Math.min(height * 0.78, width * 0.4) : Math.min(width * 0.8, height * 0.46);
  const x0 = wide ? width * 0.25 - 0.45 * s : width * 0.5 - 0.45 * s;
  const y0 = wide ? height * 0.56 - 0.5 * s : height * 0.06;

  const mask = document.createElement("canvas");
  mask.width = Math.ceil(width);
  mask.height = Math.ceil(height);
  const m = mask.getContext("2d", { willReadFrequently: true });
  const person = new Float32Array(count);
  if (m) {
    m.fillStyle = "#ffffff";
    m.translate(x0, y0);
    m.scale(s, s);
    m.fill(new Path2D(BUST));
    const data = m.getImageData(0, 0, mask.width, mask.height).data;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = Math.min(mask.width - 1, Math.floor((c + 0.5) * CW));
        const y = Math.min(mask.height - 1, Math.floor((r + 0.5) * CH));
        person[r * cols + c] = (data[(y * mask.width + x) * 4 + 3] ?? 0) / 255;
      }
    }
  }

  return {
    width,
    height,
    cols,
    rows,
    glyph: Uint8Array.from({ length: count }, () => Math.floor(Math.random() * SET.length)),
    next: Float64Array.from({ length: count }, () => 4000 + Math.random() * 8000),
    order: Float32Array.from({ length: count }, Math.random),
    person,
    clear: new Uint8Array(count), // cells kept as plain paper around the words
    mouth: { x: x0 + 0.765 * s, y: y0 + 0.575 * s },
    reach: wide ? width * 0.62 : width * 0.9,
    // Narrow, the person faces right but the words are below: the rings fan out wider.
    spread: wide ? 0.75 : 1.1,
  };
}

export function startStage(canvas) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const section = canvas.closest("section") || canvas.parentElement;
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const k = Math.min(window.devicePixelRatio || 1, 1.5);
  const paper = document.createElement("canvas"); // the still letters, drawn once per layout
  const pctx = paper.getContext("2d");
  let grid;
  let holesKey = "";
  const start = performance.now();
  let last = 0;
  let frame = 0;
  let visible = true;
  let measured = 0;
  const fills = [0.25, 0.45, 0.65, 0.88].map((a) => `rgb(${INK} / ${a})`);
  const rings = [0.5, 0.75, 1].map((a) => `rgb(${VOICE} / ${a})`);

  const cell = (g, i) => [(i % g.cols) * CW + CW / 2, Math.floor(i / g.cols) * CH + CH * 0.8];

  // Which cells stay paper: around the words, from the same measure the rest of the page uses.
  const measure = () => {
    const g = grid;
    const sr = section.getBoundingClientRect(), cr = canvas.getBoundingClientRect();
    const holes = content(section).map((r) => ({ x: r.x + sr.left - cr.left, y: r.y + sr.top - cr.top, w: r.w, h: r.h }));
    const key = JSON.stringify(holes.map((r) => [r.x | 0, r.y | 0, r.w | 0, r.h | 0]));
    if (key === holesKey) return false;
    holesKey = key;
    g.clear.fill(0);
    for (const r of holes) {
      const c0 = Math.max(0, Math.floor(r.x / CW)), c1 = Math.min(g.cols, Math.ceil((r.x + r.w) / CW));
      const r0 = Math.max(0, Math.floor(r.y / CH)), r1 = Math.min(g.rows, Math.ceil((r.y + r.h) / CH));
      for (let y = r0; y < r1; y++) g.clear.fill(1, y * g.cols + c0, y * g.cols + c1);
    }
    return true;
  };

  const paint = () => {
    const g = grid;
    paper.width = Math.round(g.width * k);
    paper.height = Math.round(g.height * k);
    pctx.setTransform(k, 0, 0, k, 0, 0);
    pctx.font = FONT;
    pctx.textAlign = "center";
    pctx.fillStyle = `rgb(${INK} / ${FIELD})`;
    // A one-letter rim of paper around the person, so the profile reads against the letters behind it.
    const near = (i) => {
      const c = i % g.cols, r = Math.floor(i / g.cols);
      for (let y = Math.max(0, r - 1); y <= Math.min(g.rows - 1, r + 1); y++)
        for (let x = Math.max(0, c - 1); x <= Math.min(g.cols - 1, c + 1); x++) if (g.person[y * g.cols + x] > 0.05) return true;
      return false;
    };
    for (let i = 0; i < g.cols * g.rows; i++) {
      if (g.clear[i] || near(i)) continue;
      const [x, y] = cell(g, i);
      pctx.fillText(SET[g.glyph[i]], x, y);
    }
  };

  const draw = (now) => {
    const g = grid;
    const t = still ? 1e6 : now - start;
    const fieldIn = clamp01(t / 600);
    // Three rings every 3.4 s, the first soon after the person has formed.
    const ages = [0, 1, 2].map((j) => {
      const since = t - 1700 - j * 380;
      return since < 0 ? -1 : since % 3400;
    });

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.globalAlpha = fieldIn;
    ctx.drawImage(paper, 0, 0);
    ctx.globalAlpha = 1;
    ctx.setTransform(k, 0, 0, k, 0, 0);
    ctx.font = FONT;
    ctx.textAlign = "center";

    for (let r = 0; r < g.rows; r++) {
      for (let c = 0; c < g.cols; c++) {
        const i = r * g.cols + c;
        if (g.clear[i]) continue;
        const p = g.person[i];
        let ring = 0;
        const dx = (c + 0.5) * CW - g.mouth.x;
        if (dx > 0) {
          const dy = (r + 0.5) * CH - g.mouth.y;
          const angle = Math.abs(Math.atan2(dy, dx));
          if (angle < g.spread) {
            const distance = Math.hypot(dx, dy);
            for (const age of ages) {
              if (age < 0) continue;
              const radius = age * 0.36;
              const fade = clamp01(1 - radius / g.reach);
              if (fade <= 0) continue;
              const e = (distance - radius) / (CH * 0.9);
              ring = Math.max(ring, Math.exp(-e * e) * fade * (1 - angle / g.spread));
            }
          }
        }
        const lit = p > 0.05 ? p * clamp01((t - 300 - g.order[i] * 1300) / 260) : 0;
        if (ring <= 0.22 && lit <= 0.05) continue;
        // The person is alive, slowly: one of its letters changes every few seconds.
        if (p > 0.05 && now > g.next[i]) {
          g.glyph[i] = Math.floor(Math.random() * SET.length);
          g.next[i] = now + 3000 + Math.random() * 6000;
        }
        const [x, y] = cell(g, i);
        if (ring > 0.22) {
          // A ring passing over a background letter tints that letter: it does not add another.
          if (!(p > 0.05)) ctx.clearRect(x - CW / 2, y - CH * 0.8, CW, CH);
          ctx.fillStyle = rings[ring > 0.65 ? 2 : ring > 0.42 ? 1 : 0];
        } else {
          ctx.fillStyle = fills[Math.min(3, Math.floor(lit * 4))];
        }
        ctx.fillText(SET[g.glyph[i]], x, y);
      }
    }
  };

  const tick = (now) => {
    if (visible && now - last >= 40) {
      last = now;
      // The words settle as fonts load and the headline types: check where they are now and then.
      if (now - measured > 1000) { measured = now; if (measure()) paint(); }
      draw(now);
    }
    frame = requestAnimationFrame(tick);
  };
  const relayout = () => {
    const box = canvas.getBoundingClientRect();
    canvas.width = Math.round(Math.max(1, box.width) * k);
    canvas.height = Math.round(Math.max(1, box.height) * k);
    grid = layout(canvas);
    holesKey = "";
    measure();
    paint();
    draw(performance.now());
  };
  relayout();
  new ResizeObserver(relayout).observe(canvas);
  // Off screen, the stage stops drawing.
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
  }).observe(canvas);
  // Canvas text does not wait for fonts: ask for the face, then lay out again in it.
  document.fonts.load(FONT).then(relayout, () => {});
  if (still) draw(performance.now());
  else frame = requestAnimationFrame(tick);
  return () => cancelAnimationFrame(frame);
}
