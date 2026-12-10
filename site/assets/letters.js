// The page's background: columns of letters from the scripts people speak, behind every section of the page,
// with everything else sitting on top. Under each piece of content (text, pictures, the pill) the
// letters keep a small distance, so the type reads cleanly with the texture close around it.
// Where the cursor passes, the letters on its path turn to follow the movement and take a blue
// tint, then settle back upright: a trail, not a spotlight. Nothing else moves.
//
// Cheap by construction: the letters are drawn once into a tile and painted as a pattern, so a frame
// is one fill and a few clears. Each section's canvas is only viewport-tall
// (position: sticky inside the section), and only sections on screen draw.

const SET = [..."afkpdinsglqvwzrtmeyhbवखजरहचगतमनकशلعليتطقحمنسب国他你的她有说话字写日本語あいうえおかきくけこ한국어말글αβγδλμπσωжизньслово"];
const FONT = '10px "Geist", system-ui, sans-serif';
const CW = 10; // column pitch
const CH = 13; // row pitch
const TILE_W = 64 * CW, TILE_H = 48 * CH;
const PATH = 22; // half-width of the cursor's trail, px
const HOLD = 0.35, FADE = 1.1; // seconds a touched letter stays turned, then takes to settle
const CLEAR = 12; // paper kept clear around content, px

const SECTIONS = "main > section:not(.hero)"; // the footer stays plain: the name says enough there

// The cursor's recent path, in page coordinates; each section turns the letters it crosses.
const trail = [];
addEventListener("pointermove", (e) => {
  if (e.pointerType !== "mouse") return;
  trail.push({ x: e.clientX + scrollX, y: e.clientY + scrollY, t: performance.now() });
  if (trail.length > 64) trail.splice(0, trail.length - 64);
}, { passive: true });

// One layout of letters shared by every tile, so a cell redrawn on its own shows the same letter.
const TC = TILE_W / CW, TR = TILE_H / CH;
const GLYPH = Uint16Array.from({ length: TC * TR }, () => Math.floor(Math.random() * SET.length));
const letterAt = (col, row) => SET[GLYPH[(((row % TR) + TR) % TR) * TC + (((col % TC) + TC) % TC)]];

/** One tile of letters in a colour; painted as a pattern it covers any size. */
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

/** Where content sits, in section px: leaf elements, or the clipping box a moving strip lives in. */
function content(section) {
  const box = section.getBoundingClientRect();
  const seen = new Set();
  const out = [];
  for (const el of section.querySelectorAll("*")) {
    if (el.closest(".gbg")) continue;
    const leaf = el.children.length === 0 || /^(IMG|CANVAS|BUTTON|INPUT|VIDEO|svg)$/i.test(el.tagName)
      || [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
    if (!leaf) continue;
    // Inside a scrolling strip the pieces move; keep the whole strip clear instead.
    let target = el;
    for (let p = el.parentElement; p && p !== section; p = p.parentElement) {
      const o = getComputedStyle(p).overflow;
      if (o !== "visible") { target = p; break; }
    }
    if (seen.has(target)) continue;
    seen.add(target);
    if (getComputedStyle(target).visibility === "hidden") continue;
    const r = target.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) continue;
    out.push({ x: r.left - box.left - CLEAR, y: r.top - box.top - CLEAR, w: r.width + 2 * CLEAR, h: r.height + 2 * CLEAR });
  }
  return out;
}

function layer(section, tiles) {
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
  const lit = tiles.lit, ink = tiles.ink;
  const active = new Map(); // cell -> { e: energy 0..1, a: angle, age }
  let seen = performance.now();
  let holes = content(section);
  let visible = false, last = 0, alive = true, w = 0, h = 0;

  const size = () => {
    w = el.clientWidth;
    h = Math.min(innerHeight, section.offsetHeight);
    canvas.width = Math.round(w * k);
    canvas.height = Math.round(h * k);
    canvas.style.height = `${h}px`;
  };

  let drawn = "";
  const inHole = (x, y) => holes.some((r) => x + CW > r.x && x < r.x + r.w && y + CH > r.y && y < r.y + r.h);
  // Letters along the newest stretch of the cursor's path turn to its direction.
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
    // Nothing moves by itself: draw only when the scroll, a trail or the content changed.
    const key = `${off}|${w}|${active.size}|${holes.map((r) => `${r.x | 0},${r.y | 0},${r.w | 0},${r.h | 0}`).join(";")}`;
    if (key === drawn && !active.size) return;
    drawn = key;
    ctx.setTransform(k, 0, 0, k, 0, 0);
    ctx.clearRect(0, 0, w, h);
    // Letters stay put on the page: the pattern is anchored to the section, not the canvas.
    base.setTransform(new DOMMatrix().translate(0, -off).multiply(unit));
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, w, h);
    for (const r of holes) {
      const y = r.y - off;
      if (y + r.h < 0 || y > h) continue;
      ctx.clearRect(r.x, y, r.w, r.h);
    }
    // The trail: turned letters, blue while fresh, easing back upright and grey.
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    ctx.font = FONT;
    for (const [id, cell] of active) {
      cell.age += dt;
      const life = cell.age < HOLD ? cell.e : cell.e * Math.max(0, 1 - (cell.age - HOLD) / FADE);
      if (life <= 0.01) { active.delete(id); continue; }
      const x = cell.c * CW, y = cell.r * CH - off;
      if (y < -CH || y > h || inHole(x, cell.r * CH)) continue;
      const ease = life * life * (3 - 2 * life);
      ctx.clearRect(x, y, CW, CH);
      ctx.save();
      ctx.translate(x + CW / 2, y + CH * 0.8); // the tile's own baseline, so nothing jumps when it settles
      ctx.rotate(cell.a * ease);
      ctx.scale(1 + 0.35 * ease, 1 + 0.35 * ease);
      ctx.fillStyle = ease > 0.15 ? `rgb(${lit} / ${0.25 + 0.6 * ease})` : `rgb(${ink} / ${0.1 + 0.3 * ease})`;
      ctx.fillText(letterAt(cell.c, cell.r), 0, 0);
      ctx.restore();
    }
  };

  let measured = 0;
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
    if (visible && !was) { last = 0; requestAnimationFrame(tick); }
  });
  io.observe(el);
  return () => { alive = false; ro.disconnect(); io.disconnect(); el.remove(); };
}

let stops = [];
const tiles = {};
function tilesFor(dark) {
  const key = dark ? "dark" : "light";
  if (!tiles[key]) {
    const k = Math.min(devicePixelRatio || 1, 1.5);
    const ink = dark ? "236 239 243" : "27 27 27";
    tiles[key] = {
      base: tile(ink, dark ? 0.085 : 0.1, k),
      ink,
      lit: dark ? "159 208 255" : "42 114 212",
    };
  }
  return tiles[key];
}

function place() {
  for (const stop of stops) stop();
  stops = [];
  if (innerWidth < 700) return; // phones: plain paper, the type needs every pixel
  for (const section of document.querySelectorAll(SECTIONS)) {
    const cs = getComputedStyle(section);
    const bg = cs.backgroundColor.match(/[\d.]+/g) || [255, 255, 255, 1];
    const dark = (+bg[0] + +bg[1] + +bg[2]) / 3 < 100 && bg[3] !== "0";
    if (cs.position === "static") section.style.position = "relative";
    // Its own layer: the letters paint over the section's background and under everything in it.
    section.style.isolation = "isolate";
    stops.push(layer(section, tilesFor(dark)));
  }
}

export function startColumns() {
  // After fonts and pictures, so the clear paper is measured where the content finally sits.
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
