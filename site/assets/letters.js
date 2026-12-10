// Columns of letters from the scripts people speak, set in blocks beside the type: the page's
// texture. Thin and quiet until the cursor comes near, when the letters under it light blue, as if
// the voice had reached them. A slow glint runs down each column so the page never sits dead.
//
// One small canvas per block, drawn only while on screen and at ~20 fps: a few hundred letters each.

const SET = [..."afkpdinsglqvwzrtmeyhbवखजरहचगतमनकशلعليتطقحمنسب国他你的她有说话字写日本語あいうえおかきくけこ한국어말글αβγδλμπσωжизньслово"];
const FONT = '10px "Geist", system-ui, sans-serif';
const CW = 9; // column pitch
const CH = 12; // row pitch
const REACH = 130; // cursor radius, px

// Where the blocks go: per section, rectangles in px from a corner. Kept off the type.
const PLACES = {
  ".a-two": [{ top: 0, right: 0, w: 380, h: 300 }, { bottom: 60, left: 0, w: 220, h: 200 }],
  ".p-band": [{ top: 80, left: 0, w: 200, h: 340 }, { top: 220, right: 0, w: 260, h: 260 }],
  ".c-band": [{ top: 40, right: 0, w: 420, h: 240 }],
  ".a-more": [{ bottom: 0, left: 0, w: 320, h: 220 }],
  ".l-band": [{ top: 0, right: 0, w: 300, h: 220 }],
  ".e-band": [{ top: 60, right: 0, w: 340, h: 200 }],
  "#privacy": [{ bottom: 40, left: 0, w: 260, h: 240 }],
  "#faq": [{ top: 0, right: 0, w: 240, h: 280 }],
  ".w-band": [{ bottom: 0, right: 0, w: 300, h: 200 }],
  ".page-hero, .d2-hero": [{ bottom: 0, right: 0, w: 380, h: 170 }],
};

const cursor = { x: -1e4, y: -1e4, moved: 0 };
addEventListener("pointermove", (e) => {
  cursor.x = e.clientX;
  cursor.y = e.clientY;
  cursor.moved = performance.now();
}, { passive: true });
addEventListener("pointerleave", () => { cursor.x = cursor.y = -1e4; });

function block(section, place, dark) {
  const el = document.createElement("div");
  el.className = "gcol";
  el.setAttribute("aria-hidden", "true");
  for (const k of ["top", "right", "bottom", "left"]) if (k in place) el.style[k] = `${place[k]}px`;
  el.style.width = `min(${place.w}px, 34vw)`;
  el.style.height = `${place.h}px`;
  const canvas = document.createElement("canvas");
  el.append(canvas);
  section.prepend(el);

  const ctx = canvas.getContext("2d");
  const ink = dark ? "236 239 243" : "27 27 27";
  const lit = dark ? "159 208 255" : "42 114 212";
  let cols = 0, rows = 0, glyph, next, phase, w = 0, h = 0, visible = false, last = 0;

  const size = () => {
    const k = Math.min(devicePixelRatio || 1, 1.5);
    w = el.clientWidth;
    h = el.clientHeight;
    canvas.width = Math.round(w * k);
    canvas.height = Math.round(h * k);
    ctx.setTransform(k, 0, 0, k, 0, 0);
    ctx.font = FONT;
    ctx.textAlign = "center";
    cols = Math.floor(w / CW);
    rows = Math.floor(h / CH);
    glyph = Uint8Array.from({ length: cols * rows }, () => Math.floor(Math.random() * SET.length));
    next = new Float64Array(cols * rows);
    phase = Float32Array.from({ length: cols }, () => Math.random());
  };

  const draw = (now) => {
    const r = el.getBoundingClientRect();
    const cx = cursor.x - r.left, cy = cursor.y - r.top;
    const near = cx > -REACH && cy > -REACH && cx < w + REACH && cy < h + REACH;
    ctx.clearRect(0, 0, w, h);
    if (near) {
      const halo = ctx.createRadialGradient(cx, cy, 0, cx, cy, REACH * 1.2);
      halo.addColorStop(0, "rgb(159 208 255 / 0.30)");
      halo.addColorStop(1, "rgb(159 208 255 / 0)");
      ctx.fillStyle = halo;
      ctx.fillRect(0, 0, w, h);
    }
    for (let c = 0; c < cols; c++) {
      // The glint: one soft band per column, falling at its own pace.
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
        if (glow > 0.05) ctx.fillStyle = `rgb(${lit} / ${0.25 + glow * 0.75})`;
        else ctx.fillStyle = `rgb(${ink} / ${(dark ? 0.1 : 0.13) + band * 0.17})`;
        ctx.fillText(SET[glyph[i]], x, y);
      }
    }
  };

  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const tick = (now) => {
    if (visible && now - last > 50) {
      last = now;
      draw(still ? 0 : now);
    }
    if (visible && !still) requestAnimationFrame(tick);
  };
  new ResizeObserver(() => { size(); draw(performance.now()); }).observe(el);
  new IntersectionObserver(([e]) => {
    const was = visible;
    visible = e.isIntersecting;
    if (visible && !was) requestAnimationFrame(tick);
  }).observe(el);
  if (still) addEventListener("pointermove", () => visible && draw(0), { passive: true });
}

export function startColumns() {
  if (innerWidth < 700) return; // phones: the type needs the width
  for (const [sel, places] of Object.entries(PLACES)) {
    for (const section of document.querySelectorAll(sel)) {
      const bg = getComputedStyle(section).backgroundColor.match(/\d+/g) || [255, 255, 255];
      const dark = (+bg[0] + +bg[1] + +bg[2]) / 3 < 100 && bg[3] !== "0";
      if (getComputedStyle(section).position === "static") section.style.position = "relative";
      // Its own layer: the blocks paint over the section's background and under everything in it.
      section.style.isolation = "isolate";
      for (const p of places) block(section, p, dark);
    }
  }
}
