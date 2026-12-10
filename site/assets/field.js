// Character fields in the same material as the hero's speaking person (stage.js): a grid of
// monospace characters on soft black, most of them faint, some lit to draw something. Each section
// gets its own picture, drawn from what the section is about:
//
//   wave     the demo: speech as a waveform of characters, flowing toward the written words
//   scripts  languages: letters of many scripts; a sweep passes and the script changes, the way a
//            speaker switches language mid-sentence
//   key      the closing call: an "fn" key of characters that is pressed now and then, and the
//            voice leaves it in rings
//   drift    inner pages: a quiet field that a slow light passes over
//
// Canvas, 30 frames a second, drawn only while on screen; one still frame with reduced motion.

const MONO = '"JetBrains Mono", ui-monospace, monospace';
// Drawn on white paper since 2026-12-10: the field in ink, the voice in blue.
const CREAM = "27 27 27";
const VOICE = "42 114 212";
const LATIN = '!"#$%&()*+,-./0123456789:;<=>?@ABCDEFGHIJKLMNOPQRSTUVWXYZ[\\]^_abcdefghijklmnopqrstuvwxyz{|}~';
const SCRIPTS = [
  "abcdefghijklmnopqrstuvwxyz",
  "कखगघचछजझटठडढतथदधनपफबभमयरलवशसह",
  "ابتثجحخدذرزسشصضطظعغفقكلمنهوي",
  "你我他她们的是在有不了人这中大为上个国说话",
  "கஙசஞடணதநபமயரலவழளறன",
  "অআইঈউকখগঘচছজঝটঠডতথদধনপফবভম",
  "あいうえおかきくけこさしすせそたちつてと",
  "абвгдежзиклмнопрстуфхцчшэюя",
];
const clamp01 = (v) => Math.max(0, Math.min(1, v));

/** A smooth, speech-like level for position u: words with short pauses between them. */
function speech(u) {
  const words = Math.max(0, Math.sin(u * 0.33)) ** 0.5;
  const detail = 0.62 + 0.26 * Math.sin(u * 1.7) + 0.12 * Math.sin(u * 3.9 + 1.2);
  return words * detail;
}

function grid(canvas, ctx, mode) {
  const box = canvas.getBoundingClientRect();
  const width = Math.max(1, box.width);
  const height = Math.max(1, box.height);
  const k = Math.min(window.devicePixelRatio || 1, 1.5);
  canvas.width = Math.round(width * k);
  canvas.height = Math.round(height * k);
  ctx.setTransform(k, 0, 0, k, 0, 0);
  const size = width < 700 ? 11 : 13;
  ctx.font = `${size}px ${MONO}`;
  const narrow = ctx.measureText("M").width || size * 0.6;
  // Letters of other scripts are wider than the mono face: their cells are wider too.
  const cw = mode === "scripts" ? size * 1.25 : narrow;
  const ch = Math.round(size * 1.28);
  const cols = Math.ceil(width / cw);
  const rows = Math.ceil(height / ch);
  const count = cols * rows;
  const g = {
    width,
    height,
    size,
    cw,
    ch,
    cols,
    rows,
    glyph: Uint8Array.from({ length: count }, () => Math.floor(Math.random() * 255)),
    next: new Float64Array(count),
    order: Float32Array.from({ length: count }, Math.random),
    script: Uint8Array.from({ length: count }, () => 0),
    mask: null,
    key: null,
  };
  if (mode === "key") {
    // An fn key, centred low in the section: its outline and its letters as two masks.
    const side = Math.min(width * 0.3, 250, height * 0.36);
    const cx = width / 2;
    const cy = height - side * 0.78;
    const m = document.createElement("canvas");
    m.width = Math.ceil(width);
    m.height = Math.ceil(height);
    const c = m.getContext("2d", { willReadFrequently: true });
    if (c) {
      const x = cx - side / 2;
      const y = cy - side / 2;
      c.fillStyle = "#ff0000";
      c.beginPath();
      c.roundRect(x, y, side, side, side * 0.18);
      c.fill();
      c.globalCompositeOperation = "destination-out";
      c.beginPath();
      c.roundRect(x + ch * 1.1, y + ch * 1.1, side - ch * 2.2, side - ch * 2.2, side * 0.12);
      c.fill();
      c.globalCompositeOperation = "source-over";
      c.fillStyle = "#0000ff";
      c.font = `800 ${side * 0.5}px ${MONO}`;
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillText("fn", cx, cy + side * 0.02);
      const data = c.getImageData(0, 0, m.width, m.height).data;
      g.mask = new Uint8Array(count);
      for (let r = 0; r < rows; r++) {
        for (let col = 0; col < cols; col++) {
          const px = Math.min(m.width - 1, Math.floor((col + 0.5) * cw));
          const py = Math.min(m.height - 1, Math.floor((r + 0.5) * ch));
          const at = (py * m.width + px) * 4;
          g.mask[r * cols + col] = data[at + 3] > 100 ? (data[at + 2] > data[at] ? 2 : 1) : 0;
        }
      }
    }
    g.key = { cx, cy, side };
  }
  return g;
}

export function startField(canvas, mode) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let g = grid(canvas, ctx, mode);
  const start = performance.now();
  let last = 0;
  let visible = false;
  const levels = 6;
  const buckets = Array.from({ length: levels * 2 }, () => []);

  const draw = (now) => {
    const t = still ? 9000 : now - start;
    for (const b of buckets) b.length = 0;
    const { cols, rows } = g;

    // Per mode: how lit each cell is (0..1) and whether it is in the voice's colour.
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const i = r * cols + c;
        let lit = 0;
        let voice = false;
        if (mode === "wave") {
          // The waveform flows to the right, toward the written words.
          const mid = g.height * 0.56;
          const u = c * 0.16 - t * 0.0026;
          const amp = speech(u) * g.height * 0.24 + g.ch * 0.4;
          const d = Math.abs((r + 0.5) * g.ch - mid);
          // A clean silhouette: a bright edge, a soft inside in the voice's colour.
          if (d < amp) {
            const edge = amp - d < g.ch * 1.1;
            lit = edge ? 0.9 : 0.3 + 0.25 * (1 - d / amp);
            voice = !edge;
          }
        } else if (mode === "scripts") {
          // A diagonal sweep: where it passes, the script changes and the letters light up.
          const span = cols + rows * 0.8;
          const p = ((t * 0.012) % (span + 40)) - 20;
          const pos = c + r * 0.8;
          const near = 1 - Math.abs(pos - p) / 7;
          if (near > 0) {
            lit = near;
            voice = near > 0.55;
          }
          const passes = Math.floor((t * 0.012 + 20 - pos) / (span + 40));
          const s = (passes + 1000) % SCRIPTS.length;
          if (g.script[i] !== s) {
            g.script[i] = s;
            g.next[i] = 0;
          }
        } else if (mode === "key") {
          const m = g.mask ? g.mask[i] : 0;
          // Pressed every 3.4 s: the key brightens for a moment, then the voice rings go out.
          const cycle = t % 3400;
          const press = cycle < 260 ? 1 : 0;
          if (m === 1) lit = 0.45 + 0.4 * press;
          if (m === 2) {
            lit = 0.75 + 0.25 * press;
            voice = true;
          }
          if (g.key && m === 0) {
            const dx = (c + 0.5) * g.cw - g.key.cx;
            const dy = (r + 0.5) * g.ch - g.key.cy;
            const dist = Math.hypot(dx, dy);
            for (const delay of [260, 620]) {
              const age = cycle - delay;
              if (age < 0) continue;
              const radius = g.key.side * 0.62 + age * 0.32;
              const fade = clamp01(1 - (radius - g.key.side) / Math.max(g.width, g.height) / 0.75);
              const e = (dist - radius) / (g.ch * 0.9);
              const ring = Math.exp(-e * e) * fade;
              if (ring * 0.6 > lit) {
                lit = ring * 0.6;
                voice = ring > 0.6;
              }
            }
          }
        } else {
          // drift: a slow vertical light that crosses the right side of the band.
          const p = ((t * 0.00006) % 1.4) - 0.2;
          const x = c / cols;
          const near = 1 - Math.abs(x - (0.45 + p * 0.55)) / 0.1;
          // Softer, and never behind the menu at the top of the page.
          if (near > 0) lit = near * 0.4 * clamp01((x - 0.35) / 0.2) * clamp01((r * g.ch - 90) / 120);
        }

        if (now > g.next[i]) {
          g.glyph[i] = Math.floor(Math.random() * 255);
          g.next[i] = now + (lit > 0.2 ? 200 + Math.random() * 700 : 300 + Math.random() * 2600);
        }
        const level = Math.min(levels - 1, Math.floor(lit * levels));
        buckets[(voice ? levels : 0) + level].push(i);
      }
    }

    ctx.clearRect(0, 0, g.width, g.height);
    const base = mode === "drift" ? 0.05 : 0.08;
    buckets.forEach((list, b) => {
      const voice = b >= levels;
      const level = b % levels;
      const alpha = level === 0 && !voice ? base : 0.14 + (level / (levels - 1)) * 0.8;
      ctx.fillStyle = `rgb(${voice ? VOICE : CREAM} / ${alpha})`;
      for (const i of list) {
        const set = mode === "scripts" ? SCRIPTS[g.script[i]] : LATIN;
        const ch = set[g.glyph[i] % set.length];
        ctx.fillText(ch, (i % g.cols) * g.cw, Math.floor(i / g.cols) * g.ch + g.ch * 0.8);
      }
    });
  };

  const tick = (now) => {
    if (visible && now - last >= 40) {
      last = now;
      draw(now);
    }
    requestAnimationFrame(tick);
  };
  const relayout = () => {
    g = grid(canvas, ctx, mode);
    draw(performance.now());
  };
  new ResizeObserver(relayout).observe(canvas);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
  }).observe(canvas);
  document.fonts.load(`13px ${MONO}`).then(relayout, () => {});
  if (still) draw(performance.now());
  else requestAnimationFrame(tick);
}
