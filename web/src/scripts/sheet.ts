// The letter sheet: the whole page is printed with letters from the scripts people speak, and
// everything on the page sits on top of it. Words carry their own white paper (CSS: .paper,
// .on-paper), cards and pills their own backgrounds, so the browser itself hides the letters
// under them; nothing is measured, so a heading that slides, sticks or types itself out is always
// on clean ground. This file only prints the sheet: which sections get letters (data-sheet: full,
// sides, none; data-print forces letters into one element's box), the fill as a section first
// comes into view, and the cursor's glow.

const GLYPHS = [
  ..."afkpdinsglqvwzrtmeyhbAKRSTMवखजरहचठगझतमनकशلعليتطقضحأمنسب国他你的她有说话字写日本語あいうえおかきくけこ한국어말글Ελληνικάжизньсловоதமிழ்বাংলাગુજરાતીעבריתไทย",
].filter((c) => !/\p{M}/u.test(c));

export const CW = 10; // one letter cell, px: paper margins are whole cells (CSS --cw, --ch)
export const CH = 13;
const FONT = '11px "JetBrains Mono", ui-monospace, monospace';
const SIDE_MIN = 6; // a side strip narrower than this many cells is not printed at all
const TRAIL = 52; // px round the cursor's path that a slow trail reaches; a flick reaches further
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
  // (the trail's pictures below use the same map, by index)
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

  // The cursor's trail: letters along its path light up a soft blue where they are, then settle.
  type Cell = { c: number; r: number; e: number; age: number; tone: number; life?: number };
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
      const ux = dx / len, uy = dy / len;
      // A flick carries further: the faster the hand, the wider the glow, and it runs on ahead of
      // the cursor along its way, fading with distance.
      const speed = Math.min(1, len / 60);
      const reach = TRAIL * (1 + 1.2 * speed);
      const ahead = 260 * speed * speed;
      const ex = p.x + ux * ahead, ey = p.y + uy * ahead, span = len + ahead;
      const c0 = Math.max(0, Math.floor((Math.min(ex, q.x) - reach) / CW)), c1 = Math.min(cols - 1, Math.ceil((Math.max(ex, q.x) + reach) / CW));
      const r0 = Math.floor((Math.min(ey, q.y) - reach) / CH), r1 = Math.ceil((Math.max(ey, q.y) + reach) / CH);
      for (let r = r0; r <= r1; r++)
        for (let c = c0; c <= c1; c++) {
          const cx = c * CW + CW / 2, cy = r * CH + CH / 2;
          const along = Math.max(0, Math.min(span, (cx - q.x) * ux + (cy - q.y) * uy));
          const d = Math.hypot(q.x + ux * along - cx, q.y + uy * along - cy);
          // Past the cursor the reach narrows and the force fades, like a wave running out.
          const past = along > len ? (along - len) / Math.max(1, ahead) : 0;
          const width = reach * (1 - 0.55 * past);
          if (d > width) continue;
          const tone = toneAt(r, c);
          if (!tone) continue;
          const fall = 1 - d / width;
          const e2 = fall * fall * Math.min(1, 0.4 + len / 18) * (1 - past) ** 1.5;
          if (e2 < 0.03) continue;
          const key = r * 4096 + c, old = active.get(key);
          if (old && old.e >= e2) continue;
          active.set(key, { c, r, e: e2, age: 0, tone });
        }
    }, { passive: true });
  }

  // Every letter the trail can show, drawn once as a small picture with its soft glow, in a few
  // steps from the sheet's own ink to the voice's blue. A touched letter stays exactly where it is
  // and only lights up; drawing live text and blur every frame is what made the page feel heavy.
  const MIX = 5, SW = Math.ceil(CW * 2.4 * k), SH = Math.ceil(CH * 2.4 * k);
  const PER = 24, ROWS = Math.ceil(GLYPHS.length / PER);
  let atlas: HTMLCanvasElement | null = null;
  const glyphIndex = (c: number, r: number) => ((((c % TC) * 73856093) ^ ((r % TR) * 19349663)) >>> 0) % GLYPHS.length;
  const makeAtlas = () => {
    const a = document.createElement("canvas");
    a.width = PER * SW;
    a.height = ROWS * SH * MIX * 2;
    const g = a.getContext("2d")!;
    g.font = FONT;
    g.textAlign = "center";
    g.textBaseline = "alphabetic";
    [[[24, 25, 27], [42, 114, 212], "42 114 212"], [[236, 239, 243], [159, 208, 255], "159 208 255"]].forEach(([from, to, halo], t) => {
      for (let m = 0; m < MIX; m++) {
        const f = m / (MIX - 1);
        g.fillStyle = `rgb(${(from as number[]).map((v, i) => Math.round(v + ((to as number[])[i] - v) * f)).join(" ")})`;
        // The light round a letter grows as it turns blue: soft, never a shape of its own.
        g.shadowColor = `rgb(${halo} / ${0.55 * f})`;
        g.shadowBlur = 5 * f * k;
        GLYPHS.forEach((ch, n) => {
          const x = (n % PER) * SW + SW / 2, y = ((t * MIX + m) * ROWS + Math.floor(n / PER)) * SH + SH / 2;
          g.setTransform(k, 0, 0, k, x, y);
          g.fillText(ch, 0, CH / 2 - 3);
        });
      }
    });
    return a;
  };
  const BASE = [0, 0.17, 0.075];

  let last = performance.now();
  let dirty: number[] | null = null;
  const draw = (now: number) => {
    const dt = (now - last) / 1000;
    last = now;
    const sy = scrollY;
    const printing = bands.some((b) => b.seen > 0 && (now - b.seen) / 1000 < WIPE + 0.6);
    const key = `${sy}|${W}|${bands.length}`;
    const whole = key !== drawnAt || printing;
    if (!whole && !active.size && !dirty) return;
    drawnAt = key;
    // Only the strip the trail touched is painted again while the page stands still: repainting the
    // whole screen for a few dozen letters is what made the cursor feel heavy.
    let x0 = 0, y0 = 0, x1 = W, y1 = H;
    if (!whole) {
      x0 = Infinity; y0 = Infinity; x1 = -Infinity; y1 = -Infinity;
      const grow = (c: number, r: number) => {
        // A letter's glow spills a little past its square, so the strip reaches past it.
        x0 = Math.min(x0, (c - 3) * CW); x1 = Math.max(x1, (c + 4) * CW);
        y0 = Math.min(y0, (r - 3) * CH - sy); y1 = Math.max(y1, (r + 4) * CH - sy);
      };
      for (const cell of active.values()) grow(cell.c, cell.r);
      if (dirty) grow(dirty[0], dirty[1]), grow(dirty[2], dirty[3]);
      x0 = Math.max(0, x0); y0 = Math.max(0, y0); x1 = Math.min(W, x1); y1 = Math.min(H, y1);
      if (x1 <= x0 || y1 <= y0) { dirty = null; return; }
    }
    dirty = null;
    ctx.setTransform(k, 0, 0, k, 0, 0);
    ctx.save();
    ctx.beginPath();
    ctx.rect(x0, y0, x1 - x0, y1 - y0);
    ctx.clip();
    ctx.clearRect(x0, y0, x1 - x0, y1 - y0);
    const shift = new DOMMatrix().scale(1 / k).translate(0, -sy * k);
    tiles[1].setTransform(shift);
    tiles[2].setTransform(shift);
    const ra = Math.max(Math.floor(sy / CH), Math.floor((sy + y0) / CH)), rb = Math.min(Math.ceil((sy + H) / CH) + 1, Math.ceil((sy + y1) / CH) + 1);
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
      atlas ??= makeAtlas();
      const live: Cell[] = [];
      let lo: number[] | null = null;
      for (const [id, cell] of active) {
        cell.age += dt;
        const rise = Math.min(1, cell.age / 0.12);
        const fade = cell.age < 0.3 ? 1 : Math.max(0, 1 - (cell.age - 0.3) / 1.3);
        const life = cell.e * rise * fade * fade * (3 - 2 * fade); // smooth in, smooth out
        if (cell.age > 0.3 && life < 0.01) {
          // Gone: its square is painted plain once more on the next frame.
          lo = lo ? [Math.min(lo[0], cell.c), Math.min(lo[1], cell.r), Math.max(lo[2], cell.c), Math.max(lo[3], cell.r)] : [cell.c, cell.r, cell.c, cell.r];
          active.delete(id);
          continue;
        }
        const y = cell.r * CH - sy;
        if (y < -CH || y > H) continue;
        cell.life = life;
        live.push(cell);
      }
      // Every touched square is cleared before any letter is drawn: a letter thrown into its
      // neighbour's square would otherwise be cut by that neighbour's clearing.
      ctx.setTransform(k, 0, 0, k, 0, 0);
      for (const cell of live) ctx.clearRect(cell.c * CW, cell.r * CH - sy, CW, CH);
      for (const cell of live) {
        const life = cell.life!, y = cell.r * CH - sy;
        ctx.setTransform(1, 0, 0, 1, (cell.c * CW + CW / 2) * k, (y + CH / 2) * k);
        const n = glyphIndex(cell.c, cell.r), m = Math.round(Math.min(1, life * 1.6) * (MIX - 1));
        ctx.globalAlpha = BASE[cell.tone] + (0.75 - BASE[cell.tone]) * Math.min(1, life);
        ctx.drawImage(atlas, (n % PER) * SW, (((cell.tone - 1) * MIX + m) * ROWS + Math.floor(n / PER)) * SH, SW, SH, -SW / 2, -SH / 2, SW, SH);
      }
      ctx.globalAlpha = 1;
      dirty = lo;
    }
    ctx.restore();
    ctx.setTransform(k, 0, 0, k, 0, 0);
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
  // The trail's pictures are drawn while the page is idle, so the first touch has nothing to wait for.
  if (!still) (window.requestIdleCallback ?? ((f: () => void) => setTimeout(f, 300)))(() => { atlas ??= makeAtlas(); });
  return draw;
}
