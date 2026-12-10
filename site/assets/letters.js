// The page's background: columns of letters from the scripts people speak, behind every section, with
// everything else on top. Text keeps a clean margin of paper around it, and a heading at the left of its
// section keeps its first line clear all the way to the page edge, so the words step out of the
// texture (the owner's own layout, drawn in edit mode, is where that came from). Each section's letters
// fill in with a left-to-right wipe the first time it comes on screen, top rows sooner. Where the
// cursor passes, the letters on its path turn to follow the movement and take a blue tint, then settle
// back upright: a trail, not a spotlight.
//
// The owner can change a section by hand in edit mode (?edit, edit.js): blocks of letters (then only
// those show) and blocks of plain paper, saved to assets/look.json.
//
// Cheap by construction: the letters are drawn once into a tile and painted as a pattern, so a frame
// is a few fills. Each section's canvas is only viewport-tall (sticky inside the section), only
// sections on screen draw, and they draw only when the scroll, a trail or a wipe changes something.

const SET = [..."afkpdinsglqvwzrtmeyhbवखजरहचगतमनकशلعليتطقحمنسب国他你的她有说话字写日本語あいうえおかきくけこ한국어말글αβγδλμπσωжизньслово"];
const FONT = '10px "Geist", system-ui, sans-serif';
const CW = 10; // column pitch
const CH = 13; // row pitch
const TILE_W = 64 * CW, TILE_H = 48 * CH;
const CLEAR = 18; // paper kept clear around text and pictures, px
const HEAD_CLEAR = 28; // and around headings
const PATH = 22; // half-width of the cursor's trail, px
const HOLD = 0.35, FADE = 1.1; // seconds a touched letter stays turned, then takes to settle
const WIPE_TOP = 0.45, WIPE_BOTTOM = 1.0; // seconds the opening wipe takes, top row and bottom row

export const SECTIONS = "main > section:not(.hero)";
export const sectionKey = (i) => `${location.pathname}#${i}`;

// One layout of letters shared by every tile, so a cell redrawn on its own shows the same letter.
const TC = TILE_W / CW, TR = TILE_H / CH;
const GLYPH = Uint16Array.from({ length: TC * TR }, () => Math.floor(Math.random() * SET.length));
const letterAt = (col, row) => SET[GLYPH[(((row % TR) + TR) % TR) * TC + (((col % TC) + TC) % TC)]];

function tile(rgb, alpha, k) {
  const c = document.createElement("canvas");
  c.width = TILE_W * k;
  c.height = TILE_H * k;
  const x = c.getContext("2d");
  x.scale(k, k);
  x.font = FONT;
  x.textAlign = "center";
  x.fillStyle = `rgb(${rgb} / ${alpha})`;
  for (let col = 0; col < TC; col++)
    for (let row = 0; row < TR; row++) x.fillText(letterAt(col, row), col * CW + CW / 2, row * CH + CH * 0.8);
  return c;
}

// The cursor's recent path, in page coordinates; each section turns the letters it crosses.
const trail = [];
addEventListener("pointermove", (e) => {
  if (e.pointerType !== "mouse") return;
  trail.push({ x: e.clientX + scrollX, y: e.clientY + scrollY, t: performance.now() });
  if (trail.length > 64) trail.splice(0, trail.length - 64);
}, { passive: true });

/** Where content sits, in section px: leaf elements, or the clipping box a moving strip lives in. */
export function content(section, pad = CLEAR) {
  const box = section.getBoundingClientRect();
  const seen = new Set();
  const out = [];
  // Something with its own solid background (a pill, a card, a button) sits on top of the letters
  // and covers them itself: no space is cut around it, so the letters run up to its edge and behind.
  const solid = new Map();
  const onTop = (el) => {
    for (let p = el; p && p !== section; p = p.parentElement) {
      if (!solid.has(p)) {
        const cs = getComputedStyle(p);
        const a = cs.backgroundColor.match(/[\d.]+/g);
        const alpha = !a ? 0 : a.length > 3 ? +a[3] : 1;
        solid.set(p, alpha > 0.85 || cs.backgroundImage !== "none");
      }
      if (solid.get(p)) return true;
    }
    return false;
  };
  // Something invisible for now (a step of an animation still to come) keeps no space either.
  const faded = new Map();
  const unseen = (el) => {
    for (let p = el; p && p !== section; p = p.parentElement) {
      if (!faded.has(p)) faded.set(p, +getComputedStyle(p).opacity < 0.05);
      if (faded.get(p)) return true;
    }
    return false;
  };
  for (const el of section.querySelectorAll("*")) {
    if (el.closest(".gbg, .ed-ui, #stage")) continue;
    if (onTop(el) || unseen(el)) continue;
    const leaf = el.children.length === 0 || /^(IMG|CANVAS|BUTTON|INPUT|VIDEO|svg)$/i.test(el.tagName)
      || [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
    if (!leaf) continue;
    let target = el;
    for (let p = el.parentElement; p && p !== section; p = p.parentElement) {
      if (getComputedStyle(p).overflow !== "visible") { target = p; break; }
    }
    if (seen.has(target)) continue;
    seen.add(target);
    if (getComputedStyle(target).visibility === "hidden") continue;
    const r = target.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) continue;
    out.push({ x: r.left - box.left - pad, y: r.top - box.top - pad, w: r.width + 2 * pad, h: r.height + 2 * pad });
  }
  for (const h of section.querySelectorAll("h1, h2")) {
    const r = h.getBoundingClientRect();
    if (r.width < 1) continue;
    const p = Math.max(pad, HEAD_CLEAR);
    out.push({ x: r.left - box.left - p, y: r.top - box.top - p, w: r.width + 2 * p, h: r.height + 2 * p });
    // A heading on the left of its section: its first line stays clear to the page edge.
    if (r.left - box.left > box.width * 0.3) continue;
    const range = document.createRange();
    range.selectNodeContents(h);
    const lines = [...range.getClientRects()].filter((q) => q.height > 0);
    if (!lines.length) continue;
    const top = Math.min(...lines.map((q) => q.top));
    const bottom = Math.max(...lines.filter((q) => q.top < top + 8).map((q) => q.bottom));
    out.push({ x: -1, y: top - box.top - p, w: r.left - box.left + 1, h: bottom - top + 2 * p });
  }
  return out;
}

// Edges land between whole letters: a clear space grows to the next column and row, a block of
// letters to the nearest, so no letter is ever cut in half.
const snapOut = (r) => {
  const x0 = Math.floor(r.x / CW) * CW, y0 = Math.floor(r.y / CH) * CH;
  return { x: x0, y: y0, w: Math.ceil((r.x + r.w) / CW) * CW - x0, h: Math.ceil((r.y + r.h) / CH) * CH - y0 };
};
const snapNear = (r) => {
  const x0 = Math.round(r.x / CW) * CW, y0 = Math.round(r.y / CH) * CH;
  return { x: x0, y: y0, w: Math.round((r.x + r.w) / CW) * CW - x0, h: Math.round((r.y + r.h) / CH) * CH - y0 };
};

function layer(section, tiles, getWindows, getClear) {
  const el = document.createElement("div");
  el.className = "gbg";
  el.setAttribute("aria-hidden", "true");
  const canvas = document.createElement("canvas");
  el.append(canvas);
  section.prepend(el);
  const ctx = canvas.getContext("2d");
  const k = Math.min(devicePixelRatio || 1, 1.5);
  const base = ctx.createPattern(tiles.base, "repeat");
  const unit = new DOMMatrix().scale(1 / k); // the tile is drawn at k px per CSS px
  const { lit, ink } = tiles;
  const active = new Map(); // cell -> { c, r, e: energy 0..1, a: angle, age }
  let seen = performance.now();
  let holes = content(section);
  let visible = false, last = 0, alive = true, w = 0, h = 0, opened = -1, drawn = "", measured = 0;

  const size = () => {
    w = el.clientWidth;
    h = Math.min(innerHeight, section.offsetHeight);
    canvas.width = Math.round(w * k);
    canvas.height = Math.round(h * k);
    canvas.style.height = `${h}px`;
  };

  const windowsPx = () => {
    const H = section.offsetHeight;
    const wins = getWindows() || [];
    return (wins.length ? wins : [{ x: 0, y: 0, w: 1, h: 1 }]).map((q) => snapNear({ x: q.x * w, y: q.y * H, w: q.w * w, h: q.h * H }));
  };
  const clearPx = () => {
    const H = section.offsetHeight;
    return (getClear() || []).map((q) => ({ x: q.x * w, y: q.y * H, w: q.w * w, h: q.h * H }));
  };
  let gaps = holes; // content plus the paper blocks drawn by hand
  const inside = (wins, x, y) => wins.some((r) => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h);
  const inHole = (x, y) => gaps.some((r) => x + CW > r.x && x < r.x + r.w && y + CH > r.y && y < r.y + r.h);

  const touch = (now) => {
    const sr = section.getBoundingClientRect();
    const ox = sr.left + scrollX, oy = sr.top + scrollY;
    for (let i = 1; i < trail.length; i++) {
      const p = trail[i], q = trail[i - 1];
      if (p.t <= seen) continue;
      const ax = q.x - ox, ay = q.y - oy, bx = p.x - ox, by = p.y - oy;
      if (Math.max(ax, bx) < -PATH || Math.min(ax, bx) > w + PATH || Math.max(ay, by) < -PATH || Math.min(ay, by) > section.offsetHeight + PATH) continue;
      const dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy) || 1;
      const angle = Math.atan2(dy, dx);
      const c0 = Math.floor((Math.min(ax, bx) - PATH) / CW), c1 = Math.ceil((Math.max(ax, bx) + PATH) / CW);
      const r0 = Math.floor((Math.min(ay, by) - PATH) / CH), r1 = Math.ceil((Math.max(ay, by) + PATH) / CH);
      for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
        const cx = c * CW + CW / 2, cy = r * CH + CH / 2;
        const t = Math.max(0, Math.min(1, ((cx - ax) * dx + (cy - ay) * dy) / (len * len)));
        const d = Math.hypot(ax + dx * t - cx, ay + dy * t - cy);
        if (d > PATH) continue;
        const key = r * 100000 + c;
        const strength = 1 - d / PATH;
        const old = active.get(key);
        if (!old || old.e < strength) active.set(key, { c, r, e: strength, a: angle, age: 0 });
      }
    }
    seen = trail.length ? trail[trail.length - 1].t : now;
  };

  const draw = (now, dt) => {
    touch(now);
    const sr = section.getBoundingClientRect();
    const cr = canvas.getBoundingClientRect();
    const off = cr.top - sr.top; // how far down the section this canvas is showing
    const wins = windowsPx();
    const wipe = opened < 0 ? 0 : (now - opened) / 1000;
    const wiping = opened >= 0 && wipe < WIPE_BOTTOM + 0.05;
    gaps = holes.concat(clearPx()).map(snapOut);
    const key = `${off}|${w}|${active.size}|${JSON.stringify(wins)}|${JSON.stringify(gaps.slice(-4))}|${gaps.length}|${holes[0] ? holes[0].y | 0 : 0}`;
    if (key === drawn && !active.size && !wiping) return;
    drawn = key;
    ctx.setTransform(k, 0, 0, k, 0, 0);
    ctx.clearRect(0, 0, w, h);
    if (opened < 0) return;
    base.setTransform(new DOMMatrix().translate(0, -off).multiply(unit));
    ctx.fillStyle = base;
    const H = section.offsetHeight;
    for (const r of wins) {
      const y = r.y - off;
      if (y + r.h < 0 || y > h) continue;
      if (!wiping) { ctx.fillRect(r.x, y, r.w, r.h); continue; }
      // The opening wipe: each row of letters fills in from the left, the upper rows sooner.
      for (let ry = Math.floor(r.y / CH) * CH; ry < r.y + r.h; ry += CH) {
        const s = Math.min(1, Math.max(0, ry / H));
        const dur = WIPE_TOP + (WIPE_BOTTOM - WIPE_TOP) * s;
        const p = Math.min(1, wipe / dur);
        const eased = 1 - (1 - p) * (1 - p);
        const top = Math.max(ry, r.y), bottom = Math.min(ry + CH, r.y + r.h);
        if (eased > 0) ctx.fillRect(r.x, top - off, r.w * eased, bottom - top);
      }
    }
    for (const r of gaps) {
      const y = r.y - off;
      if (y + r.h < 0 || y > h) continue;
      ctx.clearRect(r.x, y, r.w, r.h);
    }
    // The trail: turned letters, blue while fresh, easing back upright and grey. Only where letters show.
    ctx.font = FONT;
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    for (const [id, cell] of active) {
      cell.age += dt;
      const life = cell.age < HOLD ? cell.e : cell.e * Math.max(0, 1 - (cell.age - HOLD) / FADE);
      if (life <= 0.01) { active.delete(id); continue; }
      const x = cell.c * CW, sy = cell.r * CH, y = sy - off;
      if (y < -CH || y > h || inHole(x, sy) || !inside(wins, x + CW / 2, sy + CH / 2)) continue;
      const ease = life * life * (3 - 2 * life);
      ctx.clearRect(x, y, CW, CH);
      ctx.save();
      ctx.translate(x + CW / 2, y + CH * 0.8); // the tile's own baseline, so nothing jumps when it settles
      ctx.rotate(cell.a * ease);
      ctx.scale(1 + 0.35 * ease, 1 + 0.35 * ease);
      ctx.fillStyle = ease > 0.15 ? `rgb(${lit} / ${0.25 + 0.6 * ease})` : `rgb(${ink} / ${0.13 + 0.3 * ease})`;
      ctx.fillText(letterAt(cell.c, cell.r), 0, 0);
      ctx.restore();
    }
  };

  const tick = (now) => {
    if (!alive || !visible) return;
    if (now - last > 30) {
      const dt = Math.min(0.1, (now - (last || now)) / 1000);
      last = now;
      // Content moves (text typing in, answers opening): measure where it sits a few times a second.
      if (now - measured > 700) { measured = now; holes = content(section); }
      draw(now, dt);
    }
    requestAnimationFrame(tick);
  };
  const ro = new ResizeObserver(() => { size(); drawn = ""; draw(performance.now(), 0); });
  ro.observe(el);
  const io = new IntersectionObserver(([e]) => {
    const was = visible;
    visible = e.isIntersecting;
    // The windows open once, when a fifth of the section is in view.
    if (opened < 0 && e.intersectionRatio >= 0.2) opened = performance.now();
    if (visible && !was) { last = 0; requestAnimationFrame(tick); }
  }, { threshold: [0, 0.2] });
  io.observe(section);
  return {
    open: () => { if (opened < 0) opened = performance.now() - 2000; drawn = ""; },
    redraw: () => { drawn = ""; },
    stop: () => { alive = false; ro.disconnect(); io.disconnect(); el.remove(); },
  };
}

const tiles = {};
function tilesFor(dark) {
  const key = dark ? "dark" : "light";
  if (!tiles[key]) {
    const k = Math.min(devicePixelRatio || 1, 1.5);
    const ink = dark ? "236 239 243" : "27 27 27";
    tiles[key] = { base: tile(ink, dark ? 0.1 : 0.13, k), ink, lit: dark ? "159 208 255" : "42 114 212" };
  }
  return tiles[key];
}

export const look = { windows: {}, clear: {}, buddy: null };
let layers = [];

/** Lay the texture on every section. */
export function place(openNow = false) {
  for (const l of layers) l.stop();
  layers = [];
  if (innerWidth < 700) return; // phones: plain paper, the type needs every pixel
  [...document.querySelectorAll(SECTIONS)].forEach((section, i) => {
    const cs = getComputedStyle(section);
    const bg = cs.backgroundColor.match(/[\d.]+/g) || [255, 255, 255, 1];
    const dark = (+bg[0] + +bg[1] + +bg[2]) / 3 < 100 && bg[3] !== "0";
    if (cs.position === "static") section.style.position = "relative";
    // Its own layer: the letters paint over the section's background and under everything in it.
    section.style.isolation = "isolate";
    const key = sectionKey(i);
    const l = layer(section, tilesFor(dark), () => look.windows[key], () => look.clear[key]);
    if (openNow) l.open();
    layers.push(l);
  });
}
export const redrawAll = () => layers.forEach((l) => l.redraw());

export function applyBuddy(colour) {
  if (!colour) return;
  document.documentElement.style.setProperty("--buddy", colour);
}

export async function startColumns() {
  try {
    const saved = await (await fetch("/assets/look.json", { cache: "no-store" })).json();
    Object.assign(look.windows, saved.windows || {});
    Object.assign(look.clear, saved.clear || {});
    look.buddy = saved.buddy || null;
  } catch {
    // No saved look: default windows, default colour.
  }
  applyBuddy(look.buddy);
  const editing = new URLSearchParams(location.search).has("edit");
  const go = () => document.fonts.ready.then(() => requestAnimationFrame(() => {
    if (editing) import("./edit.js").then((m) => m.startEdit());
    else place();
  }));
  if (document.readyState === "complete") go();
  else addEventListener("load", go, { once: true });
  let timer = 0, width = innerWidth;
  addEventListener("resize", () => {
    if (innerWidth === width || editing) return; // phones resize on scroll; only width changes the layout
    width = innerWidth;
    clearTimeout(timer);
    timer = setTimeout(() => place(), 300);
  });
}
