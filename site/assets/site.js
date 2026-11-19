import { startStage } from "./stage.js";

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
  return `<svg viewBox="0 0 100 100" aria-hidden="true"><path class="motion-wave" d="${d.trim()}" fill="none" stroke="#6b7cff" stroke-width="${MOTION.stroke}" stroke-linecap="round" stroke-linejoin="round"/><line class="motion-cursor" x1="${x1}" y1="${ly}" x2="${x2}" y2="${ly}" stroke="currentColor" stroke-width="${MOTION.stroke}" stroke-linecap="round"/></svg>`;
}
for (const el of $$("[data-motion]")) el.innerHTML = motionSvg();

/* ---------- The stage and the bar ---------- */

const stage = $("#stage");
if (stage) startStage(stage);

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
  const words = ["It writes.", "It fixes.", "It formats.", "It learns.", "It writes."];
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
