// Builds site/email/stage.gif, the banner at the top of the code emails, from tools/email-stage.html:
// headless Chrome draws each frame, ffmpeg makes the GIF. A GIF because inboxes strip CSS and
// script animation; Outlook on Windows shows only the first frame, so frame 0 is a finished picture.
// Run: node tools/build-email-stage.mjs   (needs Google Chrome and ffmpeg)
import { execFileSync, spawn } from "node:child_process";
import { mkdtempSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const PORT = 9466;
const FPS = 15;
const LOOP_MS = 3000;
const page = new URL("./email-stage.html", import.meta.url).href;
const out = new URL("../site/email/stage.gif", import.meta.url).pathname;

const tmp = mkdtempSync(join(tmpdir(), "subx-stage-"));
const chrome = spawn(CHROME, [
  "--headless=new",
  `--remote-debugging-port=${PORT}`,
  `--user-data-dir=${join(tmp, "profile")}`,
  "--hide-scrollbars",
  page,
]);

try {
  let target;
  for (let i = 0; i < 50 && !target; i++) {
    await new Promise((r) => setTimeout(r, 200));
    try {
      const list = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json();
      target = list.find((t) => t.type === "page" && t.url.startsWith("file:"));
    } catch {}
  }
  if (!target) throw new Error("Chrome did not open the page");
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((r) => (ws.onopen = r));
  let id = 0;
  const waiting = new Map();
  ws.onmessage = (m) => {
    const d = JSON.parse(m.data);
    waiting.get(d.id)?.(d);
  };
  const evaluate = (expression) =>
    new Promise((resolve) => {
      const n = ++id;
      waiting.set(n, (d) => resolve(d.result?.result?.value));
      ws.send(JSON.stringify({ id: n, method: "Runtime.evaluate", params: { expression, returnByValue: true } }));
    });
  for (let i = 0; i < 50 && !(await evaluate("window.ready === true")); i++) {
    await new Promise((r) => setTimeout(r, 100));
  }

  const frames = Math.round((LOOP_MS / 1000) * FPS);
  for (let f = 0; f < frames; f++) {
    const url = await evaluate(`frameAt(${(f * 1000) / FPS})`);
    writeFileSync(join(tmp, `f${String(f).padStart(3, "0")}.png`), Buffer.from(url.split(",")[1], "base64"));
  }
  ws.close();

  execFileSync("ffmpeg", [
    "-y", "-loglevel", "error", "-framerate", String(FPS), "-i", join(tmp, "f%03d.png"),
    "-filter_complex",
    "[0:v]split[a][b];[a]palettegen=max_colors=48:stats_mode=full[p];[b][p]paletteuse=dither=none:diff_mode=rectangle",
    "-loop", "0", out,
  ]);
  console.log(`stage.gif: ${frames} frames, ${Math.round(statSync(out).size / 1024)} KB`);
} finally {
  // Chrome writes its profile until it has exited: remove the folder only after.
  await new Promise((r) => {
    chrome.once("exit", r);
    chrome.kill();
  });
  rmSync(tmp, { recursive: true, force: true });
}
