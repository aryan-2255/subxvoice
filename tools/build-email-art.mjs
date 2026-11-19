// Draws the email art from the same numbers as the app's mark (apps/desktop/src/shared/mark.ts in
// the Mac repo), so the email, the site and the app show one brand:
//   site/email/motion.gif  the logo's motion (a wave breathing over a blinking underscore), looping
//   site/email/mark.png    the X of SUBX, still
// Run: node tools/build-email-art.mjs   (needs ffmpeg)
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const out = new URL("../site/email/", import.meta.url).pathname;
const BG = [0x16, 0x14, 0x12];
const CREAM = [0xf2, 0xe8, 0xc8];
const BLUE = [0x6b, 0x7c, 0xff];
const SS = 4; // supersampling per axis

/** Distance from p to the segment a–b. */
function segment(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}
const nearPolyline = (px, py, pts, r) => {
  for (let i = 1; i < pts.length; i++) if (segment(px, py, ...pts[i - 1], ...pts[i]) <= r) return true;
  return false;
};

/** One frame as RGB bytes: strokes are [points, colour] in a unit box, stroke width `w`. */
function frame(size, strokes, w) {
  const rgb = Buffer.alloc(size * size * 3);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const hits = strokes.map(() => 0);
    for (let sy = 0; sy < SS; sy++) for (let sx = 0; sx < SS; sx++) {
      const u = (x + (sx + 0.5) / SS) / size, v = (y + (sy + 0.5) / SS) / size;
      // The last stroke listed is drawn on top.
      for (let k = strokes.length - 1; k >= 0; k--) if (nearPolyline(u, v, strokes[k][0], w / 2)) { hits[k]++; break; }
    }
    let c = [...BG];
    strokes.forEach(([, colour], k) => {
      const a = hits[k] / (SS * SS);
      c = c.map((ch, i) => ch * (1 - a) + colour[i] * a);
    });
    rgb.set(c.map(Math.round), (y * size + x) * 3);
  }
  return rgb;
}

// ---- The motion (MOTION in mark.ts): 2.6 s loop, two breaths and two blinks. ----
const SIZE = 144, FRAMES = 52, MS = 50;
const wave = (scale) => {
  const pts = [];
  for (let i = 0; i <= 96; i++) {
    const x = 0.14 + (0.72 * i) / 96;
    pts.push([x, 0.42 - 0.11 * scale * Math.sin((Math.PI * 4 * (x - 0.14)) / 0.72)]);
  }
  return pts;
};
const tmp = mkdtempSync(join(tmpdir(), "subx-gif-"));
const raw = [];
for (let f = 0; f < FRAMES; f++) {
  const phase = (f % 26) / 26; // one breath per 1.3 s
  const scale = 1 - 0.5 * Math.sin(Math.PI * phase) ** 2;
  const cursorOn = f % 26 < 13;
  const strokes = [[wave(scale), BLUE]];
  if (cursorOn) strokes.push([[[0.56, 0.72], [0.84, 0.72]], CREAM]);
  raw.push(frame(SIZE, strokes, 0.08));
}
writeFileSync(join(tmp, "frames.rgb"), Buffer.concat(raw));
execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", `${SIZE}x${SIZE}`,
  "-r", String(1000 / MS), "-i", join(tmp, "frames.rgb"),
  "-filter_complex", "[0:v]split[a][b];[a]palettegen=max_colors=32:reserve_transparent=0[p];[b][p]paletteuse=dither=none",
  "-loop", "0", join(out, "motion.gif")]);

// ---- The mark (ON_PLATE proportions, on the dark header, no plate). ----
const C = Math.SQRT1_2, half = 0.33, amp = 0.075, halves = 4;
const markWave = [], line = [[0.5 - half * C, 0.5 - half * C], [0.5 + half * C, 0.5 + half * C]];
for (let i = 0; i <= 96; i++) {
  const u = -half + (2 * half * i) / 96;
  const v = -amp * Math.sin(((Math.PI * halves) / (2 * half)) * (u + half));
  markWave.push([0.5 + (u + v) * C, 0.5 + (v - u) * C]);
}
writeFileSync(join(tmp, "mark.rgb"), frame(SIZE, [[line, CREAM], [markWave, BLUE]], 0.075));
execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", `${SIZE}x${SIZE}`,
  "-i", join(tmp, "mark.rgb"), join(out, "mark.png")]);
rmSync(tmp, { recursive: true, force: true });
console.log("email art →", out);
