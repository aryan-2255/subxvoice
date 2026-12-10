// The letter sheet: the whole page is printed with letters from the scripts people speak, and
// everything on the page sits on top of it. Words carry their own white paper (CSS: .paper,
// .on-paper), cards and pills their own backgrounds, so the browser itself hides the letters
// under them; nothing is measured, so a heading that slides, sticks or types itself out is always
// on clean ground. This file only prints the sheet: which sections get letters (data-sheet: full,
// sides, none; data-print forces letters into one element's box), the fill as a section first
// comes into view, and the cursor's trail.

const GLYPHS = [
  ..."afkpdinsglqvwzrtmeyhbAKRSTMवखजरहचठगझतमनकशلعليتطقضحأمنسب国他你的她有说话字写日本語あいうえおかきくけこ한국어말글Ελληνικάжизньсловоதமிழ்বাংলাગુજરાતીעבריתไทย",
].filter((c) => !/\p{M}/u.test(c));

export const CW = 10; // one letter cell, px: paper margins are whole cells (CSS --cw, --ch)
export const CH = 13;
const FONT = '11px "JetBrains Mono", ui-monospace, monospace';
const SIDE_MIN = 6; // a side strip narrower than this many cells is not printed at all
const TRAIL = 52; // px round the cursor's path that the trail reaches
const TC = 64, TR = 48; // the repeating block of letters, in cells
const WIPE = 0.9; // s for the first screen's letters to print, left to right, when the page opens

type Band = { el: HTMLElement; top: number; bottom: number; tone: 1 | 2; cols: [number, number][]; seen: number };

const still = matchMedia("(prefers-reduced-motion: reduce)").matches;

export function startSheet() {
  const canvas = document.createElement("canvas");
  canvas.className = "field";
  canvas.setAttribute("aria-hidden", "true");
  document.body.prepend(canvas);
  const ctx = canvas.getContext("2d")!;
  const k = Math.min(devicePixelRatio || 1, 2);
  let W = 0, H = 0, cols = 0;
  let bands: Band[] = [];
  const tiles: Record<number, CanvasPattern> = {};
  let drawnAt = "";

  // The sheet repeats a 64 x 48 block of letters; the cursor's trail draws the very same letter
  // over a cell, so a touched letter turns and tints but stays itself.
  const glyphAt = (c: number, r: number) => GLYPHS[((((c % TC) * 73856093) ^ ((r % TR) * 19349663)) >>> 0) % GLYPHS.length];
  const tile = (rgb: string, alpha: number) => {
    const tc = TC, tr = TR;
    const t = document.createElement("canvas");
    t.width = tc * CW * k;
    t.height = tr * CH * k;
    const g = t.getContext("2d")!;
    g.scale(k, k);
    g.font = FONT;
    g.textAlign = "center";
    g.fillStyle = `rgb(${rgb} / ${alpha})`;
    for (let r = 0; r < tr; r++)
      for (let c = 0; c < tc; c++) g.fillText(glyphAt(c, r), c * CW + CW / 2, r * CH + CH - 3);
    return ctx.createPattern(t, "repeat")!;
  };

  // Where each section prints: whole rows of cells, so no letter is ever cut at a band's edge.
  const layout = () => {
    // Resizing a canvas wipes it, so only when the window itself changed: a page that grows (an
    // answer opening) keeps its letters on screen while the bands move.
    if (W !== innerWidth || H !== innerHeight) {
      W = innerWidth;
      H = innerHeight;
      canvas.width = Math.round(W * k);
      canvas.height = Math.round(H * k);
      canvas.style.width = `${W}px`;
      canvas.style.height = `${H}px`;
    }
    if (!tiles[1]) { tiles[1] = tile("24 25 27", 0.17); tiles[2] = tile("236 239 243", 0.075); }
    cols = Math.ceil(W / CW);
    const gutter = document.querySelector("main .wrap")?.getBoundingClientRect().left ?? 20;
    const old = bands;
    bands = [];
    for (const el of document.querySelectorAll<HTMLElement>("[data-sheet]")) {
      const mode = el.dataset.sheet;
      if (mode === "none") continue;
      const box = el.getBoundingClientRect();
      const top = Math.round((box.top + scrollY) / CH), bottom = Math.round((box.bottom + scrollY) / CH);
      // On a phone the margin beside a card is too thin to read as texture, so the letters keep
      // inside the page's margins there: bands between things, never strips beside them.
      let spans: [number, number][] = W < 760 ? [[Math.ceil(gutter / CW), Math.floor((W - gutter) / CW)]] : [[0, cols]];
      if (mode === "sides") {
        // Only beside the reading column; a margin too thin to read as texture stays plain.
        const wrap = el.querySelector(".wrap")?.getBoundingClientRect();
        const left = wrap ? Math.floor((wrap.left - 20) / CW) : 0;
        const right = wrap ? Math.ceil((wrap.right + 20) / CW) : cols;
        spans = [];
        if (left >= SIDE_MIN) spans.push([0, left]);
        if (cols - right >= SIDE_MIN) spans.push([right, cols]);
      }
      const prior = old.find((b) => b.el === el);
      bands.push({ el, top, bottom, tone: el.dataset.tone === "dark" ? 2 : 1, cols: spans, seen: still ? 0 : prior ? prior.seen : -1 });
    }
    // Forced by hand: an element with data-print gets letters in its own box, whatever its section says.
    for (const el of document.querySelectorAll<HTMLElement>("[data-print]")) {
      const box = el.getBoundingClientRect();
      const top = Math.round((box.top + scrollY) / CH), bottom = Math.round((box.bottom + scrollY) / CH);
      const span: [number, number] = [Math.max(0, Math.round(box.left / CW)), Math.min(cols, Math.round(box.right / CW))];
      const prior = old.find((b) => b.el === el);
      const tone = el.closest<HTMLElement>("[data-tone]")?.dataset.tone === "dark" ? 2 : 1;
      bands.push({ el, top, bottom, tone, cols: [span], seen: still ? 0 : prior ? prior.seen : -1 });
    }
    drawnAt = "";
  };

  // The letters are the page, so they are there before you scroll to them: what is on screen when
  // the page opens prints in once, left to right; every section below is printed a screen ahead
  // of you, already whole, so scrolling never shows letters arriving (it read as loading).
  const opening = performance.now();
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      const b = bands.find((x) => x.el === e.target);
      if (b && b.seen < 0) b.seen = performance.now() - opening < 400 && e.boundingClientRect.top < innerHeight ? performance.now() : 0;
      io.unobserve(e.target);
    }
  }, { rootMargin: "0px 0px 100% 0px", threshold: 0 });

  // The cursor's trail: letters along its path turn its way and tint blue, then settle.
  type Cell = { c: number; r: number; e: number; a: number; nx: number; ny: number; age: number; tone: number };
  const active = new Map<number, Cell>();
  let prev: { x: number; y: number } | null = null;
  const toneAt = (r: number, c: number) => {
    for (const b of bands) if (r >= b.top && r < b.bottom && b.seen >= 0 && b.cols.some(([a, z]) => c >= a && c < z)) return b.tone;
    return 0;
  };
  if (!still && matchMedia("(pointer: fine)").matches) {
    addEventListener("pointermove", (e) => {
      const p = { x: e.clientX, y: e.clientY + scrollY };
      const q = prev;
      prev = p;
      if (!q) return;
      const dx = p.x - q.x, dy = p.y - q.y, len = Math.hypot(dx, dy);
      if (len < 2) return;
      const angle = Math.atan2(dy, dx);
      const c0 = Math.max(0, Math.floor((Math.min(p.x, q.x) - TRAIL) / CW)), c1 = Math.min(cols - 1, Math.ceil((Math.max(p.x, q.x) + TRAIL) / CW));
      const r0 = Math.floor((Math.min(p.y, q.y) - TRAIL) / CH), r1 = Math.ceil((Math.max(p.y, q.y) + TRAIL) / CH);
      for (let r = r0; r <= r1; r++)
        for (let c = c0; c <= c1; c++) {
          const tone = toneAt(r, c);
          if (!tone) continue;
          const cx = c * CW + CW / 2, cy = r * CH + CH / 2;
          const t = Math.max(0, Math.min(1, ((cx - q.x) * dx + (cy - q.y) * dy) / (len * len)));
          const d = Math.hypot(q.x + dx * t - cx, q.y + dy * t - cy);
          if (d > TRAIL) continue;
          // Soft at the edge, stronger near the path and when the hand moves faster.
          const fall = 1 - d / TRAIL, e2 = fall * fall * Math.min(1, 0.4 + len / 18);
          const key = r * 4096 + c, old = active.get(key);
          const px = q.x + dx * t, py = q.y + dy * t, nd = Math.max(1, d);
          if (!old || old.e < e2) active.set(key, { c, r, e: e2, a: angle, nx: (cx - px) / nd, ny: (cy - py) / nd, age: 0, tone });
        }
    }, { passive: true });
  }

  // From the sheet's own ink to the voice's blue, so the start and end of a touch are seamless;
  // 32 steps per tone, worked out once.
  const inks = [1, 2].map((tone) => {
    const [from, to, base] = tone === 2 ? [[236, 239, 243], [159, 208, 255], 0.075] : [[24, 25, 27], [42, 114, 212], 0.17];
    return [...Array(33).keys()].map((n) => {
      const life = n / 32, m = Math.min(1, life * 1.6);
      return `rgb(${from.map((v, i) => Math.round(v + (to[i] - v) * m)).join(" ")} / ${(base + (0.9 - base) * life).toFixed(3)})`;
    });
  });
  const ink = (tone: number, life: number) => inks[tone - 1][Math.round(Math.min(1, life) * 32)];

  let last = performance.now();
  const draw = (now: number) => {
    const dt = (now - last) / 1000;
    last = now;
    const sy = scrollY;
    const printing = bands.some((b) => b.seen > 0 && (now - b.seen) / 1000 < WIPE + 0.6);
    const key = `${sy}|${W}|${bands.length}`;
    if (key === drawnAt && !printing && !active.size) return;
    drawnAt = key;
    ctx.setTransform(k, 0, 0, k, 0, 0);
    ctx.clearRect(0, 0, W, H);
    const shift = new DOMMatrix().scale(1 / k).translate(0, -sy * k);
    tiles[1].setTransform(shift);
    tiles[2].setTransform(shift);
    const ra = Math.floor(sy / CH), rb = Math.ceil((sy + H) / CH) + 1;
    for (const b of bands) {
      if (b.seen < 0 || b.bottom < ra || b.top > rb) continue;
      ctx.fillStyle = tiles[b.tone];
      for (let r = Math.max(ra, b.top); r < Math.min(rb, b.bottom); r++) {
        let reach = cols;
        if (b.seen > 0) {
          // Upper rows sooner; an ease out so the print settles rather than stops.
          const lag = ((r - b.top) / Math.max(1, b.bottom - b.top)) * 0.5;
          const p = Math.max(0, Math.min(1, ((now - b.seen) / 1000 - lag) / WIPE));
          reach = Math.ceil(cols * (1 - (1 - p) ** 3));
        }
        for (const [a, z] of b.cols) {
          const e = Math.min(z, reach);
          if (e > a) ctx.fillRect(a * CW, r * CH - sy, (e - a) * CW, CH);
        }
      }
    }
    if (active.size) {
      ctx.font = FONT;
      ctx.textAlign = "center";
      ctx.textBaseline = "alphabetic"; // as the sheet prints them, so a letter starts exactly in place
      for (const [id, cell] of active) {
        cell.age += dt;
        const rise = Math.min(1, cell.age / 0.12);
        const fade = cell.age < 0.3 ? 1 : Math.max(0, 1 - (cell.age - 0.3) / 1.3);
        const life = cell.e * rise * fade * fade * (3 - 2 * fade); // smooth in, smooth out
        if (cell.age > 0.3 && life < 0.01) { active.delete(id); continue; }
        const y = cell.r * CH - sy;
        if (y < -CH || y > H) continue;
        ctx.setTransform(k, 0, 0, k, 0, 0);
        ctx.clearRect(cell.c * CW, y, CW, CH);
        // One transform per letter (turn, a touch larger, a step aside), set directly: no save/restore.
        const sc = (1 + 0.3 * life) * k, cos = Math.cos(cell.a * life) * sc, sin = Math.sin(cell.a * life) * sc;
        ctx.setTransform(cos, sin, -sin, cos, (cell.c * CW + CW / 2 + cell.nx * 3 * life) * k, (y + CH / 2 + cell.ny * 3 * life) * k);
        ctx.fillStyle = ink(cell.tone, life);
        ctx.fillText(glyphAt(cell.c, cell.r), 0, CH / 2 - 3);
      }
      ctx.setTransform(k, 0, 0, k, 0, 0);
    }
  };

  let queued = false;
  const relayout = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; layout(); });
  };
  new ResizeObserver(relayout).observe(document.body);
  addEventListener("resize", relayout);
  layout();
  for (const b of bands) if (b.seen < 0) io.observe(b.el);
  return draw;
}
