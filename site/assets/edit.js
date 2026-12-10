// Edit mode (?edit): lets the site's owner place the letter windows and pick Buddy's colour by
// hand, then save them into the project (assets/look.json, written by tools/dev-server.mjs).
// Only loaded with ?edit; the live site never fetches this file.
//
// Windows are kept as fractions of their section's width and height, so they stay put when the
// page is a little wider or narrower than the one they were drawn on.

import { look, place, redrawAll, applyBuddy, sectionKey, SECTIONS, edgeWindows } from "./letters.js";

const SWATCHES = [
  ["Violet", "#6c4fe0"],
  ["Indigo", "#3f51d8"],
  ["Teal", "#0e8f86"],
  ["Green", "#1f9d55"],
  ["Rose", "#d6336c"],
  ["Graphite", "#3b3f46"],
];
const MIN = 24; // smallest window, px

const css = `
.ed-ui { position:absolute; inset:0; z-index:60; cursor:crosshair; }
.ed-ui .ed-win { position:absolute; border:1.5px dashed #2a72d4; background:rgb(42 114 212 / 6%); cursor:move; border-radius:2px; }
.ed-ui .ed-win:hover, .ed-ui .ed-win.sel { border-style:solid; background:rgb(42 114 212 / 10%); }
.ed-ui .ed-x { position:absolute; top:-11px; right:-11px; width:22px; height:22px; border-radius:50%; border:0; background:#1b1b1b; color:#fff; font:600 13px/22px system-ui; cursor:pointer; padding:0; }
.ed-ui .ed-h { position:absolute; right:-6px; bottom:-6px; width:12px; height:12px; background:#2a72d4; border-radius:2px; cursor:nwse-resize; }
.ed-ui .ed-tag { position:absolute; left:8px; top:8px; font:500 11px/1 system-ui; color:#2a72d4; background:#fff; border:1px solid rgb(42 114 212 / 30%); padding:4px 6px; border-radius:4px; pointer-events:none; }
.ed-bar { position:fixed; left:50%; bottom:18px; transform:translateX(-50%); z-index:9999; display:flex; align-items:center; gap:14px;
  background:#17181b; color:#eceff3; font:500 13px/1.2 system-ui; white-space:nowrap; padding:10px 12px 10px 16px; border-radius:999px; box-shadow:0 12px 40px -12px rgb(0 0 0 / 50%); }
.ed-bar .ed-sw { display:flex; gap:6px; align-items:center; }
.ed-bar .ed-sw button { width:20px; height:20px; border-radius:50%; border:2px solid transparent; cursor:pointer; padding:0; }
.ed-bar .ed-sw button.on { border-color:#fff; }
.ed-bar input[type=color] { width:24px; height:24px; border:0; padding:0; background:none; cursor:pointer; }
.ed-bar .ed-b { white-space:nowrap; border:0; border-radius:999px; padding:8px 14px; font:inherit; cursor:pointer; background:#2b2d31; color:#eceff3; }
.ed-bar .ed-b.main { background:#eceff3; color:#17181b; }
.ed-bar .ed-msg { color:rgb(236 239 243 / 64%); min-width:96px; }
.ed-note { position:fixed; right:18px; bottom:84px; z-index:9999; width:300px; display:none; flex-direction:column; gap:8px;
  background:#fff; border:1px solid rgb(27 27 27 / 12%); border-radius:12px; padding:12px; box-shadow:0 12px 40px -12px rgb(0 0 0 / 30%); font:13px/1.4 system-ui; }
.ed-note.open { display:flex; }
.ed-note textarea { height:120px; resize:vertical; border:1px solid rgb(27 27 27 / 15%); border-radius:8px; padding:8px; font:inherit; }
.ed-help { position:fixed; left:18px; bottom:96px; z-index:9999; width:260px; background:#fff; border:1px solid rgb(27 27 27 / 12%);
  border-radius:12px; padding:12px 14px; font:13px/1.5 system-ui; color:#3b3f46; box-shadow:0 12px 40px -12px rgb(0 0 0 / 25%); }
.ed-help b { color:#1b1b1b; }
.ed-help button { float:right; border:0; background:none; font:600 14px system-ui; cursor:pointer; color:#7d8087; }
`;

let saved = { windows: {}, buddy: null, notes: {} };
let dirty = false;
let msg;

function say(text) { if (msg) msg.textContent = text; }
function changed() { dirty = true; say("Not saved"); redrawAll(); }

function overlay(section, i) {
  const key = sectionKey(i);
  const ui = document.createElement("div");
  ui.className = "ed-ui";
  // Inline, so the page's own rules for divs in sections can't move it.
  Object.assign(ui.style, { position: "absolute", inset: "0", zIndex: "60" });
  section.append(ui);
  const box = () => section.getBoundingClientRect();
  const list = () => look.windows[key] || (look.windows[key] = []);

  const render = () => {
    ui.replaceChildren();
    list().forEach((q, n) => {
      const d = document.createElement("div");
      d.className = "ed-win";
      Object.assign(d.style, { position: "absolute", left: `${q.x * 100}%`, top: `${q.y * 100}%`, width: `${q.w * 100}%`, height: `${q.h * 100}%` });
      const x = document.createElement("button");
      x.className = "ed-x";
      x.textContent = "×";
      x.title = "Remove this window";
      x.onpointerdown = (e) => e.stopPropagation();
      x.onclick = (e) => { e.stopPropagation(); list().splice(n, 1); render(); changed(); };
      const h = document.createElement("div");
      h.className = "ed-h";
      h.title = "Drag to resize";
      d.append(x, h);
      d.onpointerdown = (e) => drag(e, q, e.target === h ? "size" : "move", d);
      ui.append(d);
    });
    const tag = document.createElement("div");
    tag.className = "ed-tag";
    tag.textContent = `Section ${i + 1}: drag on empty space to add letters`;
    ui.append(tag);
  };

  const drag = (e, q, mode, d) => {
    e.preventDefault();
    e.stopPropagation();
    const b = box();
    const start = { x: e.clientX, y: e.clientY, q: { ...q } };
    d.setPointerCapture(e.pointerId);
    d.classList.add("sel");
    const move = (ev) => {
      const dx = (ev.clientX - start.x) / b.width, dy = (ev.clientY - start.y) / b.height;
      if (mode === "move") {
        q.x = Math.min(1 - q.w, Math.max(0, start.q.x + dx));
        q.y = Math.min(1 - q.h, Math.max(0, start.q.y + dy));
      } else {
        q.w = Math.min(1 - q.x, Math.max(MIN / b.width, start.q.w + dx));
        q.h = Math.min(1 - q.y, Math.max(MIN / b.height, start.q.h + dy));
      }
      Object.assign(d.style, { left: `${q.x * 100}%`, top: `${q.y * 100}%`, width: `${q.w * 100}%`, height: `${q.h * 100}%` });
      redrawAll();
    };
    const up = () => {
      d.removeEventListener("pointermove", move);
      d.classList.remove("sel");
      changed();
    };
    d.addEventListener("pointermove", move);
    d.addEventListener("pointerup", up, { once: true });
  };

  // Drawing a new window: press on empty space and drag out a rectangle.
  ui.addEventListener("pointerdown", (e) => {
    if (e.target !== ui || e.button !== 0) return;
    e.preventDefault();
    const b = box();
    const x0 = (e.clientX - b.left) / b.width, y0 = (e.clientY - b.top) / b.height;
    const q = { x: x0, y: y0, w: 0, h: 0 };
    const d = document.createElement("div");
    d.className = "ed-win sel";
    d.style.position = "absolute";
    ui.append(d);
    ui.setPointerCapture(e.pointerId);
    const move = (ev) => {
      const x1 = Math.min(1, Math.max(0, (ev.clientX - b.left) / b.width));
      const y1 = Math.min(1, Math.max(0, (ev.clientY - b.top) / b.height));
      q.x = Math.min(x0, x1); q.y = Math.min(y0, y1); q.w = Math.abs(x1 - x0); q.h = Math.abs(y1 - y0);
      Object.assign(d.style, { left: `${q.x * 100}%`, top: `${q.y * 100}%`, width: `${q.w * 100}%`, height: `${q.h * 100}%` });
    };
    const up = () => {
      ui.removeEventListener("pointermove", move);
      if (q.w * b.width >= MIN && q.h * b.height >= MIN) list().push(q);
      render();
      changed();
    };
    ui.addEventListener("pointermove", move);
    ui.addEventListener("pointerup", up, { once: true });
  });

  render();
  return { render, key, section };
}

export async function startEdit() {
  const style = document.createElement("style");
  style.textContent = css;
  document.head.append(style);
  try { saved = await (await fetch("/__look", { cache: "no-store" })).json(); } catch { /* first save */ }
  saved.windows ||= {};
  saved.notes ||= {};
  if (innerWidth < 700) {
    alertBox("Edit mode needs a wider window (700 px or more).");
    return;
  }

  place((key) => look.windows[key], true);
  const sections = [...document.querySelectorAll(SECTIONS)].map(overlay);

  const bar = document.createElement("div");
  bar.className = "ed-bar";
  const label = document.createElement("span");
  label.textContent = "Buddy colour";
  const sw = document.createElement("div");
  sw.className = "ed-sw";
  const current = () => look.buddy || getComputedStyle(document.documentElement).getPropertyValue("--buddy").trim();
  const pick = (hex) => {
    look.buddy = hex;
    applyBuddy(hex);
    for (const b of sw.querySelectorAll("button")) b.classList.toggle("on", b.dataset.hex === hex);
    custom.value = hex;
    changed();
  };
  for (const [name, hex] of SWATCHES) {
    const b = document.createElement("button");
    b.style.background = hex;
    b.title = name;
    b.dataset.hex = hex;
    b.onclick = () => pick(hex);
    sw.append(b);
  }
  const custom = document.createElement("input");
  custom.type = "color";
  custom.title = "Any colour";
  custom.value = /^#[0-9a-f]{6}$/i.test(current()) ? current() : "#6c4fe0";
  custom.oninput = () => pick(custom.value);
  sw.append(custom);
  for (const b of sw.querySelectorAll("button")) b.classList.toggle("on", b.dataset.hex === current());

  const button = (text, fn, main) => {
    const b = document.createElement("button");
    b.className = `ed-b${main ? " main" : ""}`;
    b.textContent = text;
    b.onclick = fn;
    return b;
  };
  const note = document.createElement("div");
  note.className = "ed-note";
  const ta = document.createElement("textarea");
  ta.placeholder = "Anything you want changed on this page, in your words. It is saved with the layout.";
  ta.value = saved.notes[location.pathname] || "";
  ta.oninput = changed;
  note.append(Object.assign(document.createElement("b"), { textContent: "Note for this page" }), ta);
  document.body.append(note);

  msg = document.createElement("span");
  msg.className = "ed-msg";
  msg.textContent = "Saved";

  const reset = () => {
    for (const s of sections) { look.windows[s.key] = edgeWindows(s.section); s.render(); }
    changed();
  };
  const clear = () => {
    for (const s of sections) { look.windows[s.key] = []; s.render(); }
    changed();
  };
  const save = async () => {
    say("Saving…");
    const out = { ...saved, buddy: look.buddy || null, windows: { ...saved.windows }, notes: { ...saved.notes } };
    for (const s of sections) out.windows[s.key] = look.windows[s.key].map((q) => ({
      x: +q.x.toFixed(4), y: +q.y.toFixed(4), w: +q.w.toFixed(4), h: +q.h.toFixed(4),
    }));
    if (ta.value.trim()) out.notes[location.pathname] = ta.value.trim();
    else delete out.notes[location.pathname];
    try {
      const r = await fetch("/__look", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(out, null, 2) });
      if (!r.ok) throw new Error(String(r.status));
      saved = out;
      dirty = false;
      say("Saved");
    } catch {
      say("Could not save: is the preview running from tools/dev-server.mjs?");
    }
  };
  bar.append(label, sw,
    button("Default", reset),
    button("Clear all", clear),
    button("Note", () => note.classList.toggle("open")),
    button("Save", save, true),
    msg,
    button("Done", () => { location.search = ""; }));
  document.body.append(bar);

  const help = document.createElement("div");
  help.className = "ed-help";
  help.innerHTML = `<button title="Close">×</button><b>Edit mode</b><br>
    Drag on empty space to add a block of letters.<br>
    Drag a block to move it, its corner to resize, × to remove.<br>
    Pick Buddy's colour below. Write what else you want in <b>Note</b>.<br>
    Press <b>Save</b> when done.`;
  help.querySelector("button").onclick = () => help.remove();
  document.body.append(help);

  addEventListener("beforeunload", (e) => { if (dirty) e.preventDefault(); });
  addEventListener("keydown", (e) => { if ((e.metaKey || e.ctrlKey) && e.key === "s") { e.preventDefault(); save(); } });
}

function alertBox(text) {
  const d = document.createElement("div");
  d.className = "ed-help";
  d.textContent = text;
  document.body.append(d);
}
