// The page's background: columns of letters from the scripts people speak, behind every section of the page,
// with everything else sitting on top. Under each piece of content (text, pictures, the pill) the
// letters stop: neighbouring pieces join into one clear block, so the type sits on whole sheets of
// paper and the texture shows in the margins and between groups, as on the reference site.
// Letters under the cursor take a soft blue tint; nothing else moves.
//
// Cheap by construction: the letters are drawn once into a tile and painted as a pattern, so a frame
// is one fill and a few clears. Each section's canvas is only viewport-tall
// (position: sticky inside the section), and only sections on screen draw.

const SET = [..."afkpdinsglqvwzrtmeyhbवखजरहचगतमनकशلعليتطقحمنسب国他你的她有说话字写日本語あいうえおかきくけこ한국어말글αβγδλμπσωжизньслово"];
const FONT = '10px "Geist", system-ui, sans-serif';
const CW = 10; // column pitch
const CH = 13; // row pitch
const TILE_W = 64 * CW, TILE_H = 48 * CH;
const REACH = 110; // cursor radius, px
const CLEAR = 30; // paper kept clear around content, px
const JOIN = 56; // pieces this close share one clear area, so text sits on whole blocks of paper

const SECTIONS = "main > section:not(.hero)"; // the footer stays plain: the name says enough there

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
  return join(out);
}

/** Merge clear areas that touch or nearly touch, until none do: whole blocks, not one per line. */
function join(rects) {
  let merged = true;
  while (merged) {
    merged = false;
    for (let i = 0; i < rects.length && !merged; i++) {
      for (let j = i + 1; j < rects.length; j++) {
        const a = rects[i], b = rects[j];
        if (a.x - JOIN < b.x + b.w && b.x - JOIN < a.x + a.w && a.y - JOIN < b.y + b.h && b.y - JOIN < a.y + a.h) {
          const x = Math.min(a.x, b.x), y = Math.min(a.y, b.y);
          rects[i] = { x, y, w: Math.max(a.x + a.w, b.x + b.w) - x, h: Math.max(a.y + a.h, b.y + b.h) - y };
          rects.splice(j, 1);
          merged = true;
          break;
        }
      }
    }
  }
  return rects;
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
  const blue = ctx.createPattern(tiles.blue, "repeat");
  const unit = new DOMMatrix().scale(1 / k);
  // A small canvas to fade the cursor's blue letters out at the edge of its reach.
  const spot = document.createElement("canvas");
  spot.width = spot.height = REACH * 2;
  const sx = spot.getContext("2d");
  const spotPat = sx.createPattern(tiles.blue, "repeat");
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
  const draw = () => {
    const sr = section.getBoundingClientRect();
    const cr = canvas.getBoundingClientRect();
    const off = cr.top - sr.top; // how far down the section this canvas is showing
    // Nothing moves by itself: draw only when the scroll, the cursor or the content changed.
    const key = `${off}|${w}|${cursor.x}|${cursor.y}|${holes.map((r) => `${r.x | 0},${r.y | 0},${r.w | 0},${r.h | 0}`).join(";")}`;
    if (key === drawn) return;
    drawn = key;
    ctx.setTransform(k, 0, 0, k, 0, 0);
    ctx.clearRect(0, 0, w, h);
    // Letters stay put on the page: the pattern is anchored to the section, not the canvas.
    const anchor = new DOMMatrix().translate(0, -off).multiply(unit);
    base.setTransform(anchor);
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, w, h);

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
    if (now - last > 40) {
      last = now;
      // Content moves (text typing in, answers opening): measure where it sits a few times a second.
      if (now - measured > 700) { measured = now; holes = content(section); }
      draw();
    }
    requestAnimationFrame(tick);
  };
  const ro = new ResizeObserver(() => { size(); drawn = ""; draw(); });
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
