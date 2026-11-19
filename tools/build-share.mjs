// Renders tools/share.html into site/assets/img/share.png (1200×630), the picture shown when a
// link to the site is shared. Serves the repo on a local port, as module scripts will not load
// from file://. Run: node tools/build-share.mjs   (needs Google Chrome)
import { spawn } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const repo = new URL("..", import.meta.url).pathname;
const tmp = mkdtempSync(join(tmpdir(), "subx-share-"));
const server = spawn("python3", ["-m", "http.server", "8765", "--bind", "127.0.0.1"], { cwd: repo, stdio: "ignore" });
const chrome = spawn(CHROME, ["--headless=new", "--remote-debugging-port=9467", `--user-data-dir=${join(tmp, "p")}`,
  "--hide-scrollbars", "--window-size=1200,630", "--force-device-scale-factor=1", "about:blank"]);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
try {
  let target;
  for (let i = 0; i < 50 && !target; i++) {
    await wait(200);
    try { target = (await (await fetch("http://127.0.0.1:9467/json")).json()).find((t) => t.type === "page"); } catch {}
  }
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((r) => (ws.onopen = r));
  let id = 0; const waiting = new Map();
  ws.onmessage = (m) => { const d = JSON.parse(m.data); waiting.get(d.id)?.(d.result); };
  const call = (method, params = {}) => new Promise((r) => { const n = ++id; waiting.set(n, r); ws.send(JSON.stringify({ id: n, method, params })); });
  await call("Emulation.setDeviceMetricsOverride", { width: 1200, height: 630, deviceScaleFactor: 1, mobile: false });
  await call("Page.navigate", { url: "http://127.0.0.1:8765/tools/share.html" });
  for (let i = 0; i < 60; i++) {
    await wait(200);
    const r = await call("Runtime.evaluate", { expression: "window.ready === true", returnByValue: true });
    if (r?.result?.value) break;
  }
  const shot = await call("Page.captureScreenshot", { format: "png", clip: { x: 0, y: 0, width: 1200, height: 630, scale: 1 } });
  writeFileSync(new URL("../site/assets/img/share.png", import.meta.url), Buffer.from(shot.data, "base64"));
  ws.close();
  console.log("share.png written");
} finally {
  server.kill();
  await new Promise((r) => { chrome.once("exit", r); chrome.kill(); });
  rmSync(tmp, { recursive: true, force: true });
}
