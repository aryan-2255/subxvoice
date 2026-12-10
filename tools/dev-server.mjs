// Local preview of site/ with one extra: the page's edit mode (?edit) can save the look it was given
// (texture windows, Buddy's colour) to site/assets/look.json, so the owner can show the design by
// doing it. The owner's notes for each page go to tools/look-notes.json instead, which is not part of
// the published site. Listens on 127.0.0.1 only; writes those two files and nothing else.
//
//   node tools/dev-server.mjs [port]      then open http://127.0.0.1:4173/?edit

import { createServer } from "node:http";
import { readFile, writeFile, stat } from "node:fs/promises";
import { extname, join, normalize, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(fileURLToPath(new URL("../site", import.meta.url)));
const look = join(root, "assets", "look.json");
const notes = resolve(fileURLToPath(new URL("./look-notes.json", import.meta.url)));
const readJson = async (file) => { try { return JSON.parse(await readFile(file, "utf8")); } catch { return {}; } };
const port = Number(process.argv[2]) || 4173;
const types = {
  ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".mjs": "text/javascript",
  ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp",
  ".ico": "image/x-icon", ".woff2": "font/woff2", ".txt": "text/plain", ".xml": "application/xml", ".webmanifest": "application/manifest+json",
};

createServer(async (req, res) => {
  const url = new URL(req.url, "http://127.0.0.1");
  if (req.method === "GET" && url.pathname === "/__look") {
    const data = { windows: {}, buddy: null, ...(await readJson(look)), notes: await readJson(notes) };
    res.writeHead(200, { "content-type": "application/json", "cache-control": "no-store" }).end(JSON.stringify(data));
    return;
  }
  if (req.method === "POST" && url.pathname === "/__look") {
    let body = "";
    for await (const chunk of req) { body += chunk; if (body.length > 200_000) { res.writeHead(413).end(); return; } }
    try {
      const { notes: said = {}, ...data } = JSON.parse(body);
      await writeFile(look, `${JSON.stringify(data, null, 2)}\n`);
      await writeFile(notes, `${JSON.stringify(said, null, 2)}\n`);
      res.writeHead(200, { "content-type": "application/json" }).end('{"ok":true}');
    } catch {
      res.writeHead(400).end();
    }
    return;
  }
  if (req.method !== "GET" && req.method !== "HEAD") { res.writeHead(405).end(); return; }
  let path = normalize(join(root, decodeURIComponent(url.pathname)));
  if (path !== root && !path.startsWith(root + sep)) { res.writeHead(403).end(); return; }
  try {
    if ((await stat(path)).isDirectory()) path = join(path, "index.html");
    const data = await readFile(path);
    res.writeHead(200, { "content-type": types[extname(path)] || "application/octet-stream", "cache-control": "no-store" });
    res.end(req.method === "HEAD" ? undefined : data);
  } catch {
    try {
      res.writeHead(404, { "content-type": "text/html; charset=utf-8" }).end(await readFile(join(root, "404.html")));
    } catch {
      res.writeHead(404).end("Not found");
    }
  }
}).listen(port, "127.0.0.1", () => console.log(`preview: http://127.0.0.1:${port}/  (edit mode: add ?edit)`));
