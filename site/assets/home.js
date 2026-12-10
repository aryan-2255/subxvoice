// The home page: words fly from the speaking figure's mouth and land as work done; further down,
// a receipt of an ordinary day prints. Each runs only while it is on screen.

const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const onScreen = (el) => {
  const state = { in: false };
  new IntersectionObserver(([e]) => (state.in = e.isIntersecting)).observe(el);
  return state;
};

/* ---------- Words into work ---------- */

const hero = document.querySelector(".a-hero");
const canvas = document.getElementById("stage");
const done = document.querySelector("[data-done]");
const JOBS = [
  ["tell riya friday works", "Reply to Riya, sent", "Mail · after your yes"],
  ["move standup to eleven", "Standup moved to 11:00", "Calendar · team told"],
  ["post the release note in team", "Release note posted", "Slack · #team"],
  ["lunch with aarnav at one", "“Lunch with Aarnav at one.”", "Typed in Notes"],
  ["anything from the bank this week", "Statement ready, due 18 Dec", "Mail · read out to you"],
  ["make this shorter", "Paragraph rewritten", "In place · under a second"],
];

function mouth() {
  // The same sums as stage.js.
  const w = canvas.clientWidth, h = canvas.clientHeight;
  const wide = w > 860;
  const s = wide ? Math.min(h * 0.78, w * 0.4) : Math.min(w * 0.8, h * 0.46);
  const x0 = wide ? w * 0.25 - 0.45 * s : w * 0.5 - 0.45 * s;
  const y0 = wide ? h * 0.56 - 0.5 * s : h * 0.06;
  return { x: x0 + 0.765 * s, y: y0 + 0.575 * s };
}

let lines = [];
function land([, what, where]) {
  const li = document.createElement("li");
  li.innerHTML = `<span class="what">${what}</span><span class="where">${where}</span>`;
  li.style.opacity = 0;
  li.style.transform = "translateX(-24px)";
  done.prepend(li);
  lines.unshift(li);
  requestAnimationFrame(() => requestAnimationFrame(() => {
    lines.forEach((l, i) => {
      l.style.transform = `translateY(${i * 58}px)`;
      l.style.opacity = i > 2 ? 0 : 1 - i * 0.35;
    });
    lines.slice(3).forEach((l) => setTimeout(() => l.remove(), 700));
    lines = lines.slice(0, 3);
  }));
}

async function fly(words, view) {
  const from = mouth();
  const box = done.getBoundingClientRect(), base = hero.getBoundingClientRect();
  const to = { x: box.left - base.left, y: box.top - base.top + 10 };
  for (const [n, word] of words.split(" ").entries()) {
    const el = document.createElement("span");
    el.className = "fly";
    el.textContent = word;
    hero.append(el);
    const lift = -50 - Math.random() * 90;
    el.animate([
      { transform: `translate(${from.x}px, ${from.y}px) scale(0.6)`, opacity: 0 },
      { transform: `translate(${from.x + 40}px, ${from.y - 8}px) scale(1)`, opacity: 1, offset: 0.12 },
      { transform: `translate(${(from.x + to.x) / 2}px, ${(from.y + to.y) / 2 + lift}px) scale(1.05)`, opacity: 1, offset: 0.6 },
      { transform: `translate(${to.x + n * 20}px, ${to.y}px) scale(0.75)`, opacity: 0 },
    ], { duration: 1500, easing: "cubic-bezier(.3,.6,.3,1)" }).onfinish = () => el.remove();
    await wait(180);
  }
  await wait(1100);
}

if (hero && done) {
  if (still) JOBS.slice(0, 3).reverse().forEach(land);
  else {
    const view = onScreen(hero);
    (async () => {
      await wait(1900);
      for (let i = 0; ; i = (i + 1) % JOBS.length) {
        while (!view.in || document.hidden) await wait(400);
        await fly(JOBS[i][0], view);
        land(JOBS[i]);
        await wait(1500);
      }
    })();
  }
}

/* ---------- An ordinary Tuesday ---------- */

const card = document.querySelector("[data-bcard]");
// Moments of one Tuesday: what was said, and what Buddy did with it, step by step.
const DAY = [
  ["09:02", "Tell Riya Friday at four works, and put it in my calendar", [["gmail", "Reply sent to Riya"], ["googlecalendar", "Friday 4:00 added"]]],
  ["09:40", "Move standup to eleven and tell the team", [["googlecalendar", "Standup moved to 11:00"], ["slack", "Team told in #standup"]]],
  ["11:30", "Post the release note in the team channel", [["notion", "Release note found"], ["slack", "Posted in #team"]]],
  ["16:20", "Anything from the bank this week?", [["gmail", "2 mails from the bank"], ["gmail", "Read out: card statement ready"]]],
];
if (card) {
  const view = onScreen(card);
  const said = card.querySelector("[data-bsaid]");
  const steps = card.querySelector("[data-bsteps]");
  const time = card.querySelector("[data-btime]");
  const step = ([icon, text]) => {
    const li = document.createElement("li");
    li.innerHTML = `<img src="/assets/img/apps/${icon}.svg" alt="" width="20" height="20" /><span>${text}</span><b aria-hidden="true">✓</b>`;
    steps.append(li);
    requestAnimationFrame(() => li.classList.add("on"));
  };
  const show = ([at, words, done]) => {
    time.textContent = at;
    said.textContent = `“${words}”`;
    steps.replaceChildren();
    done.forEach(step);
  };
  if (still) show(DAY[0]);
  else (async () => {
    for (let i = 0; ; i = (i + 1) % DAY.length) {
      while (!view.in || document.hidden) await wait(400);
      const [at, words, done] = DAY[i];
      time.textContent = at;
      steps.replaceChildren();
      card.classList.add("listening");
      said.textContent = "“";
      for (const w of words.split(" ")) { said.textContent += (said.textContent.length > 1 ? " " : "") + w; await wait(110); }
      said.textContent += "”";
      card.classList.remove("listening");
      await wait(500);
      for (const d of done) { step(d); await wait(650); }
      await wait(2600);
    }
  })();
}

/* ---------- The dial ---------- */

const dial = document.querySelector("[data-dial]");
if (dial) {
  const marks = [...dial.querySelectorAll(".d-mark")];
  const facts = [...dial.querySelectorAll(".d-center p")];
  const hand = dial.querySelector("[data-hand]");
  let at = 0, turns = 0, paused = false;
  const show = (i) => {
    if (i < at) turns++;
    at = i;
    hand.style.setProperty("--turn", `${turns * 360 + (i / marks.length) * 360}deg`);
    marks.forEach((m, k) => m.classList.toggle("on", k === i));
    facts.forEach((f, k) => f.classList.toggle("on", k === i));
  };
  marks.forEach((m, i) => m.addEventListener("click", () => { paused = true; show(i); setTimeout(() => (paused = false), 8000); }));
  show(0);
  if (!still) {
    const view = onScreen(dial);
    (async () => { for (;;) { await wait(3200); if (view.in && !paused && !document.hidden) show((at + 1) % marks.length); } })();
  }
}

/* ---------- The closing pill ---------- */

const pill = document.querySelector("[data-pill]");
if (pill && !still) {
  const said = pill.querySelector("[data-said]");
  const LINES = ["Book a table for two at 8", "Reply to Riya: Friday works", "What's on my calendar tomorrow?", "Make this sound friendlier", "Move standup to eleven", "Post the notes in #team"];
  const view = onScreen(pill);
  (async () => {
    for (let i = 1; ; i = (i + 1) % LINES.length) {
      await wait(1800);
      if (!view.in || document.hidden) continue;
      pill.classList.add("ok");
      await wait(1300);
      said.classList.add("out");
      pill.classList.remove("ok");
      await wait(350);
      said.textContent = LINES[i];
      said.classList.remove("out");
    }
  })();
}


/* ---------- The clicks: cut, back, cut again ---------- */

const clicks = document.querySelector("[data-clicks]");
if (clicks) {
  if (still) clicks.classList.add("cut");
  else {
    const view = onScreen(clicks);
    (async () => {
      for (;;) {
        await wait(1200);
        if (!view.in || document.hidden) continue;
        clicks.classList.add("cut");
        await wait(4200);
        clicks.classList.remove("cut");
        await wait(1400);
      }
    })();
  }
}

/* ---------- The pill: listening, writing, done, in one app after another ---------- */

const stageEl = document.querySelector("[data-pillstage]");
if (stageEl) {
  const pillEl = stageEl.querySelector(".p-pill");
  const cells = [...stageEl.querySelectorAll("[data-glyphs] i")];
  const live = stageEl.querySelector("[data-live]");
  const sweep = [...stageEl.querySelectorAll("[data-sweep] i")];
  const ok = stageEl.querySelector("[data-ok]");
  const dest = stageEl.querySelector("[data-dest]");
  const icon = stageEl.querySelector("[data-icon]");
  const appname = stageEl.querySelector("[data-appname]");
  const kind = stageEl.querySelector("[data-kind]");
  const text = stageEl.querySelector("[data-text]");
  const SCENES = [
    ["gmail", "Gmail", "typed", "hi riya friday at four works for me", "Hi Riya, Friday at four works for me."],
    ["jira", "Jira", "done by Buddy", "create a ticket for the login bug", "Ticket created: Login bug, assigned to you."],
    ["whatsapp", "WhatsApp", "typed", "llego en diez minutos", "Llego en diez minutos."],
    ["googlecalendar", "Google Calendar", "done by Buddy", "move standup to eleven", "Standup moved to 11:00. The team knows."],
    ["slack", "Slack", "typed", "um ship it tonight team", "Ship it tonight, team."],
    ["notion", "Notion", "done by Buddy", "add today's notes to the roadmap page", "Added to Roadmap: today's notes."],
    ["linkedin", "LinkedIn", "typed", "thanks for the intro happy to chat next week", "Thanks for the intro, happy to chat next week."],
  ];
  const view = onScreen(stageEl);
  let level = 0, talking = false;
  // The voice: a speech-like level, letters lit by column, the middle row first (as in the pill).
  const tick = () => {
    if (talking && view.in) {
      level = Math.max(0, Math.min(1, level + (Math.random() - 0.45) * 0.35));
      cells.forEach((c, k) => {
        const row = Math.floor(k / 14), col = k % 14;
        const loud = level * (0.6 + 0.4 * Math.sin(col * 0.9 + performance.now() / 160));
        const light = row === 1 ? loud / 0.35 : (loud - 0.45) / 0.35;
        c.className = light > 0.8 ? "lit" : light > 0.25 ? "half" : "";
      });
    }
    setTimeout(tick, 70);
  };
  tick();
  if (still) { dest.classList.add("on"); text.textContent = SCENES[0][4]; }
  else (async () => {
    for (let n = 0; ; n = (n + 1) % SCENES.length) {
      while (!view.in || document.hidden) await wait(400);
      const [app, name, how, said, written] = SCENES[n];
      pillEl.className = "p-pill";
      live.textContent = "";
      talking = true;
      for (const w of said.split(" ")) { live.textContent += (live.textContent ? " " : "") + w; await wait(230); }
      await wait(350);
      talking = false;
      cells.forEach((c) => (c.className = ""));
      pillEl.classList.add("writing");
      for (let r = 0; r < 2; r++) for (const g of sweep) { g.classList.add("on"); await wait(110); g.classList.remove("on"); }
      dest.classList.remove("on");
      await wait(250);
      icon.src = `/assets/img/apps/${app}.svg`;
      appname.textContent = name;
      kind.textContent = how;
      text.textContent = "";
      pillEl.className = "p-pill done";
      ok.innerHTML = `<img src="/assets/img/apps/${app}.svg" alt="" />${how === "typed" ? "Typed" : "Done"} in ${name}`;
      dest.classList.add("on");
      for (const ch of written) { text.textContent += ch; await wait(22); }
      await wait(2400);
    }
  })();
}

/* ---------- One voice, two things: each proof plays when it is seen ---------- */

for (const demo of document.querySelectorAll("[data-writes], [data-does]")) {
  if (still) { demo.classList.add("on"); continue; }
  const view = onScreen(demo);
  (async () => {
    for (;;) {
      await wait(900);
      if (!view.in || document.hidden) continue;
      demo.classList.add("on");
      await wait(4800);
      demo.classList.remove("on");
      await wait(900);
    }
  })();
}

/* ---------- Say it once: words fly from the pill and land as work done ---------- */

const landBand = document.querySelector("[data-land]");
if (landBand) {
  const source = landBand.querySelector("[data-wsource]");
  const said = landBand.querySelector("[data-wsaid]");
  const stack = landBand.querySelector("[data-wstack]");
  const JOBS = [
    ["tell riya friday works", "gmail", "Reply to Riya", "Mail · sent after your yes"],
    ["move standup to eleven", "googlecalendar", "Standup moved to 11:00", "Calendar · team notified"],
    ["post the release note in team", "slack", "Release note posted", "Slack · #team"],
    ["lunch with aarnav at one", "notion", "\u201CLunch with Aarnav at one.\u201D", "Notion · typed where you were"],
    ["create a ticket for the login bug", "jira", "Ticket created: Login bug", "Jira · assigned to you"],
  ];
  let cards = [];
  const restack = () => {
    cards.forEach((c, i) => {
      c.style.transform = `translateY(${i * 92}px) scale(${1 - i * 0.04})`;
      c.style.opacity = i > 2 ? 0 : 1 - i * 0.28;
    });
    cards.slice(3).forEach((c) => setTimeout(() => c.remove(), 700));
    cards = cards.slice(0, 3);
  };
  const put = ([, app, title, sub]) => {
    const c = document.createElement("div");
    c.className = "w-job";
    c.innerHTML = `<span class="icon"><img src="/assets/img/apps/${app}.svg" alt="" /></span><span><b>${title}</b><small>${sub}</small></span><span class="tick">\u2713</span>`;
    c.style.transform = "translateY(-30px) scale(0.96)";
    c.style.opacity = 0;
    stack.prepend(c);
    cards.unshift(c);
    requestAnimationFrame(() => requestAnimationFrame(restack));
  };
  if (still) JOBS.slice(0, 3).reverse().forEach(put);
  else {
    const view = onScreen(landBand);
    (async () => {
      for (let i = 0; ; i = (i + 1) % JOBS.length) {
        while (!view.in || document.hidden) await wait(400);
        said.textContent = JOBS[i][0];
        await wait(700);
        const base = landBand.getBoundingClientRect();
        const from = source.getBoundingClientRect();
        const to = stack.getBoundingClientRect();
        const fx = from.right - base.left - 30, fy = from.top - base.top + 18;
        const tx = to.left - base.left + 70, ty = to.top - base.top + 24;
        for (const [n, word] of JOBS[i][0].split(" ").entries()) {
          const el = document.createElement("span");
          el.className = "w-fly";
          el.textContent = word;
          landBand.append(el);
          el.animate([
            { transform: `translate(${fx}px, ${fy}px) scale(0.6)`, opacity: 0 },
            { transform: `translate(${fx + 30}px, ${fy - 10}px) scale(1)`, opacity: 1, offset: 0.15 },
            { transform: `translate(${(fx + tx) / 2}px, ${(fy + ty) / 2 - 60 - Math.random() * 60}px) scale(1.05)`, opacity: 1, offset: 0.6 },
            { transform: `translate(${tx + n * 18}px, ${ty}px) scale(0.75)`, opacity: 0 },
          ], { duration: 1400, easing: "cubic-bezier(.3,.6,.3,1)" }).onfinish = () => el.remove();
          await wait(170);
        }
        await wait(1100);
        put(JOBS[i]);
        await wait(1800);
      }
    })();
  }
}
