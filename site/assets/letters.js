// The page's background: columns of letters from the scripts people speak, behind every section of the page,
// with everything else sitting on top. Under each piece of content (text, pictures, the pill) the
// letters stop, so the type reads on clean paper while the texture shows all around it. A slow glint
// runs down a few columns, and letters under the cursor take a soft blue tint.
//
// Cheap by construction: the letters are drawn once into a tile and painted as a pattern, so a frame
// is one fill, a few clears, a few small glints. Each section's canvas is only viewport-tall
// (position: sticky inside the section), and only sections on screen draw.

const SET = [..."afkpdinsglqvwzrtmeyhbवखजरहचगतमनकशلعليتطقحمنسب国他你的她有说话字写日本語あいうえおかきくけこ한국어말글αβγδλμπσωжизньслово"];
const FONT = '10px "Geist", system-ui, sans-serif';
const CW = 10; // column pitch
const CH = 13; // row pitch
const TILE_W = 64 * CW, TILE_H = 48 * CH;
const REACH = 110; // cursor radius, px
const CLEAR = 14; // paper kept clear around content, px
const GLINTS = 22; // columns with a glint on screen at once

const SECTIONS = "main > section:not(.hero)"; // the footer stays plain: the name says enough there
const still = matchMedia("(prefers-reduced-motion: reduce)").matches;

const cursor = { x: -1e4, y: -1e4 };
addEventListener("pointermove", (e) => { cursor.x = e.clientX; cursor.y = e.clientY; }, { passive: true });
document.addEventListener("pointerleave", () => { cursor.x = cursor.y = -1e4; });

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
  for (let col = 0; col < TILE_W / CW; col++)
    for (let row = 0; row < TILE_H / CH; row++)
      x.fillText(SET[Math.floor(Math.random() * SET.length)], col * CW + CW / 2, row * CH + CH * 0.8);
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
  const bright = ctx.createPattern(tiles.bright, "repeat");
  const blue = ctx.createPattern(tiles.blue, "repeat");
  const unit = new DOMMatrix().scale(1 / k);
  // A small canvas to fade the cursor's blue letters out at the edge of its reach.
  const spot = document.createElement("canvas");
  spot.width = spot.height = REACH * 2;
  const sx = spot.getContext("2d");
  const spotPat = sx.createPattern(tiles.blue, "repeat");
  let holes = content(section);
  let visible = false, last = 0, alive = true, w = 0, h = 0;
  const glint = Array.from({ length: GLINTS }, () => ({ col: 0, at: Math.random(), speed: 0 }));
  const reseed = (g, cols) => { g.col = Math.floor(Math.random() * cols); g.at = -0.15; g.speed = 0.00004 + Math.random() * 0.00005; };

  const size = () => {
    w = el.clientWidth;
    h = Math.min(innerHeight, section.offsetHeight);
    canvas.width = Math.round(w * k);
    canvas.height = Math.round(h * k);
    canvas.style.height = `${h}px`;
    for (const g of glint) { reseed(g, Math.ceil(w / CW)); g.at = Math.random(); }
  };

  const draw = (now, dt) => {
    const sr = section.getBoundingClientRect();
    const cr = canvas.getBoundingClientRect();
    const off = cr.top - sr.top; // how far down the section this canvas is showing
    ctx.setTransform(k, 0, 0, k, 0, 0);
    ctx.clearRect(0, 0, w, h);
    // Letters stay put on the page: the pattern is anchored to the section, not the canvas.
    const anchor = new DOMMatrix().translate(0, -off).multiply(unit);
    base.setTransform(anchor);
    bright.setTransform(anchor);
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, w, h);

    // The glint: a short brighter run falling down a column, one row at a time, then another column.
    const cols = Math.ceil(w / CW);
    ctx.fillStyle = bright;
    for (const g of glint) {
      g.at += g.speed * dt;
      if (g.at > 1.15) reseed(g, cols);
      const head = Math.floor((g.at * section.offsetHeight) / CH);
      for (let j = 0; j < 7; j++) {
        const y = (head - j) * CH - off;
        if (y < -CH || y > h) continue;
        ctx.globalAlpha = 1 - j / 7;
        ctx.fillRect(g.col * CW, y, CW, CH);
      }
    }
    ctx.globalAlpha = 1;

    // Under the cursor: the same letters in blue, fading out at the edge. No halo.
    const cx = cursor.x - cr.left, cy = cursor.y - cr.top;
    if (cx > -REACH && cy > -REACH && cx < w + REACH && cy < h + REACH) {
      sx.setTransform(1, 0, 0, 1, 0, 0);
      sx.globalCompositeOperation = "source-over";
      sx.clearRect(0, 0, REACH * 2, REACH * 2);
      spotPat.setTransform(new DOMMatrix().translate(-(cx - REACH), -(cy - REACH) - off).multiply(unit));
      sx.fillStyle = spotPat;
      sx.fillRect(0, 0, REACH * 2, REACH * 2);
      sx.globalCompositeOperation = "destination-in";
      const fade = sx.createRadialGradient(REACH, REACH, 0, REACH, REACH, REACH);
      fade.addColorStop(0, "rgb(0 0 0 / 1)");
      fade.addColorStop(1, "rgb(0 0 0 / 0)");
      sx.fillStyle = fade;
      sx.fillRect(0, 0, REACH * 2, REACH * 2);
      ctx.drawImage(spot, cx - REACH, cy - REACH);
    }

    // Clean paper under everything that sits on top.
    for (const r of holes) {
      const y = r.y - off;
      if (y + r.h < 0 || y > h) continue;
      ctx.clearRect(r.x, y, r.w, r.h);
    }
  };

  let measured = 0;
  const tick = (now) => {
    if (!alive || !visible) return;
    const dt = Math.min(200, now - (last || now));
    if (now - last > 50) {
      last = now;
      // Content moves (text typing in, answers opening): measure where it sits a few times a second.
      if (now - measured > 700) { measured = now; holes = content(section); }
      draw(now, still ? 0 : dt);
    }
    requestAnimationFrame(tick);
  };
  const ro = new ResizeObserver(() => { size(); draw(performance.now(), 0); });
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
      bright: tile(ink, dark ? 0.3 : 0.32, k),
      blue: tile(dark ? "159 208 255" : "42 114 212", dark ? 0.6 : 0.5, k),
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
