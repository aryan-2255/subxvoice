import { startField } from "./field.js";
import { startStage } from "./stage.js";
import { startColumns } from "./letters.js";

const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/* ---------- The mark's motion ---------- */

// The logo's motion, from the same numbers as the app (apps/desktop/src/shared/mark.ts, MOTION):
// a wave that breathes over an underscore that blinks. Drawn into every [data-motion].
const MOTION = { from: 14, to: 86, y: 42, amp: 11, halves: 4, line: [56, 84, 72], stroke: 8 };
function motionSvg() {
  const { from, to, y, amp, halves } = MOTION;
  let d = "";
  for (let i = 0; i <= 96; i++) {
    const x = from + ((to - from) * i) / 96;
    const v = -amp * Math.sin((Math.PI * halves * (x - from)) / (to - from));
    d += `${i ? "L" : "M"}${x.toFixed(2)} ${(y + v).toFixed(2)} `;
  }
  const [x1, x2, ly] = MOTION.line;
  return `<svg viewBox="0 0 100 100" aria-hidden="true"><path class="motion-wave" d="${d.trim()}" fill="none" stroke="#9bc7f7" stroke-width="${MOTION.stroke}" stroke-linecap="round" stroke-linejoin="round"/><line class="motion-cursor" x1="${x1}" y1="${ly}" x2="${x2}" y2="${ly}" stroke="currentColor" stroke-width="${MOTION.stroke}" stroke-linecap="round"/></svg>`;
}
for (const el of $$("[data-motion]")) el.innerHTML = motionSvg();

/* ---------- The stage and the bar ---------- */

const stage = $("#stage");
if (stage) startStage(stage);
for (const canvas of $$("canvas[data-field]")) startField(canvas, canvas.dataset.field);
startColumns();

const bar = $(".bar");
const onScroll = () => bar?.classList.toggle("scrolled", scrollY > 40);
addEventListener("scroll", onScroll, { passive: true });
onScroll();

/* ---------- The visitor's own computer first ---------- */

// Windows visitors see Windows as the main button; everyone else, the Mac.
if (/Windows/i.test(navigator.userAgent)) {
  for (const group of $$("[data-downloads]")) {
    const win = $("[data-os=windows]", group);
    const mac = $("[data-os=mac]", group);
    if (!win || !mac) continue;
    group.prepend(win);
    win.classList.replace("ghost", "cream");
    mac.classList.replace("cream", "ghost");
  }
}

/* ---------- Headline: what talking does ---------- */

const typed = $(".typed");
if (typed && !still) {
  const words = ["It writes.", "It fixes.", "It formats.", "It replies.", "It books.", "It posts.", "It explains.", "It learns.", "It's done."];
  (async () => {
    let shown = typed.textContent ?? "";
    for (let i = 1; ; i = (i + 1) % words.length) {
      await wait(2600);
      while (shown.length > 3) {
        shown = shown.slice(0, -1);
        typed.textContent = shown;
        await wait(38);
      }
      const next = words[i];
      while (shown.length < next.length) {
        shown = next.slice(0, shown.length + 1);
        typed.textContent = shown;
        await wait(70);
      }
    }
  })();
}

/* ---------- Reveal on scroll ---------- */

const reveal = new IntersectionObserver(
  (entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add("in");
      reveal.unobserve(entry.target);
    }
  },
  { rootMargin: "0px 0px -10% 0px" },
);
for (const el of $$(".reveal")) reveal.observe(el);

/* ---------- Said → written ---------- */

// Each example: the words as spoken (a leading "~" marks a word the rewrite drops), then the text
// that lands. All are things the app does today.
const EXAMPLES = [
  {
    said: "let's meet at ~two, ~actually ~no, three on thursday",
    written: "Let's meet at 3 on Thursday.",
  },
  {
    said: "~so ~um I ~I think the ~the launch is ready to go",
    written: "I think the launch is ready to go.",
  },
  {
    said: "for the trip we need tickets passports and a charger",
    written: "For the trip we need:\n• Tickets\n• Passports\n• A charger",
  },
  {
    said: "hi sam the report is done I'll send it tonight thanks",
    written: "Hi Sam,\n\nThe report is done. I'll send it tonight.\n\nThanks",
  },
];
const CYCLE_MS = 9000;

const demo = $(".demo");
if (demo) {
  const tabs = $$(".tab", demo);
  const said = $(".said", demo);
  const written = $(".written", demo);
  const working = $(".working", demo);
  const bars = $$(".screen .wave i", demo);
  demo.style.setProperty("--cycle", `${CYCLE_MS}ms`);
  let run = 0;
  let current = 0;
  let timer = 0;

  const level = (on) => {
    for (const bar of bars) bar.style.height = on ? `${25 + Math.random() * 75}%` : "30%";
  };

  const play = async (index) => {
    const mine = ++run;
    current = index;
    clearTimeout(timer);
    tabs.forEach((tab, i) => {
      tab.setAttribute("aria-selected", String(i === index));
      // Restart the fill line on the open tab.
      tab.style.animation = "none";
      void tab.offsetWidth;
      tab.style.animation = "";
    });
    const example = EXAMPLES[index];
    said.innerHTML = "";
    written.classList.remove("in");
    written.textContent = example.written;
    const spans = example.said.split(" ").map((word) => {
      const span = document.createElement("span");
      span.className = "w";
      const drop = word.startsWith("~");
      span.textContent = drop ? word.slice(1) : word;
      if (drop) span.dataset.drop = "";
      said.append(span, " ");
      return span;
    });

    if (still) {
      for (const span of spans) span.classList.add("on", ...(span.dataset.drop !== undefined ? ["drop"] : []));
      written.classList.add("in");
    } else {
      // Spoken word by word, with the level moving, then the key comes up.
      for (const span of spans) {
        if (mine !== run) return;
        span.classList.add("on");
        level(true);
        await wait(150 + Math.random() * 120);
      }
      level(false);
      await wait(300);
      if (mine !== run) return;
      for (const span of spans) if (span.dataset.drop !== undefined) span.classList.add("drop");
      working.classList.add("on");
      await wait(700);
      if (mine !== run) return;
      working.classList.remove("on");
      written.classList.add("in");
    }
    timer = setTimeout(() => play((current + 1) % EXAMPLES.length), still ? CYCLE_MS : CYCLE_MS - 3200);
  };

  tabs.forEach((tab, i) => tab.addEventListener("click", () => play(i)));
  // Starts when it is first seen, so the first example is not half over by the time anyone looks.
  const once = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    once.disconnect();
    play(0);
  });
  once.observe(demo);
}

/* ---------- Card: every app ---------- */

const appName = $(".app-name");
if (appName && !still) {
  const apps = ["Mail", "Slack", "Notes", "Google Docs", "WhatsApp", "VS Code", "Notion", "Messages"];
  let i = 0;
  setInterval(() => {
    appName.style.opacity = "0";
    setTimeout(() => {
      i = (i + 1) % apps.length;
      appName.textContent = `in ${apps[i]}`;
      appName.style.opacity = "1";
    }, 300);
  }, 1800);
  const pillBars = $$(".pill .wave i");
  setInterval(() => {
    for (const bar of pillBars) bar.style.height = `${25 + Math.random() * 75}%`;
  }, 140);
}

/* ---------- Card: learns your words ---------- */

const learnName = $(".learn mark");
const toast = $(".toast");
if (learnName && toast && !still) {
  (async () => {
    for (;;) {
      learnName.textContent = "Arnav";
      toast.classList.remove("in");
      await wait(1600);
      // The user fixes it after the paste: a letter goes in.
      learnName.textContent = "Aarnav";
      await wait(700);
      toast.classList.add("in");
      await wait(3200);
    }
  })();
}

/* ---------- Card: your style per app ---------- */

const STYLES = {
  formal: "I'm running a little late and will be there in about ten minutes.",
  casual: "Running late, be there in 10.",
  very_casual: "running late, there in 10",
};
const seg = $(".seg");
const bubble = $(".bubble");
if (seg && bubble) {
  const buttons = $$("button", seg);
  const choose = (name) => {
    for (const b of buttons) b.setAttribute("aria-pressed", String(b.dataset.style === name));
    bubble.style.opacity = "0";
    setTimeout(() => {
      bubble.textContent = STYLES[name];
      bubble.style.opacity = "1";
    }, 180);
  };
  let auto = 0;
  const order = ["formal", "casual", "very_casual"];
  for (const b of buttons) {
    b.addEventListener("click", () => {
      clearInterval(auto);
      choose(b.dataset.style);
    });
  }
  if (!still) {
    let i = 0;
    auto = setInterval(() => {
      i = (i + 1) % order.length;
      choose(order[i]);
    }, 2600);
  }
}

/* ---------- Year in the footer ---------- */

for (const el of $$("[data-year]")) el.textContent = String(new Date().getFullYear());

/* ---------- What people say: real, approved feedback only ---------- */

// Feedback lives on our server (subx.feedback). Only what we approved comes back; until there is
// some, the page keeps its invitation. Everything a person wrote goes in as text, never as HTML.
const API = "https://api.subxvoice.app";
const STAR = "M12 2.6l2.9 6 6.6.8-4.9 4.5 1.3 6.5L12 17.2l-5.9 3.2 1.3-6.5L2.5 9.4l6.6-.8z";

const card = (item) => {
  const figure = document.createElement("figure");
  figure.className = "voice-card";
  const stars = document.createElement("div");
  stars.className = "rating";
  stars.setAttribute("aria-label", `${item.rating} out of 5 stars`);
  for (let i = 1; i <= 5; i++) {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");
    if (i > item.rating) svg.classList.add("off");
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", STAR);
    svg.append(path);
    stars.append(svg);
  }
  const quote = document.createElement("blockquote");
  quote.textContent = item.text;
  const who = document.createElement("figcaption");
  const where = { mac: "on Mac", windows: "on Windows", other: "on Mac and Windows" }[item.platform] ?? "";
  who.textContent = [item.name || "Someone using SUBXVoice", where].filter(Boolean).join(", ");
  figure.append(stars, quote, who);
  return figure;
};

const walls = $$("[data-voices-wall]");
if (walls.length) {
  fetch(`${API}/public/feedback`)
    .then((response) => (response.ok ? response.json() : { items: [] }))
    .then(({ items }) => {
      if (!Array.isArray(items) || items.length === 0) return;
      for (const wall of walls) {
        const track = $("[data-voices-track]", wall);
        if (!track) continue;
        // Enough cards to move: shown twice, so the loop has no seam. A few: they just sit there.
        const moving = items.length >= 4 && !still;
        for (const item of moving ? [...items, ...items] : items) track.append(card(item));
        if (moving) {
          track.style.setProperty("--drift", `${items.length * 9}s`);
          for (const copy of [...track.children].slice(items.length)) copy.setAttribute("aria-hidden", "true");
        } else track.classList.add("still");
        wall.hidden = false;
      }
      $("[data-voices-empty]")?.setAttribute("hidden", "");
      $("[data-voices-more]")?.removeAttribute("hidden");
    })
    .catch(() => {});
}

/* ---------- The feedback form ---------- */

const form = $("[data-feedback-form]");
if (form) {
  const status = $("[data-feedback-status]", form);
  const button = $("button[type=submit]", form);
  const say = (text, kind = "") => {
    status.textContent = text;
    status.className = `form-status ${kind}`;
  };
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const data = new FormData(form);
    const rating = Number(data.get("rating"));
    const text = String(data.get("text") ?? "").trim();
    if (!rating) return say("Choose a rating from 1 to 5 stars.", "error");
    if (text.length < 10) return say("Write a few words about how it went.", "error");
    button.disabled = true;
    say("Sending...");
    try {
      const response = await fetch(`${API}/public/feedback`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          rating,
          text,
          name: String(data.get("name") ?? ""),
          platform: String(data.get("platform") ?? ""),
          website: String(data.get("website") ?? ""),
        }),
      });
      const reply = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(reply.message || "That didn't go through. Try again in a moment.");
      form.reset();
      say("Thank you. We read every message, and the ones we approve appear on this site.", "ok");
    } catch (error) {
      say(error instanceof Error && error.message ? error.message : "That didn't go through. Try again in a moment.", "error");
    } finally {
      button.disabled = false;
    }
  });
}

/* ---------- Pricing: monthly or yearly, in the visitor's own currency ---------- */

// The page is built with the starting dollar prices. The live ones come from our server, which
// also decides the currency from where the visitor is (rupees in India, dollars everywhere else):
// there is no switch, and the price shown is the price charged. The amounts stay hidden for a
// moment until the server answers, so nobody sees one currency flash into another; if it doesn't
// answer, the dollar prices show.
const pricingRoot = $("[data-pricing]");
if (pricingRoot) {
  let interval = "year";
  let data = {
    currency: "USD",
    plans: [
      { id: "pro", price: { month: 8, year: 6 } },
      { id: "power", price: { month: 12, year: 10 } },
    ],
  };
  const money = (n, currency) =>
    currency === "INR" ? `₹${n.toLocaleString("en-IN")}` : `$${n.toLocaleString("en-US")}`;
  // Only whether a plan has a limit: how many free words there are is never shown.
  const wordsLine = (plan) =>
    plan.unlimited ? (plan.id === "power" ? "Unlimited words, per person" : "Unlimited words") : "Free words every week";

  const draw = () => {
    const { currency } = data;
    for (const b of $$("[data-interval]", pricingRoot))
      b.setAttribute("aria-pressed", String(b.dataset.interval === interval));
    let best = 0;
    for (const plan of data.plans) {
      const card = $(`[data-plan="${plan.id}"]`, pricingRoot);
      if (!card) continue;
      if (plan.name) {
        $("[data-name]", card).textContent = plan.name;
        const head = $(`[data-plan-head="${plan.id}"]`);
        if (head) head.textContent = plan.name;
      }
      if (plan.unlimited !== undefined) $("[data-words]", card).textContent = wordsLine(plan);
      const p = plan.price;
      if (!p) continue;
      const per = plan.id === "power" ? ", per person" : "";
      $("[data-amount]", card).textContent = money(p[interval], currency);
      $("[data-unit]", card).textContent =
        interval === "year" ? `a month${per}, billed yearly (${money(p.year * 12, currency)})` : `a month${per}`;
      if (p.month > 0) best = Math.max(best, Math.round((1 - p.year / p.month) * 100));
    }
    const zero = $("[data-zero]", pricingRoot);
    if (zero) zero.textContent = money(0, currency);
    const note = $("[data-currency-note]", pricingRoot);
    if (note) note.textContent = currency === "INR" ? "Prices in Indian rupees." : "Prices in US dollars.";
    const save = $("[data-save]", pricingRoot);
    if (save) save.textContent = best > 0 ? `save up to ${best}%` : "";
  };

  const ready = () => pricingRoot.classList.add("priced");
  for (const b of $$("[data-interval]", pricingRoot))
    b.addEventListener("click", () => {
      interval = b.dataset.interval;
      draw();
    });
  draw();
  const fallback = setTimeout(ready, 1500);

  fetch(`${API}/public/pricing`)
    .then((response) => (response.ok ? response.json() : null))
    .then((live) => {
      if (!live || !Array.isArray(live.plans)) return;
      data = live;
      const trialName = live.trial ? (live.plans.find((p) => p.id === live.trial.plan)?.name ?? "") : "";
      for (const el of $$(".page-hero .lede, [data-cta]")) {
        if (!live.trial) el.textContent = el.textContent.replace("Start 14 days free", "Download free");
        else
          el.textContent = el.textContent
            .replace("14 days of Plus", `${live.trial.days} days of ${trialName}`)
            .replace("Start 14 days free", `Start ${live.trial.days} days free`);
      }
      for (const card of $$("[data-plan]", pricingRoot)) {
        const isPopular = card.dataset.plan === live.popular;
        card.classList.toggle("popular", isPopular);
        const cta = $("[data-cta]", card);
        cta?.classList.toggle("cream", isPopular);
        cta?.classList.toggle("ink", !isPopular);
      }
      const flag = $("[data-flag]", pricingRoot);
      const popular = $(`[data-plan="${live.popular}"]`, pricingRoot);
      if (flag && popular && !popular.contains(flag)) popular.prepend(flag);
      draw();
    })
    .catch(() => {})
    .finally(() => {
      clearTimeout(fallback);
      ready();
    });
}

/* ---------- The pill in each page's top band ---------- */

for (const pill of $$("[data-minipill]")) {
  const phrases = JSON.parse(pill.dataset.minipill);
  const cells = [...pill.querySelectorAll(".mp-glyphs i")];
  const live = pill.querySelector(".mp-live");
  const sweep = [...pill.querySelectorAll(".mp-sweep i")];
  if (still) {
    live.textContent = phrases[0];
    continue;
  }
  let talking = false;
  let visible = true;
  let level = 0;
  new IntersectionObserver(([e]) => (visible = e.isIntersecting)).observe(pill);
  // The voice: a speech-like level, letters lit by column, the middle row first (as in the pill).
  const light = () => {
    if (talking && visible) {
      level = Math.max(0, Math.min(1, level + (Math.random() - 0.45) * 0.35));
      cells.forEach((c, k) => {
        const row = Math.floor(k / 14);
        const col = k % 14;
        const loud = level * (0.6 + 0.4 * Math.sin(col * 0.9 + performance.now() / 160));
        const l = row === 1 ? loud / 0.35 : (loud - 0.45) / 0.35;
        c.className = l > 0.8 ? "lit" : l > 0.25 ? "half" : "";
      });
    }
    setTimeout(light, 70);
  };
  light();
  (async () => {
    for (let n = 0; ; n = (n + 1) % phrases.length) {
      while (!visible || document.hidden) await wait(400);
      pill.className = "mini-pill";
      live.textContent = "";
      talking = true;
      for (const w of phrases[n].split(" ")) {
        live.textContent += (live.textContent ? " " : "") + w;
        await wait(240);
      }
      await wait(400);
      talking = false;
      cells.forEach((c) => (c.className = ""));
      pill.classList.add("writing");
      for (let r = 0; r < 2; r++)
        for (const g of sweep) {
          g.classList.add("on");
          await wait(110);
          g.classList.remove("on");
        }
      pill.className = "mini-pill done";
      await wait(1800);
    }
  })();
}

/* ---------- Download: the visitor's own computer, marked ---------- */

{
  const mine = /Windows/i.test(navigator.userAgent) ? "windows" : /Mac/i.test(navigator.userAgent) ? "mac" : "";
  if (mine) for (const row of $$(".d2-choice")) row.classList.toggle("here", row.dataset.os === mine);
}

/* ---------- Download: by request, opened by a personal link ---------- */

// Downloads are invite only (2026-12-10). A choice fills in the request form; someone we approved
// arrives with ?invite=… and our server answers with the installers, which turn the choices into
// the real downloads. The files' addresses are never in the page itself.
{
  const form = $("[data-request-form]");
  if (form) {
    const status = $("[data-request-status]", form);
    const button = $("button[type=submit]", form);
    const platform = $("select[name=platform]", form);
    const say = (text, kind = "") => {
      status.textContent = text;
      status.className = `form-status ${kind}`;
    };
    if (/Windows/i.test(navigator.userAgent)) platform.value = "windows";
    for (const row of $$(".d2-choice")) {
      row.addEventListener("click", (event) => {
        if (row.dataset.unlocked) return;
        event.preventDefault();
        platform.value = row.dataset.os;
        form.scrollIntoView({ behavior: still ? "auto" : "smooth", block: "center" });
        $("input[name=email]", form).focus({ preventScroll: true });
      });
    }
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const data = new FormData(form);
      const email = String(data.get("email") ?? "").trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return say("Enter your email address.", "error");
      button.disabled = true;
      say("Sending...");
      try {
        const response = await fetch(`${API}/public/download-request`, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            email,
            name: String(data.get("name") ?? ""),
            platform: String(data.get("platform") ?? ""),
            website: String(data.get("website") ?? ""),
          }),
        });
        const reply = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(reply.message || "That didn't go through. Try again in a moment.");
        form.reset();
        say("Thanks, you're on the list. We'll email your download link as soon as you're in.", "ok");
      } catch (error) {
        say(error instanceof Error && error.message ? error.message : "That didn't go through. Try again in a moment.", "error");
      } finally {
        button.disabled = false;
      }
    });

    const invite = new URLSearchParams(location.search).get("invite");
    if (invite && /^[A-Za-z0-9_-]{16,64}$/.test(invite)) {
      fetch(`${API}/public/download-invite?token=${encodeURIComponent(invite)}`)
        .then((r) => (r.ok ? r.json() : null))
        .then((reply) => {
          if (!reply?.installers) return say("This link isn't active. Ask for access below and we'll send a new one.", "error");
          for (const row of $$(".d2-choice")) {
            const href = reply.installers[row.dataset.os];
            if (!href) continue;
            row.href = href;
            row.dataset.unlocked = "1";
            $("[data-go-label]", row).textContent = "Download";
          }
          form.hidden = true;
          $("[data-invite-lede]").textContent = "You're in. Pick your computer to download.";
          $("[data-invite-after]").hidden = false;
        })
        .catch(() => say("We couldn't check your link. Refresh the page to try again.", "error"));
    }
  }
}

/* ---------- The voice as letters, everywhere a voice is shown ---------- */

// In the app the voice is drawn as letters of many scripts in three rows, lit in blue as it is
// heard (GlyphWave in RestPill.swift). Every small voice mark on the site is that, not bars.
{
  const SETS = ["afkpdinsglqv", "वखजरहचठगझत", "شعليتطقضحأم", "国他你的她有"];
  const COLS = 8;
  const marks = $$(".wave").filter((w) => !w.closest(".mp-glyphs, .p-glyphs"));
  const grids = marks.map((w) => {
    let html = "";
    for (let row = 0; row < 3; row++)
      for (let c = 0; c < COLS; c++) {
        const set = [...SETS[Math.floor(c / 2) % SETS.length]];
        html += `<b>${set[(c * 3 + row * 4) % set.length]}</b>`;
      }
    w.innerHTML = html;
    w.classList.add("gw");
    return { w, cells: [...w.children], seen: false, level: 0.5 };
  });
  const look = new IntersectionObserver((entries) => {
    for (const e of entries) {
      const g = grids.find((x) => x.w === e.target);
      if (g) g.seen = e.isIntersecting;
    }
  });
  for (const g of grids) look.observe(g.w);
  const light = (g, now) => {
    g.level = still ? 0.7 : Math.max(0.15, Math.min(1, g.level + (Math.random() - 0.48) * 0.4));
    g.cells.forEach((cell, k) => {
      const row = Math.floor(k / COLS);
      const col = k % COLS;
      const loud = g.level * (0.55 + 0.45 * Math.sin(col * 1.1 + now / 150));
      const l = row === 1 ? loud / 0.3 : (loud - 0.45) / 0.3;
      cell.className = l > 0.8 ? "lit" : l > 0.3 ? "half" : "";
    });
  };
  if (still) grids.forEach((g) => light(g, 0));
  else {
    const tick = () => {
      const now = performance.now();
      for (const g of grids) if (g.seen && !document.hidden) light(g, now);
      setTimeout(tick, 90);
    };
    tick();
  }
}
