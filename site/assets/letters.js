// Columns of letters from the scripts people speak, filling the empty parts of each section: the
// page's texture. Quiet until the cursor passes, when the letters under it turn a soft blue. A slow
// glint runs down each column so the page never sits dead.
//
// The blocks are not placed by hand: after layout, each section is laid on a grid, everything in it
// (text, pictures, the pill) marks its cells taken with a margin, and the largest free rectangles
// get letters. New sections and pages get texture without anyone choosing where.
//
// One canvas per block, drawn only while on screen: ~12 fps for the glint, ~25 while the cursor is near.

const SET = [..."afkpdinsglqvwzrtmeyhbवखजरहचगतमनकशلعليتطقحمنسب国他你的她有说话字写日本語あいうえおかきくけこ한국어말글αβγδλμπσωжизньслово"];
const FONT = '10px "Geist", system-ui, sans-serif';
const CW = 9; // column pitch
const CH = 12; // row pitch
const REACH = 110; // cursor radius, px

const SECTIONS = "main > section:not(.hero), .page-hero, .d2-hero";
const CELL = 20; // grid for finding empty space, px
const MARGIN = 36; // kept clear around anything in the section, px
const MIN_W = 140, MIN_H = 100; // smaller gaps stay empty
const MAX_W = 460, MAX_H = 340; // a block never grows into a wall
const PER_SECTION = 4;

const cursor = { x: -1e4, y: -1e4 };
addEventListener("pointermove", (e) => {
  cursor.x = e.clientX;
  cursor.y = e.clientY;
}, { passive: true });
document.addEventListener("pointerleave", () => { cursor.x = cursor.y = -1e4; });

/** Rectangles (section px) that hold something: leaf elements, pictures, controls, canvases. */
function taken(section, box) {
  const out = [];
  for (const el of section.querySelectorAll("*")) {
    if (el.closest(".gcol")) continue;
    const leaf = el.children.length === 0 || /^(IMG|SVG|CANVAS|BUTTON|INPUT|VIDEO|svg)$/.test(el.tagName)
      || [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
    if (!leaf) continue;
    const r = el.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) continue;
    if (getComputedStyle(el).visibility === "hidden") continue;
    out.push({ x: r.left - box.left, y: r.top - box.top, w: r.width, h: r.height });
  }
  return out;
}

/** Largest empty rectangles in a cell grid (histogram method), greedy, marking each as used. */
function gaps(cols, rows, used) {
  const found = [];
  for (let k = 0; k < PER_SECTION; k++) {
    const hgt = new Int32Array(cols);
    let best = null;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) hgt[c] = used[r * cols + c] ? 0 : hgt[c] + 1;
      const stack = [];
      for (let c = 0; c <= cols; c++) {
        const h = c < cols ? hgt[c] : 0;
        let start = c;
        while (stack.length && stack[stack.length - 1][1] >= h) {
          const [s, sh] = stack.pop();
          const w = Math.min(c - s, Math.round(MAX_W / CELL));
          const hh = Math.min(sh, Math.round(MAX_H / CELL));
          if (w * CELL >= MIN_W && hh * CELL >= MIN_H && (!best || w * hh > best.w * best.h)) {
            best = { c: s, r: r - hh + 1, w, h: hh };
          }
          start = s;
        }
        stack.push([start, h]);
      }
    }
    if (!best) break;
    found.push(best);
    const pad = Math.ceil(MARGIN / CELL);
    for (let r = Math.max(0, best.r - pad); r < Math.min(rows, best.r + best.h + pad); r++)
      for (let c = Math.max(0, best.c - pad); c < Math.min(cols, best.c + best.w + pad); c++) used[r * cols + c] = 1;
  }
  return found;
}

function block(section, rect, dark) {
  const el = document.createElement("div");
  el.className = "gcol";
  el.setAttribute("aria-hidden", "true");
  Object.assign(el.style, { left: `${rect.x}px`, top: `${rect.y}px`, width: `${rect.w}px`, height: `${rect.h}px` });
  const canvas = document.createElement("canvas");
  el.append(canvas);
  section.prepend(el);

  const ctx = canvas.getContext("2d");
  const ink = dark ? "236 239 243" : "27 27 27";
  const lit = dark ? "159 208 255" : "42 114 212";
  const k = Math.min(devicePixelRatio || 1, 1.5);
  const w = rect.w, h = rect.h;
  canvas.width = Math.round(w * k);
  canvas.height = Math.round(h * k);
  ctx.setTransform(k, 0, 0, k, 0, 0);
  ctx.font = FONT;
  ctx.textAlign = "center";
  const cols = Math.floor(w / CW), rows = Math.floor(h / CH);
  const glyph = Uint8Array.from({ length: cols * rows }, () => Math.floor(Math.random() * SET.length));
  const next = new Float64Array(cols * rows);
  const phase = Float32Array.from({ length: cols }, Math.random);
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let visible = false, last = 0, alive = true;

  const draw = (now) => {
    const r = el.getBoundingClientRect();
    const cx = cursor.x - r.left, cy = cursor.y - r.top;
    const near = cx > -REACH && cy > -REACH && cx < w + REACH && cy < h + REACH;
    ctx.clearRect(0, 0, w, h);
    for (let c = 0; c < cols; c++) {
      const g = ((now / (5200 + phase[c] * 4000) + phase[c]) % 1.4) * rows;
      for (let rr = 0; rr < rows; rr++) {
        const i = rr * cols + c;
        if (now > next[i]) {
          glyph[i] = Math.floor(Math.random() * SET.length);
          next[i] = now + 1500 + Math.random() * 6000;
        }
        const x = c * CW + CW / 2, y = rr * CH + CH * 0.8;
        const d = near ? Math.hypot(x - cx, y - cy) : 1e4;
        const glow = d < REACH ? 1 - d / REACH : 0;
        const band = Math.max(0, 1 - Math.abs(rr - g) / 4);
        // Near the cursor the letters only tint blue, a little stronger than the rest: no halo.
        if (glow > 0.05) ctx.fillStyle = `rgb(${lit} / ${0.16 + glow * 0.34})`;
        else ctx.fillStyle = `rgb(${ink} / ${(dark ? 0.09 : 0.11) + band * 0.14})`;
        ctx.fillText(SET[glyph[i]], x, y);
      }
    }
    return near;
  };

  const tick = (now) => {
    if (!alive || !visible) return;
    const r = el.getBoundingClientRect();
    const near = cursor.x > r.left - REACH && cursor.x < r.right + REACH && cursor.y > r.top - REACH && cursor.y < r.bottom + REACH;
    if (now - last > (near ? 40 : 80)) {
      last = now;
      draw(still ? 0 : now);
    }
    if (!still || near) requestAnimationFrame(tick);
  };
  const io = new IntersectionObserver(([e]) => {
    const was = visible;
    visible = e.isIntersecting;
    if (visible && !was) requestAnimationFrame(tick);
  });
  io.observe(el);
  if (still) addEventListener("pointermove", () => visible && alive && draw(0), { passive: true });
  return () => { alive = false; io.disconnect(); el.remove(); };
}

let stops = [];
function place() {
  for (const stop of stops) stop();
  stops = [];
  if (innerWidth < 700) return; // phones: the type needs the width
  for (const section of document.querySelectorAll(SECTIONS)) {
    const cs = getComputedStyle(section);
    const bg = cs.backgroundColor.match(/[\d.]+/g) || [255, 255, 255, 1];
    const dark = (+bg[0] + +bg[1] + +bg[2]) / 3 < 100 && bg[3] !== "0";
    if (cs.position === "static") section.style.position = "relative";
    // Its own layer: the blocks paint over the section's background and under everything in it.
    section.style.isolation = "isolate";
    const box = section.getBoundingClientRect();
    const cols = Math.floor(box.width / CELL), rows = Math.floor(box.height / CELL);
    if (cols < 1 || rows < 1) continue;
    const used = new Uint8Array(cols * rows);
    for (const t of taken(section, box)) {
      const c0 = Math.max(0, Math.floor((t.x - MARGIN) / CELL)), c1 = Math.min(cols, Math.ceil((t.x + t.w + MARGIN) / CELL));
      const r0 = Math.max(0, Math.floor((t.y - MARGIN) / CELL)), r1 = Math.min(rows, Math.ceil((t.y + t.h + MARGIN) / CELL));
      for (let r = r0; r < r1; r++) for (let c = c0; c < c1; c++) used[r * cols + c] = 1;
    }
    for (const g of gaps(cols, rows, used)) {
      stops.push(block(section, { x: g.c * CELL, y: g.r * CELL, w: g.w * CELL, h: g.h * CELL }, dark));
    }
  }
}

export function startColumns() {
  // After fonts and pictures, so the empty space measured is the space that stays empty.
  const go = () => document.fonts.ready.then(() => requestAnimationFrame(place));
  if (document.readyState === "complete") go();
  else addEventListener("load", go, { once: true });
  let timer = 0, width = innerWidth;
  addEventListener("resize", () => {
    if (innerWidth === width) return; // phones resize on scroll; only width changes the layout
    width = innerWidth;
    clearTimeout(timer);
    timer = setTimeout(place, 300);
  });
}
