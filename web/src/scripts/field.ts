// The letter field: one canvas pinned behind the whole page, drawing a quiet texture of letters
// from the scripts people speak. Words cut clean paper out of it; anything with its own solid
// background (a pill, a card, a button) simply sits on top.
//
// The page is laid out once as a grid of letter cells in document coordinates. Each section says
// where letters may go (data-field: full, edges, none); the text in it is carved out; then every
// strip too thin to read as texture, and every pocket too small to feel intended, is removed. So
// the letters always come in generous, deliberate blocks, never as slivers between two paragraphs.
// Scrolling only redraws the visible rows from that grid, which is cheap.

const GLYPHS = [
  ..."afkpdinsglqvwzrtmeyhbAKRSTMवखजरहचठगझतमनकशلعليتطقضحأمنسب国他你的她有说话字写日本語あいうえおかきくけこ한국어말글Ελληνικάжизньсловоதமிழ்বাংলাગુજરાતીעבריתไทย",
].filter((c) => !/\p{M}/u.test(c));

const CW = 10; // one letter cell, px
const CH = 13;
const FONT = '11px "JetBrains Mono", ui-monospace, monospace';
const PAD = 2; // cells of paper kept round a line of text
const PAD_HEAD = 3; // and round a heading
const MIN_W = 6; // a block of letters is at least this many cells wide...
const MIN_H = 4; // ...and this many tall, or it is not drawn
const MIN_AREA = 90; // and a lone pocket smaller than this is dropped
const POCKET = 26; // letters shut in by paper on both sides and narrower than this become paper
const INK = "24 25 27"; // letters on paper
const LIGHT = "236 239 243"; // letters on the dark bands
const TRAIL = 46; // px round the cursor's path that turn and tint
const WIPE = 0.9; // s for a section's letters to fill in, left to right

type Band = { top: number; bottom: number; tone: 1 | 2; seen: number };

const still = matchMedia("(prefers-reduced-motion: reduce)").matches;

export function startField() {
  const canvas = document.createElement("canvas");
  canvas.className = "field";
  canvas.setAttribute("aria-hidden", "true");
  document.body.prepend(canvas);
  const ctx = canvas.getContext("2d")!;
  const k = Math.min(devicePixelRatio || 1, 2);

  let W = 0, H = 0; // viewport
  let cols = 0, rows = 0; // the document's grid
  let cells = new Uint8Array(0); // 0 paper, 1 ink letters, 2 light letters
  let runs: Int32Array[] = []; // per row: [start, end, tone, start, end, tone, ...]
  let bands: Band[] = [];
  let rowBand = new Int16Array(0);
  const tiles: Record<number, CanvasPattern> = {};
  let drawnAt = "";

  // The two textures, drawn once: a tile of random letters, repeated.
  const tile = (rgb: string, alpha: number) => {
    const tc = 64, tr = 48;
    const t = document.createElement("canvas");
    t.width = tc * CW * k;
    t.height = tr * CH * k;
    const g = t.getContext("2d")!;
    g.scale(k, k);
    g.font = FONT;
    g.textAlign = "center";
    g.fillStyle = `rgb(${rgb} / ${alpha})`;
    for (let r = 0; r < tr; r++)
      for (let c = 0; c < tc; c++)
        g.fillText(GLYPHS[(Math.random() * GLYPHS.length) | 0], c * CW + CW / 2, r * CH + CH - 3);
    return ctx.createPattern(t, "repeat")!;
  };

  const solid = new WeakMap<Element, boolean>();
  const onTop = (el: Element, stop: Element) => {
    for (let p: Element | null = el; p && p !== stop; p = p.parentElement) {
      let s = solid.get(p);
      if (s === undefined) {
        const cs = getComputedStyle(p);
        const a = cs.backgroundColor.match(/[\d.]+/g);
        const alpha = !a ? 0 : a.length > 3 ? +a[3] : 1;
        s = alpha > 0.85 || cs.backgroundImage !== "none";
        solid.set(p, s);
      }
      if (s) return true;
    }
    return false;
  };

  const layout = () => {
    W = innerWidth;
    H = innerHeight;
    canvas.width = Math.round(W * k);
    canvas.height = Math.round(H * k);
    canvas.style.width = `${W}px`;
    canvas.style.height = `${H}px`;
    tiles[1] = tile(INK, 0.17);
    tiles[2] = tile(LIGHT, 0.075);

    const docH = document.documentElement.scrollHeight;
    cols = Math.ceil(W / CW);
    rows = Math.ceil(docH / CH);
    cells = new Uint8Array(cols * rows);
    rowBand = new Int16Array(rows).fill(-1);
    const old = bands;
    bands = [];
    const sy = scrollY;

    // Where letters may go, section by section.
    for (const section of document.querySelectorAll<HTMLElement>("[data-field]")) {
      const mode = section.dataset.field;
      if (mode === "none") continue;
      const box = section.getBoundingClientRect();
      const top = box.top + sy, bottom = box.bottom + sy;
      const tone: 1 | 2 = section.dataset.tone === "dark" ? 2 : 1;
      const r0 = Math.max(0, Math.round(top / CH)), r1 = Math.min(rows, Math.round(bottom / CH));
      const prior = old.find((b) => Math.abs(b.top - r0) < 3);
      const band = bands.push({ top: r0, bottom: r1, tone, seen: prior ? prior.seen : -1 }) - 1;
      let c0 = 0, c1 = cols;
      let inner: [number, number] | null = null;
      if (mode === "edges") {
        // Only outside the reading column: the letters frame the section.
        const wrap = section.querySelector(".wrap")?.getBoundingClientRect();
        if (wrap) inner = [Math.floor((wrap.left - 24) / CW), Math.ceil((wrap.right + 24) / CW)];
      }
      for (let r = r0; r < r1; r++) {
        rowBand[r] = band;
        for (let c = c0; c < c1; c++) {
          if (inner && c >= inner[0] && c < inner[1]) continue;
          cells[r * cols + c] = tone;
        }
      }
      // Carve out what is written: each line of text tight to its words, each picture to its box.
      const carve = (x0: number, y0: number, x1: number, y1: number, pad: number) => {
        const a = Math.max(0, Math.floor(x0 / CW) - pad), b = Math.min(cols, Math.ceil(x1 / CW) + pad);
        const ra = Math.max(r0, Math.floor((y0 + sy) / CH) - pad), rb = Math.min(r1, Math.ceil((y1 + sy) / CH) + pad);
        for (let r = ra; r < rb; r++) cells.fill(0, r * cols + a, r * cols + b);
      };
      // Where things will rest, not where an entrance animation holds them now: a heading line waits
      // a line lower before it rises, and the paper has to be cut where it lands.
      const moved = new Map<Element, [number, number]>();
      const offset = (el: Element | null): [number, number] => {
        if (!el || el === section) return [0, 0];
        let o = moved.get(el);
        if (!o) {
          const up = offset(el.parentElement);
          const t = getComputedStyle(el).transform;
          const m = t && t !== "none" ? new DOMMatrixReadOnly(t) : null;
          o = [up[0] + (m ? m.m41 : 0), up[1] + (m ? m.m42 : 0)];
          moved.set(el, o);
        }
        return o;
      };
      const range = document.createRange();
      for (const el of section.querySelectorAll<HTMLElement>("*")) {
        if (el.closest("[data-field-skip], [data-float]") || onTop(el, section)) continue;
        const cs = getComputedStyle(el);
        if (cs.visibility === "hidden" || cs.display === "none") continue;
        const [dx, dy] = offset(el);
        if (el.matches("[data-quiet]")) {
          const q = el.getBoundingClientRect();
          carve(q.left - dx, q.top - dy, q.right - dx, q.bottom - dy, 1);
          continue;
        }
        if (/^(IMG|SVG|CANVAS|VIDEO|BUTTON|INPUT|SELECT|TEXTAREA|svg)$/.test(el.tagName)) {
          const q = el.getBoundingClientRect();
          if (q.width > 0) carve(q.left - dx, q.top - dy, q.right - dx, q.bottom - dy, PAD);
          continue;
        }
        const head = /^H[1-3]$/.test(el.tagName);
        for (const n of el.childNodes) {
          if (n.nodeType !== 3 || !n.textContent?.trim()) continue;
          range.selectNodeContents(n);
          for (const q of range.getClientRects()) if (q.width > 0) carve(q.left - dx, q.top - dy, q.right - dx, q.bottom - dy, head ? PAD_HEAD : PAD);
        }
      }
    }

    tidy();
    runs = [];
    for (let r = 0; r < rows; r++) {
      const out: number[] = [];
      let c = 0;
      while (c < cols) {
        const t = cells[r * cols + c];
        if (!t) { c++; continue; }
        let e = c;
        while (e < cols && cells[r * cols + e] === t) e++;
        out.push(c, e, t);
        c = e;
      }
      runs.push(Int32Array.from(out));
    }
    drawnAt = "";
    watchBands();
  };

  // Opening (shrink, then grow back) drops every strip narrower than MIN_W or shorter than MIN_H
  // while keeping the corners of real blocks; then small lone pockets go too.
  const tidy = () => {
    const n = cols * rows;
    const tone = cells;
    // Letters caught between two things on the page (between columns, beside a short line) read as
    // leftovers, not texture: they go. A run that reaches the edge of the screen frames the page and stays.
    for (let r = 0; r < rows; r++) {
      const row = r * cols;
      let c = 0;
      while (c < cols) {
        if (!tone[row + c]) { c++; continue; }
        let e = c;
        while (e < cols && tone[row + e]) e++;
        if (c > 0 && e < cols && e - c < POCKET) tone.fill(0, row + c, row + e);
        c = e;
      }
    }
    const a = new Uint8Array(n);
    for (let i = 0; i < n; i++) a[i] = tone[i] ? 1 : 0;
    // A cell survives the shrink if the whole MIN_W x MIN_H box starting at it is letters.
    const across = new Uint16Array(n); // letters running right from each cell
    for (let r = 0; r < rows; r++) {
      let run = 0;
      for (let c = cols - 1; c >= 0; c--) { run = a[r * cols + c] ? run + 1 : 0; across[r * cols + c] = run; }
    }
    const core = new Uint8Array(n);
    for (let c = 0; c < cols; c++) {
      let run = 0;
      for (let r = rows - 1; r >= 0; r--) {
        run = across[r * cols + c] >= MIN_W ? run + 1 : 0;
        if (run >= MIN_H) core[r * cols + c] = 1;
      }
    }
    // Grow back: every cell inside a surviving box.
    const keep = new Uint8Array(n);
    for (let r = 0; r < rows; r++)
      for (let c = 0; c < cols; c++) {
        if (!core[r * cols + c]) continue;
        for (let y = r; y < r + MIN_H; y++) keep.fill(1, y * cols + c, y * cols + c + MIN_W);
      }
    // Small pockets, by flood fill.
    const seen = new Uint8Array(n);
    const stack: number[] = [];
    const group: number[] = [];
    for (let i = 0; i < n; i++) {
      if (!keep[i] || seen[i]) continue;
      group.length = 0;
      stack.push(i);
      seen[i] = 1;
      while (stack.length) {
        const j = stack.pop()!;
        group.push(j);
        const r = (j / cols) | 0, c = j % cols;
        if (c > 0 && keep[j - 1] && !seen[j - 1]) { seen[j - 1] = 1; stack.push(j - 1); }
        if (c < cols - 1 && keep[j + 1] && !seen[j + 1]) { seen[j + 1] = 1; stack.push(j + 1); }
        if (r > 0 && keep[j - cols] && !seen[j - cols]) { seen[j - cols] = 1; stack.push(j - cols); }
        if (r < rows - 1 && keep[j + cols] && !seen[j + cols]) { seen[j + cols] = 1; stack.push(j + cols); }
      }
      if (group.length < MIN_AREA) for (const j of group) keep[j] = 0;
    }
    for (let i = 0; i < n; i++) if (!keep[i]) tone[i] = 0;
  };

  // Each band's letters fill in, left to right, the first time it comes into view.
  let io: IntersectionObserver | null = null;
  const watchBands = () => {
    io?.disconnect();
    if (still) { bands.forEach((b) => (b.seen = 0)); return; }
    io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        const i = +(e.target as HTMLElement).dataset.band!;
        if (bands[i] && bands[i].seen < 0) bands[i].seen = performance.now();
        io!.unobserve(e.target);
      }
    }, { threshold: 0.15 });
    let i = 0;
    for (const section of document.querySelectorAll<HTMLElement>("[data-field]")) {
      if (section.dataset.field === "none") continue;
      section.dataset.band = String(i++);
      if (bands[+section.dataset.band]?.seen < 0) io.observe(section);
    }
  };

  // The cursor's trail: letters along the path turn its way and tint blue, then settle.
  const trail: { x: number; y: number; t: number }[] = [];
  const active = new Map<number, { c: number; r: number; e: number; a: number; age: number }>();
  if (!still && matchMedia("(pointer: fine)").matches) {
    addEventListener("pointermove", (e) => {
      const p = { x: e.clientX, y: e.clientY + scrollY, t: performance.now() };
      const q = trail[trail.length - 1];
      trail.push(p);
      if (trail.length > 8) trail.shift();
      if (!q) return;
      const dx = p.x - q.x, dy = p.y - q.y, len = Math.hypot(dx, dy);
      if (len < 2) return;
      const angle = Math.atan2(dy, dx);
      const c0 = Math.floor((Math.min(p.x, q.x) - TRAIL) / CW), c1 = Math.ceil((Math.max(p.x, q.x) + TRAIL) / CW);
      const r0 = Math.floor((Math.min(p.y, q.y) - TRAIL) / CH), r1 = Math.ceil((Math.max(p.y, q.y) + TRAIL) / CH);
      for (let r = Math.max(0, r0); r <= Math.min(rows - 1, r1); r++)
        for (let c = Math.max(0, c0); c <= Math.min(cols - 1, c1); c++) {
          if (!cells[r * cols + c]) continue;
          const cx = c * CW + CW / 2, cy = r * CH + CH / 2;
          const t = Math.max(0, Math.min(1, ((cx - q.x) * dx + (cy - q.y) * dy) / (len * len)));
          const d = Math.hypot(q.x + dx * t - cx, q.y + dy * t - cy);
          if (d > TRAIL) continue;
          const key = r * 4096 + c;
          const e2 = 1 - d / TRAIL;
          const old = active.get(key);
          if (!old || old.e < e2) active.set(key, { c, r, e: e2, a: angle, age: 0 });
        }
    }, { passive: true });
  }
  const glyphAt = (c: number, r: number) => GLYPHS[(c * 7919 + r * 104729) % GLYPHS.length];

  // Things that move with the scroll (a heading that stays on screen while its list goes by) carry
  // their own clean paper with them, cut afresh every frame.
  const floats = () => [...document.querySelectorAll<HTMLElement>("[data-float]")];
  const range = document.createRange();
  const floatHoles = (sy: number) => {
    const out: number[][] = [];
    for (const el of floats()) {
      // Nothing to show yet (a line between two scenes): the letters run on under it.
      if (+getComputedStyle(el).opacity < 0.05) continue;
      const words = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      const rects: DOMRect[] = [];
      for (let n = words.nextNode(); n; n = words.nextNode()) {
        if (!n.textContent?.trim()) continue;
        range.selectNodeContents(n);
        rects.push(...range.getClientRects());
      }
      for (const img of el.querySelectorAll("img, svg")) rects.push(img.getBoundingClientRect());
      // A line that is fading in or out still gets its paper: words appear on clean ground.
      for (const q of rects) {
        if (!q.width || q.bottom < 0 || q.top > H) continue;
        // Never leave a sliver between the hole and the edge of the screen.
        let a = Math.floor(q.left / CW) - PAD_HEAD, b = Math.ceil(q.right / CW) + PAD_HEAD;
        if (a < MIN_W) a = 0;
        if (cols - b < MIN_W) b = cols;
        const ra = Math.floor((q.top + sy) / CH) - PAD_HEAD, rb = Math.ceil((q.bottom + sy) / CH) + PAD_HEAD;
        out.push([a * CW, ra * CH - sy, (b - a) * CW, (rb - ra) * CH]);
      }
    }
    return out;
  };

  let last = performance.now();
  const draw = (now: number) => {
    const dt = (now - last) / 1000;
    last = now;
    const sy = scrollY;
    const wiping = bands.some((b) => b.seen > 0 && (now - b.seen) / 1000 < WIPE + 0.6);
    const holes = floatHoles(sy);
    const key = `${sy}|${W}|${rows}|${holes.join(";")}`;
    if (key === drawnAt && !wiping && !active.size) return;
    drawnAt = key;
    ctx.setTransform(k, 0, 0, k, 0, 0);
    ctx.clearRect(0, 0, W, H);
    const shift = new DOMMatrix().scale(1 / k).translate(0, -sy * k);
    tiles[1].setTransform(shift);
    tiles[2].setTransform(shift);
    const ra = Math.max(0, Math.floor(sy / CH)), rb = Math.min(rows, Math.ceil((sy + H) / CH) + 1);
    for (let r = ra; r < rb; r++) {
      const list = runs[r];
      if (!list || !list.length) continue;
      const b = bands[rowBand[r]];
      let reach = cols;
      if (b) {
        if (b.seen < 0) continue;
        if (b.seen > 0) {
          // Upper rows of the band sooner; an ease out so the fill settles rather than stops.
          const lag = ((r - b.top) / Math.max(1, b.bottom - b.top)) * 0.5;
          const p = Math.max(0, Math.min(1, ((now - b.seen) / 1000 - lag) / WIPE));
          reach = cols * (1 - (1 - p) ** 3);
        }
      }
      const y = r * CH - sy;
      for (let i = 0; i < list.length; i += 3) {
        const s = list[i], e = Math.min(list[i + 1], reach);
        if (e <= s) continue;
        ctx.fillStyle = tiles[list[i + 2]];
        ctx.fillRect(s * CW, y, (e - s) * CW, CH);
      }
    }
    for (const [x, y, w2, h2] of holes) ctx.clearRect(x, y, w2, h2);
    if (active.size) {
      ctx.font = FONT;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      for (const [id, cell] of active) {
        cell.age += dt;
        const life = cell.age < 0.25 ? cell.e : cell.e * Math.max(0, 1 - (cell.age - 0.25) / 0.9);
        if (life < 0.02) { active.delete(id); continue; }
        const y = cell.r * CH - sy;
        if (y < -CH || y > H) continue;
        const tone = cells[cell.r * cols + cell.c];
        ctx.clearRect(cell.c * CW, y, CW, CH);
        ctx.save();
        ctx.translate(cell.c * CW + CW / 2, y + CH / 2);
        ctx.rotate(cell.a * life);
        ctx.fillStyle = tone === 2 ? `rgb(159 208 255 / ${0.25 + 0.6 * life})` : `rgb(42 114 212 / ${0.2 + 0.6 * life})`;
        ctx.fillText(glyphAt(cell.c, cell.r), 0, 0);
        ctx.restore();
      }
    }
  };

  // Lay out again whenever the page's shape changes (fonts, an open answer, a resize), once per frame.
  let queued = false;
  const relayout = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; layout(); });
  };
  new ResizeObserver(relayout).observe(document.body);
  addEventListener("resize", relayout);
  document.fonts.ready.then(relayout);
  layout();
  return draw;
}
