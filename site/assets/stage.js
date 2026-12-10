// The stage from the app's launch and sign-in screens, for the website's hero: a field of
// characters on soft black, out of which a person in profile resolves and speaks. Ultramarine rings
// leave the mouth and travel toward the headline: the voice on its way to becoming text.
//
// Canvas, not DOM: ~10 000 characters changing at 30 fps is one fillText each.

// Letters of the scripts people dictate in, not code: the voice is made of every language.
const SET = [..."afkpdinsglqvwzrtmeyhbAKRSTMवखजरहचठगझतमनकशلعليتطقضحأمنسب国他你的她有说话字写日本語あいうえおかきくけこ한국어말글Ελληνικάжизньсловоதமிழ்বাংলাગુજરાતીעבריתไทย"].filter((c) => !/\p{M}/u.test(c));
const MONO = '"Geist", system-ui, sans-serif';
// On white paper: the person in ink, the voice in blue, and a light-blue glow where the cursor is.
const CREAM = "27 27 27";
const VOICE = "42 114 212";
const GLOW = "159 208 255";

/** A head and shoulders in profile, facing right, in a unit box. The mouth is at (0.765, 0.575). */
const BUST =
  "M0.02 1 C0.04 0.86 0.14 0.8 0.26 0.77 C0.28 0.7 0.27 0.64 0.24 0.58 C0.12 0.5 0.1 0.3 0.2 0.17 " +
  "C0.3 0.04 0.52 0 0.64 0.08 C0.72 0.13 0.74 0.22 0.73 0.28 L0.74 0.31 C0.75 0.34 0.76 0.37 0.79 0.42 " +
  "L0.82 0.46 C0.8 0.48 0.77 0.49 0.75 0.49 C0.76 0.51 0.77 0.53 0.76 0.55 C0.74 0.56 0.74 0.57 0.75 0.58 " +
  "C0.76 0.6 0.75 0.62 0.73 0.63 C0.73 0.66 0.72 0.69 0.68 0.71 C0.62 0.73 0.56 0.72 0.52 0.72 " +
  "C0.52 0.76 0.53 0.79 0.56 0.81 C0.7 0.85 0.8 0.9 0.84 1 Z";

const clamp01 = (v) => Math.max(0, Math.min(1, v));

function layout(canvas, ctx) {
  const box = canvas.getBoundingClientRect();
  const width = Math.max(1, box.width);
  const height = Math.max(1, box.height);
  const k = Math.min(window.devicePixelRatio || 1, 1.5);
  canvas.width = Math.round(width * k);
  canvas.height = Math.round(height * k);
  ctx.setTransform(k, 0, 0, k, 0, 0);
  const size = width < 700 ? 11 : 13;
  ctx.font = `${size}px ${MONO}`;
  const cw = size * 1.02;
  const ch = Math.round(size * 1.28);
  const cols = Math.ceil(width / cw);
  const rows = Math.ceil(height / ch);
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
        const x = Math.min(mask.width - 1, Math.floor((c + 0.5) * cw));
        const y = Math.min(mask.height - 1, Math.floor((r + 0.5) * ch));
        person[r * cols + c] = (data[(y * mask.width + x) * 4 + 3] ?? 0) / 255;
      }
    }
  }

  return {
    width,
    height,
    cw,
    ch,
    cols,
    rows,
    glyph: Uint8Array.from({ length: count }, () => Math.floor(Math.random() * SET.length)),
    next: new Float64Array(count),
    order: Float32Array.from({ length: count }, Math.random),
    person,
    mouth: { x: x0 + 0.765 * s, y: y0 + 0.575 * s },
    reach: wide ? width * 0.62 : width * 0.9,
    // Narrow, the person faces right but the words are below: the rings fan out wider.
    spread: wide ? 0.75 : 1.1,
  };
}

export function startStage(canvas) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let grid = layout(canvas, ctx);
  const start = performance.now();
  let last = 0;
  let frame = 0;
  let visible = true;
  // Where the cursor is, in canvas pixels; the letters near it light up as if the voice were there.
  const cursor = { x: -1e4, y: -1e4, k: 0 };
  addEventListener("pointermove", (e) => {
    const r = canvas.getBoundingClientRect();
    cursor.x = e.clientX - r.left;
    cursor.y = e.clientY - r.top;
  }, { passive: true });
  const buckets = Array.from({ length: 8 }, () => []);
  const fills = [0.1, 0.3, 0.5, 0.7, 0.88].map((a) => `rgb(${CREAM} / ${a})`).concat(
    [0.5, 0.75, 1].map((a) => `rgb(${VOICE} / ${a})`),
  );

  const draw = (now) => {
    const g = grid;
    const t = still ? 1e6 : now - start;
    const fieldIn = clamp01(t / 600);
    // Three rings every 3.4 s, the first soon after the person has formed.
    const ages = [0, 1, 2].map((j) => {
      const since = t - 1700 - j * 380;
      return since < 0 ? -1 : since % 3400;
    });
    for (const bucket of buckets) bucket.length = 0;

    for (let r = 0; r < g.rows; r++) {
      for (let c = 0; c < g.cols; c++) {
        const i = r * g.cols + c;
        let lit = 0;
        let ring = 0;
        const p = g.person[i];
        if (p > 0) lit = p * clamp01((t - 300 - g.order[i] * 1300) / 260);
        const dx = (c + 0.5) * g.cw - g.mouth.x;
        if (dx > 0) {
          const dy = (r + 0.5) * g.ch - g.mouth.y;
          const angle = Math.abs(Math.atan2(dy, dx));
          if (angle < g.spread) {
            const distance = Math.hypot(dx, dy);
            for (const age of ages) {
              if (age < 0) continue;
              const radius = age * 0.36;
              const fade = clamp01(1 - radius / g.reach);
              if (fade <= 0) continue;
              const e = (distance - radius) / (g.ch * 0.9);
              ring = Math.max(ring, Math.exp(-e * e) * fade * (1 - angle / g.spread));
            }
          }
        }
        const near = Math.hypot((c + 0.5) * g.cw - cursor.x, (r + 0.5) * g.ch - cursor.y);
        if (near < 150) ring = Math.max(ring, (1 - near / 150) * (p > 0 ? 0.9 : 0.75));
        const bright = ring > 0.22 || lit > 0.08;
        if (now > g.next[i]) {
          g.glyph[i] = Math.floor(Math.random() * SET.length);
          g.next[i] = now + (bright ? 250 + Math.random() * 900 : 80 + Math.random() * 2200);
        }
        if (ring > 0.22) buckets[5 + (ring > 0.65 ? 2 : ring > 0.42 ? 1 : 0)].push(i);
        else if (lit > 0.08) buckets[1 + Math.min(3, Math.floor(lit * 4))].push(i);
        else if (fieldIn > 0) buckets[0].push(i);
      }
    }

    ctx.clearRect(0, 0, g.width, g.height);
    if (cursor.x > -1e3) {
      const halo = ctx.createRadialGradient(cursor.x, cursor.y, 0, cursor.x, cursor.y, 170);
      halo.addColorStop(0, `rgb(${GLOW} / 0.28)`);
      halo.addColorStop(1, `rgb(${GLOW} / 0)`);
      ctx.fillStyle = halo;
      ctx.fillRect(cursor.x - 170, cursor.y - 170, 340, 340);
    }
    buckets.forEach((list, b) => {
      ctx.fillStyle = b === 0 ? `rgb(${CREAM} / ${0.05 * fieldIn})` : fills[b];
      for (const i of list) {
        ctx.fillText(SET[g.glyph[i]], (i % g.cols) * g.cw + g.cw * 0.12, Math.floor(i / g.cols) * g.ch + g.ch * 0.8);
      }
    });
  };

  const tick = (now) => {
    if (visible && now - last >= 40) {
      last = now;
      draw(now);
    }
    frame = requestAnimationFrame(tick);
  };
  const relayout = () => {
    grid = layout(canvas, ctx);
    draw(performance.now());
  };
  new ResizeObserver(relayout).observe(canvas);
  // Off screen, the stage stops drawing: it is the costliest thing on the page.
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
  }).observe(canvas);
  // Canvas text does not wait for fonts: ask for the mono face, then lay out again in it.
  document.fonts.load(`13px ${MONO}`).then(relayout, () => {});
  if (still) draw(performance.now());
  else frame = requestAnimationFrame(tick);
  return () => cancelAnimationFrame(frame);
}
