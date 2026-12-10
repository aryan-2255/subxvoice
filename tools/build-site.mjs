// Builds every page of subxvoice.app into site/: one header, one footer and one <head> for all of
// them, so the navigation, canonical links, share cards and structured data can never drift apart.
// The words of each page live here; the privacy policy and terms keep their text in
// tools/content/*.html. Also writes sitemap.xml, robots.txt and llms.txt from the same page list.
// Run: node tools/build-site.mjs
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
/** This build's stamp, on every style and script link, so browsers fetch the new ones. */
const BUILD = Date.now().toString(36);
const SITE = "https://subxvoice.app";
const MAC_DMG = "https://github.com/aryan-2255/subxvoice-releases/releases/latest/download/SUBXVoice-mac.dmg";
const WIN_EXE =
  "https://github.com/voldemort9999/subxvoice-releases/releases/latest/download/SUBXVoice-windows-setup.exe";
const UPDATED = "2026-11-19";

// ---- Pieces every page shares ----------------------------------------------------------------

const APPLE = `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M16.37 12.73c-.02-2.2 1.8-3.26 1.88-3.31-1.03-1.5-2.62-1.7-3.18-1.73-1.35-.14-2.64.8-3.33.8-.69 0-1.74-.78-2.87-.76-1.47.02-2.83.86-3.59 2.18-1.53 2.66-.39 6.59 1.1 8.75.73 1.05 1.6 2.24 2.73 2.2 1.1-.05 1.51-.71 2.84-.71 1.32 0 1.7.71 2.86.69 1.18-.02 1.93-1.07 2.65-2.13.84-1.22 1.18-2.41 1.2-2.47-.03-.01-2.3-.88-2.33-3.5zM14.2 6.27c.6-.73 1.01-1.75.9-2.77-.87.04-1.92.58-2.54 1.31-.56.64-1.05 1.68-.92 2.67.97.08 1.96-.49 2.56-1.21z"/></svg>`;
const WINDOWS = `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M3 5.1 10.4 4v7.1H3V5.1zm8.3-1.2L21 2.5v8.6h-9.7V3.9zM3 12.9h7.4V20L3 18.9v-6zm8.3 0H21v8.6l-9.7-1.4v-7.2z"/></svg>`;

// The files themselves are linked only on /download/, next to the install steps (the user's call,
// 2026-11-21: a button on the home page started a 230 MB download straight away). Every other page's
// buttons open that page at the right section.
const macButton = (style = "cream", href = "/download/#mac") =>
  `<a class="btn ${style}" data-os="mac" href="${href}">${APPLE}Download for Mac</a>`;
const winButton = (style = "ghost", href = "/download/#windows") =>
  `<a class="btn ${style}" data-os="windows" href="${href}">${WINDOWS}Download for Windows</a>`;
/** Both buttons; the site script puts the visitor's own computer first. */
const downloads = () => `<div class="ctas" data-downloads>${macButton()}${winButton()}</div>`;

// Hand-drawn marks (one stroke each), drawn in when the page opens; static with reduced motion.

const NAV = [
  ["/#how", "How it works"],
  ["/#buddy", "Buddy"],
  ["/languages/", "Languages"],
  ["/pricing/", "Pricing"],
  ["/#faq", "FAQ"],
];

function header() {
  return `<header class="bar">
      <div class="wrap">
        <a class="brand" href="/" aria-label="SUBXVoice home">
          <img src="/assets/img/subx-icon.svg" alt="" width="28" height="28" />
          <span>SUB<b>XVoice</b></span>
        </a>
        <nav aria-label="Main">
          ${NAV.map(([href, label]) => `<a href="${href}">${label}</a>`).join("\n          ")}
          <a class="btn cream small" href="/download/">Download</a>
        </nav>
      </div>
    </header>`;
}

function footer() {
  const col = (title, links) =>
    `<div><p class="foot-title">${title}</p><ul>${links
      .map(([href, label]) => `<li><a href="${href}">${label}</a></li>`)
      .join("")}</ul></div>`;
  return `<footer>
      <div class="wrap foot">
        <div class="foot-brand">
          <a class="brand" href="/" aria-label="SUBXVoice home">
            <img src="/assets/img/subx-icon.svg" alt="" width="26" height="26" />
            <span>SUB<b>XVoice</b></span>
          </a>
          <p>Voice typing and an assistant for your day. You speak, it gets done.</p>
        </div>
        ${col("Product", [
          ["/mac/", "SUBXVoice for Mac"],
          ["/windows/", "SUBXVoice for Windows"],
          ["/hinglish/", "Hinglish voice typing"],
          ["/languages/", "All 60 languages"],
          ["/pricing/", "Pricing"],
          ["/download/", "Download"],
        ])}
        ${col("Company", [
          ["/feedback/", "Share feedback"],
          ["/privacy/", "Privacy policy"],
          ["/terms/", "Terms of service"],
          ["mailto:support@subxvoice.app", "support@subxvoice.app"],
        ])}
      </div>
      <div class="wrap foot-base"><span>© <span data-year>2026</span> SUBXVoice</span><span class="foot-credit"><a href="https://db-ip.com" rel="noopener">IP Geolocation by DB-IP</a></span></div>
    </footer>`;
}

const ORGANIZATION = {
  "@type": "Organization",
  "@id": `${SITE}/#organization`,
  name: "SUBXVoice",
  url: `${SITE}/`,
  logo: `${SITE}/assets/img/favicon-192.png?v=2`,
  email: "support@subxvoice.app",
};

const APP = {
  "@type": "SoftwareApplication",
  "@id": `${SITE}/#app`,
  name: "SUBXVoice",
  description:
    "Voice typing for Mac and Windows. Hold a key, speak in any of 60 languages, and clean, ready-to-send text appears at your cursor in any app.",
  applicationCategory: "BusinessApplication",
  applicationSubCategory: "Dictation and voice typing",
  operatingSystem: "macOS 14 or later, Windows 10, Windows 11",
  url: `${SITE}/`,
  downloadUrl: [MAC_DMG, WIN_EXE],
  offers: { "@type": "Offer", price: "0", priceCurrency: "USD", description: "Free to start" },
  publisher: { "@id": `${SITE}/#organization` },
  featureList: [
    "Voice typing in any app with a text field",
    "60 languages, and more than one in the same sentence",
    "Hinglish: Hindi and English written in English letters",
    "Removes fillers, repeats and false starts",
    "Learns names and words from your corrections",
    "A writing style for each kind of app",
    "Recordings and history stay on your computer",
  ],
};

const crumbs = (trail) => ({
  "@type": "BreadcrumbList",
  itemListElement: [["/", "Home"], ...trail].map(([path, name], i) => ({
    "@type": "ListItem",
    position: i + 1,
    name,
    item: `${SITE}${path}`,
  })),
});

const faqSchema = (items) => ({
  "@type": "FAQPage",
  mainEntity: items.map(([q, a]) => ({
    "@type": "Question",
    name: q,
    acceptedAnswer: { "@type": "Answer", text: a.replace(/<[^>]+>/g, "") },
  })),
});

/** Questions and answers as the page shows them: <details>, readable without the script. */
const faqList = (items) =>
  `<div class="faq">${items
    .map(([q, a]) => `<details class="reveal"><summary>${q}</summary><p>${a}</p></details>`)
    .join("\n")}</div>`;

function page({ path, title, description, body, schema = [], dark = false, head = "" }) {
  const url = `${SITE}${path}`;
  const graph = { "@context": "https://schema.org", "@graph": [ORGANIZATION, ...schema] };
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${title}</title>
    <meta name="description" content="${description}" />
    <link rel="canonical" href="${url}" />
    <meta name="theme-color" content="#161412" />
    <!-- Before anything draws: lets the pricing page hold its amounts until the visitor's currency is known. -->
    <script>document.documentElement.classList.add("js")</script>
    <!-- Square, filled edge to edge: search results and phones cut icons into circles or rounded
         squares, and the rounded, transparent-edged app icon showed there as a box in a white ring. -->
    <!-- ?v=2: the logo turned blue on 2026-11-26; search engines and link previews cache icons by URL. -->
    <link rel="icon" href="/favicon.ico?v=2" sizes="48x48" />
    <link rel="icon" href="/assets/img/favicon.svg?v=2" type="image/svg+xml" />
    <link rel="icon" href="/assets/img/favicon-192.png?v=2" type="image/png" sizes="192x192" />
    <link rel="apple-touch-icon" href="/assets/img/favicon-180.png?v=2" />
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="SUBXVoice" />
    <meta property="og:title" content="${title}" />
    <meta property="og:description" content="${description}" />
    <meta property="og:url" content="${url}" />
    <meta property="og:image" content="${SITE}/assets/img/share.png?v=2" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:image:alt" content="SUBXVoice: just talk, it writes. Voice typing for Mac and Windows." />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${title}" />
    <meta name="twitter:description" content="${description}" />
    <meta name="twitter:image" content="${SITE}/assets/img/share.png?v=2" />
    <link rel="preload" href="/assets/fonts/funnel-display.woff2" as="font" type="font/woff2" crossorigin />
    <link rel="preload" href="/assets/fonts/geist.woff2" as="font" type="font/woff2" crossorigin />
    <link rel="stylesheet" href="/assets/site.css?v=${BUILD}" />
    <script type="module" src="/assets/site.js?v=${BUILD}"></script>
    ${head}
    <script type="application/ld+json">${JSON.stringify(graph)}</script>
  </head>
  <body${dark ? ' class="legal"' : ""}>
    <a class="skip" href="#main">Skip to content</a>
    ${header()}
    <main id="main">
${body}
    </main>
    ${footer()}
  </body>
</html>
`;
}

/** The dark band at the top of every page but the home page: quiet, its name in small type above. */
/** The pill as it is in the app, saying one line after another: the same on every page. */
const SCRIPTS = ["abcdefghijklmnopqrstuvwxyz", "कखगघचछजझटठडढतथदधनपफबभमयरलवशसह", "ابتثجحخدذرزسشصضطظعغفقكلمنهوي", "你我他她们的是在有不了人这中大为上个国说话"];
const miniPill = (phrases) => {
  let grid = "";
  for (let row = 0; row < 3; row++)
    for (let c = 0; c < 14; c++) {
      const set = [...SCRIPTS[Math.floor(c / 4) % 4]];
      grid += `<i>${set[(c * 5 + row * 3) % set.length]}</i>`;
    }
  const data = JSON.stringify(phrases).replaceAll("'", "&#39;");
  return `<div class="mini-pill" data-minipill='${data}' aria-hidden="true"><div class="mp-glyphs">${grid}</div><span class="mp-live"></span><span class="mp-sweep"><i>अ</i><i>A</i><i>文</i><i>ع</i><i>ক</i></span><span class="mp-ok">Done</span></div>`;
};

const pageHero = ({ eyebrow, h1, lede, ctas = "", phrases }) => `      <section class="page-hero">
        ${phrases ? miniPill(phrases) : ""}
        <div class="wrap">
          <p class="page-note">${eyebrow.charAt(0).toUpperCase()}${eyebrow.slice(1)}</p>
          <h1>${h1}</h1>
          <p class="lede">${lede}</p>
          ${ctas}
        </div>
      </section>`;

// ---- Home ------------------------------------------------------------------------------------

const HOME_FAQ = [
  [
    "What is SUBXVoice?",
    "Voice typing and an assistant in one app. Hold one key and speak: your words appear as clean, ready-to-send text wherever your cursor is, in any app. Hold the other key and Buddy gets things done for you: mail, calendar, the apps you connect and what's on your screen.",
  ],
  [
    "What can Buddy do?",
    "Read and sum up your mail, write and send replies, book and move meetings, work in Slack, Jira, Notion, Linear and the other apps you connect, rewrite text you select, and explain what's on your screen while drawing on it. You can ask for a few steps in one sentence.",
  ],
  [
    "Does Buddy send anything without asking?",
    "No. Anything that reaches other people, like a mail, a message or an invite, is shown to you first, open to change, and goes only when you say yes.",
  ],
  [
    "Which keys does it use?",
    "Two, and you choose both in Settings. Hold the first to write: speak, let go, and it's typed at your cursor; double-tap it to keep talking hands-free. Hold the second to ask Buddy for what you want done.",
  ],
  [
    "Which apps can Buddy work in?",
    "Your mail and calendar, and the apps you connect on the Connectors page: Slack, Jira, Notion, Linear, GitHub and many more. It can also read and explain what's on your screen, find and convert your files, and open pages in your browser.",
  ],
  [
    "Can Buddy do things on a schedule?",
    "Yes. Ask for a routine, like \"every morning at 9, tell me my meetings\", and Buddy runs it on its own and sends you the result. Bigger jobs can run in the background while you keep working.",
  ],
  [
    "Which apps does it work in?",
    "Any app with a text field: email, chat, documents, notes, spreadsheets, the browser and code editors. If you can type there, you can talk there.",
  ],
  [
    "Which languages does it understand?",
    'Sixty, including English, Hindi, Spanish, Arabic, Chinese, French, Bengali, Tamil and Japanese, and you can switch between them in the middle of a sentence. Nothing is translated unless you ask it to write everything in one language. <a href="/languages/">See all 60 languages</a>.',
  ],
  [
    "Can I speak Hindi and English together?",
    'Yes. Turn on Hinglish and a sentence that mixes Hindi and English is written in English letters, the way people text, with English words kept as they are. <a href="/hinglish/">How Hinglish works</a>.',
  ],
  [
    "How is it different from the dictation built into my computer?",
    "Built-in dictation writes down every word as you said it, ums and restarts included. SUBXVoice writes what you meant: it drops fillers and false starts, keeps your last change of mind, adds punctuation and lists, and learns the names you use.",
  ],
  [
    "Does it work when it is noisy around me?",
    "Yes. Where your computer has the voice processing calls use, SUBXVoice runs your microphone through it, so background noise and people talking nearby are left out. A headset or earbud microphone helps most of all.",
  ],
  [
    "Are my recordings stored?",
    'Your recordings and your history stay on your computer. Your voice goes to our server only to be written down, and what you said is not kept there or written to our logs. <a href="/privacy/">Privacy policy</a>.',
  ],
  [
    "Is it free?",
    'Yes, to start. Every new account gets 14 days of Plus with unlimited words, then the Free plan keeps giving you free words every week. <a href="/pricing/">See the plans</a>.',
  ],
  [
    "What do I need to run it?",
    'A computer with a microphone (the built-in one works) and an internet connection. <a href="/download/">The download page</a> lists the versions it runs on.',
  ],
  [
    "Why does my computer warn me the first time I open it?",
    'This early version is not yet signed, so your computer asks you to confirm it once. It takes a couple of clicks: <a href="/download/">step-by-step install guide</a>.',
  ],
];

const home = page({
  path: "/",
  title: "SUBXVoice: Voice Typing and an Assistant That Gets Work Done",
  description:
    "Hold a key and speak: clean text in any app, in 60 languages. Hold the other and Buddy handles your mail, calendar, Slack, Jira, Notion and 900+ more apps. Free to start.",
  schema: [
    { "@type": "WebSite", "@id": `${SITE}/#website`, name: "SUBXVoice", url: `${SITE}/`, publisher: { "@id": `${SITE}/#organization` } },
    APP,
    faqSchema(HOME_FAQ),
  ],
  head: `<link rel="stylesheet" href="/assets/home.css?v=${BUILD}" />\n    <script type="module" src="/assets/home.js?v=${BUILD}"></script>`,
  body: `      <!-- The stage: the same character field as the app's launch and sign-in screens. A person
           speaks on the left; the rings of their voice travel to the words on the right. -->
      <section class="hero" aria-labelledby="hero-title">
        <canvas id="stage" aria-hidden="true"></canvas>
        <div class="wrap">
          <div class="hero-copy">
            <h1 id="hero-title">
              Just talk.<br />
              <span class="typed">It writes.</span><span class="caret" aria-hidden="true"></span>
            </h1>
            <p class="lede">
              Hold one key and speak, in any of 60 languages: clean, ready-to-send text lands right where
              your cursor is. Hold the other and Buddy gets it done, in your mail, your calendar and 900+ apps.
            </p>
            <div class="cta-row"><a class="btn cream" href="/download/">Download free</a></div>
            <p class="fineprint">Free to start. <a href="/download/">Install guide</a></p>
          </div>
        </div>
        <span class="scrollcue" aria-hidden="true"></span>
      </section>

      <!-- Two ways to use your voice, set as type: no boxes. -->
      <section class="a-two" id="how" aria-labelledby="two-title">
        <div class="wrap">
          <h2 id="two-title" class="reveal">One voice.<br />Two things it can do.</h2>
          <div class="a-cols">
            <div class="a-col">
              <p class="a-label reveal"><i class="a-key">key one</i> Hold it and speak</p>
              <h3 class="reveal">It writes.</h3>
              <div class="v-demo" data-writes aria-hidden="true">
                <p class="v-said"><span class="f">um so</span> let's meet at, <span class="f">uh,</span> <span class="f">four, no,</span> five</p>
                <p class="v-out">Let's meet at five.</p>
              </div>
              <ul class="a-list">
              <li class="reveal"><b>Any app</b><span>Mail, chat, docs, code, the browser. If there's a cursor, it works.</span></li>
              <li class="reveal"><b>60 languages</b><span>Switch in the middle of a sentence; nothing is translated.</span></li>
              <li class="reveal"><b>What you meant</b><span>Ums, repeats and false starts gone; punctuation and lists in.</span></li>
              <li class="reveal"><b>Your words</b><span>Names and terms learned from your fixes, spelled your way.</span></li>
              <li class="reveal"><b>Your tone</b><span>One style for work, one for mail, one for friends.</span></li>
              <li class="reveal"><b>Say "send"</b><span>It types the message and presses Enter.</span></li>
              </ul>
            </div>
            <div class="a-col" id="buddy">
              <p class="a-label reveal"><i class="a-key blue">key two</i> Hold it and ask Buddy</p>
              <h3 class="reveal blue">It does.</h3>
              <div class="v-demo do" data-does aria-hidden="true">
                <p class="v-said">move standup to eleven and tell the team</p>
                <ul class="v-steps"><li><img src="/assets/img/apps/googlecalendar.svg" alt="" width="18" height="18" />Standup moved to 11:00</li><li><img src="/assets/img/apps/slack.svg" alt="" width="18" height="18" />Team told in #standup</li></ul>
              </div>
              <ul class="a-list">
              <li class="reveal"><b>Your inbox</b><span>Reads it, sums it up, writes back the way you write.</span></li>
              <li class="reveal"><b>Your calendar</b><span>Finds a free hour, books it, moves it, tells the others.</span></li>
              <li class="reveal"><b>Your apps</b><span>Slack, Jira, Notion, Linear and more, connected once.</span></li>
              <li class="reveal"><b>Your screen</b><span>Explains what you're looking at and draws on it as it talks.</span></li>
              <li class="reveal"><b>Text you select</b><span>Rewritten in place, in under a second.</span></li>
              <li class="reveal"><b>A few steps at once</b><span>Find the mail, reply, add the date. One sentence.</span></li>
              </ul>
              <p class="a-small reveal">Anything that reaches other people waits for your yes, open to change.</p>
            </div>
          </div>
        </div>
      </section>

      <!-- A day, spoken: the receipt prints what got done and the steps you never took. -->
      <!-- Wherever you work: the pill as it is in the app. The voice lights letters of many scripts,
           the words come, the five letters sweep while it writes, and it lands in one app after another. -->
      <section class="p-band" aria-labelledby="apps-title">
        <div class="wrap">
          <h2 id="apps-title" class="reveal">Wherever you work.</h2>
          <p class="sub reveal">Your words go into every app with a cursor. Buddy works in more than 900 apps you connect. The pill shows it happening, as it does on your screen.</p>
          <div class="p-stage" data-pillstage aria-hidden="true">
            <div class="p-pill">
              <div class="p-glyphs" data-glyphs><i>a</i><i>f</i><i>k</i><i>p</i><i>भ</i><i>व</i><i>ख</i><i>ज</i><i>ش</i><i>ع</i><i>ل</i><i>ي</i><i>国</i><i>他</i><i>d</i><i>i</i><i>n</i><i>s</i><i>र</i><i>ह</i><i>च</i><i>ठ</i><i>ط</i><i>ق</i><i>ه</i><i>ت</i><i>你</i><i>的</i><i>g</i><i>l</i><i>q</i><i>v</i><i>श</i><i>ग</i><i>झ</i><i>त</i><i>غ</i><i>م</i><i>ا</i><i>ح</i><i>她</i><i>有</i></div>
              <div class="p-live" data-live></div>
              <div class="p-sweep" data-sweep><i>अ</i><i>A</i><i>文</i><i>ع</i><i>ক</i></div>
              <div class="p-ok" data-ok></div>
            </div>
            <div class="p-dest" data-dest>
              <p class="p-app"><img data-icon src="/assets/img/apps/gmail.svg" alt="" width="30" height="30" /><span data-appname>Gmail</span><small data-kind>typed</small></p>
              <p class="p-text" data-text></p>
            </div>
          </div>
        </div>
        <div class="p-strip" aria-hidden="true"><div><img src="/assets/img/apps/gmail.svg" alt="" loading="lazy" width="34" height="34" /><img src="/assets/img/apps/googlecalendar.svg" alt="" loading="lazy" width="34" height="34" /><img src="/assets/img/apps/slack.svg" alt="" loading="lazy" width="34" height="34" /><img src="/assets/img/apps/notion.svg" alt="" loading="lazy" width="34" height="34" /><img src="/assets/img/apps/jira.svg" alt="" loading="lazy" width="34" height="34" /><img src="/assets/img/apps/linear.svg" alt="" loading="lazy" width="34" height="34" /><img src="/assets/img/apps/github.svg" alt="" loading="lazy" width="34" height="34" /><img src="/assets/img/apps/outlook.svg" alt="" loading="lazy" width="34" height="34" /><img src="/assets/img/apps/googledrive.svg" alt="" loading="lazy" width="34" height="34" /><img src="/assets/img/apps/googledocs.svg" alt="" loading="lazy" width="34" height="34" /><img src="/assets/img/apps/googlesheets.svg" alt="" loading="lazy" width="34" height="34" /><img src="/assets/img/apps/microsoft_teams.svg" alt="" loading="lazy" width="34" height="34" /><img src="/assets/img/apps/trello.svg" alt="" loading="lazy" width="34" height="34" /><img src="/assets/img/apps/asana.svg" alt="" loading="lazy" width="34" height="34" /><img src="/assets/img/apps/clickup.svg" alt="" loading="lazy" width="34" height="34" /><img src="/assets/img/apps/monday.svg" alt="" loading="lazy" width="34" height="34" /><img src="/assets/img/apps/hubspot.svg" alt="" loading="lazy" width="34" height="34" /><img src="/assets/img/apps/salesforce.svg" alt="" loading="lazy" width="34" height="34" /><img src="/assets/img/apps/zendesk.svg" alt="" loading="lazy" width="34" height="34" /><img src="/assets/img/apps/intercom.svg" alt="" loading="lazy" width="34" height="34" /><img src="/assets/img/apps/airtable.svg" alt="" loading="lazy" width="34" height="34" /><img src="/assets/img/apps/dropbox.svg" alt="" loading="lazy" width="34" height="34" /><img src="/assets/img/apps/box.svg" alt="" loading="lazy" width="34" height="34" /><img src="/assets/img/apps/figma.svg" alt="" loading="lazy" width="34" height="34" /><img src="/assets/img/apps/miro.svg" alt="" loading="lazy" width="34" height="34" /><img src="/assets/img/apps/canva.svg" alt="" loading="lazy" width="34" height="34" /><img src="/assets/img/apps/calendly.svg" alt="" loading="lazy" width="34" height="34" /><img src="/assets/img/apps/todoist.svg" alt="" loading="lazy" width="34" height="34" /><img src="/assets/img/apps/shopify.svg" alt="" loading="lazy" width="34" height="34" /><img src="/assets/img/apps/stripe.svg" alt="" loading="lazy" width="34" height="34" /><img src="/assets/img/apps/zoom.svg" alt="" loading="lazy" width="34" height="34" /><img src="/assets/img/apps/discord.svg" alt="" loading="lazy" width="34" height="34" /><img src="/assets/img/apps/whatsapp.svg" alt="" loading="lazy" width="34" height="34" /><img src="/assets/img/apps/linkedin.svg" alt="" loading="lazy" width="34" height="34" /><img src="/assets/img/apps/twitter.svg" alt="" loading="lazy" width="34" height="34" /><img src="/assets/img/apps/youtube.svg" alt="" loading="lazy" width="34" height="34" /><img src="/assets/img/apps/bitbucket.svg" alt="" loading="lazy" width="34" height="34" /><img src="/assets/img/apps/gitlab.svg" alt="" loading="lazy" width="34" height="34" /><img src="/assets/img/apps/sentry.svg" alt="" loading="lazy" width="34" height="34" /><img src="/assets/img/apps/pagerduty.svg" alt="" loading="lazy" width="34" height="34" /><img src="/assets/img/apps/xero.svg" alt="" loading="lazy" width="34" height="34" /><img src="/assets/img/apps/mailchimp.svg" alt="" loading="lazy" width="34" height="34" /><img src="/assets/img/apps/docusign.svg" alt="" loading="lazy" width="34" height="34" /><img src="/assets/img/apps/one_drive.svg" alt="" loading="lazy" width="34" height="34" /><img src="/assets/img/apps/excel.svg" alt="" loading="lazy" width="34" height="34" /><img src="/assets/img/apps/googleslides.svg" alt="" loading="lazy" width="34" height="34" /><img src="/assets/img/apps/googlemeet.svg" alt="" loading="lazy" width="34" height="34" /><img src="/assets/img/apps/googletasks.svg" alt="" loading="lazy" width="34" height="34" /><img src="/assets/img/apps/googlecontacts.svg" alt="" loading="lazy" width="34" height="34" /><img src="/assets/img/apps/googlephotos.svg" alt="" loading="lazy" width="34" height="34" /><img src="/assets/img/apps/googleforms.svg" alt="" loading="lazy" width="34" height="34" /><img src="/assets/img/apps/googleads.svg" alt="" loading="lazy" width="34" height="34" /><img src="/assets/img/apps/google_maps.svg" alt="" loading="lazy" width="34" height="34" /><img src="/assets/img/apps/gong.svg" alt="" loading="lazy" width="34" height="34" /><img src="/assets/img/apps/freshdesk.svg" alt="" loading="lazy" width="34" height="34" /><img src="/assets/img/apps/freshservice.svg" alt="" loading="lazy" width="34" height="34" /><img src="/assets/img/apps/servicenow.svg" alt="" loading="lazy" width="34" height="34" /><img src="/assets/img/apps/pipedrive.svg" alt="" loading="lazy" width="34" height="34" /><img src="/assets/img/apps/zoho.svg" alt="" loading="lazy" width="34" height="34" /><img src="/assets/img/apps/zoho_mail.svg" alt="" loading="lazy" width="34" height="34" /><img src="/assets/img/apps/gmail.svg" alt="" loading="lazy" width="34" height="34" /><img src="/assets/img/apps/googlecalendar.svg" alt="" loading="lazy" width="34" height="34" /><img src="/assets/img/apps/slack.svg" alt="" loading="lazy" width="34" height="34" /><img src="/assets/img/apps/notion.svg" alt="" loading="lazy" width="34" height="34" /><img src="/assets/img/apps/jira.svg" alt="" loading="lazy" width="34" height="34" /><img src="/assets/img/apps/linear.svg" alt="" loading="lazy" width="34" height="34" /><img src="/assets/img/apps/github.svg" alt="" loading="lazy" width="34" height="34" /><img src="/assets/img/apps/outlook.svg" alt="" loading="lazy" width="34" height="34" /><img src="/assets/img/apps/googledrive.svg" alt="" loading="lazy" width="34" height="34" /><img src="/assets/img/apps/googledocs.svg" alt="" loading="lazy" width="34" height="34" /><img src="/assets/img/apps/googlesheets.svg" alt="" loading="lazy" width="34" height="34" /><img src="/assets/img/apps/microsoft_teams.svg" alt="" loading="lazy" width="34" height="34" /><img src="/assets/img/apps/trello.svg" alt="" loading="lazy" width="34" height="34" /><img src="/assets/img/apps/asana.svg" alt="" loading="lazy" width="34" height="34" /><img src="/assets/img/apps/clickup.svg" alt="" loading="lazy" width="34" height="34" /><img src="/assets/img/apps/monday.svg" alt="" loading="lazy" width="34" height="34" /><img src="/assets/img/apps/hubspot.svg" alt="" loading="lazy" width="34" height="34" /><img src="/assets/img/apps/salesforce.svg" alt="" loading="lazy" width="34" height="34" /><img src="/assets/img/apps/zendesk.svg" alt="" loading="lazy" width="34" height="34" /><img src="/assets/img/apps/intercom.svg" alt="" loading="lazy" width="34" height="34" /><img src="/assets/img/apps/airtable.svg" alt="" loading="lazy" width="34" height="34" /><img src="/assets/img/apps/dropbox.svg" alt="" loading="lazy" width="34" height="34" /><img src="/assets/img/apps/box.svg" alt="" loading="lazy" width="34" height="34" /><img src="/assets/img/apps/figma.svg" alt="" loading="lazy" width="34" height="34" /><img src="/assets/img/apps/miro.svg" alt="" loading="lazy" width="34" height="34" /><img src="/assets/img/apps/canva.svg" alt="" loading="lazy" width="34" height="34" /><img src="/assets/img/apps/calendly.svg" alt="" loading="lazy" width="34" height="34" /><img src="/assets/img/apps/todoist.svg" alt="" loading="lazy" width="34" height="34" /><img src="/assets/img/apps/shopify.svg" alt="" loading="lazy" width="34" height="34" /><img src="/assets/img/apps/stripe.svg" alt="" loading="lazy" width="34" height="34" /><img src="/assets/img/apps/zoom.svg" alt="" loading="lazy" width="34" height="34" /><img src="/assets/img/apps/discord.svg" alt="" loading="lazy" width="34" height="34" /><img src="/assets/img/apps/whatsapp.svg" alt="" loading="lazy" width="34" height="34" /><img src="/assets/img/apps/linkedin.svg" alt="" loading="lazy" width="34" height="34" /><img src="/assets/img/apps/twitter.svg" alt="" loading="lazy" width="34" height="34" /><img src="/assets/img/apps/youtube.svg" alt="" loading="lazy" width="34" height="34" /><img src="/assets/img/apps/bitbucket.svg" alt="" loading="lazy" width="34" height="34" /><img src="/assets/img/apps/gitlab.svg" alt="" loading="lazy" width="34" height="34" /><img src="/assets/img/apps/sentry.svg" alt="" loading="lazy" width="34" height="34" /><img src="/assets/img/apps/pagerduty.svg" alt="" loading="lazy" width="34" height="34" /><img src="/assets/img/apps/xero.svg" alt="" loading="lazy" width="34" height="34" /><img src="/assets/img/apps/mailchimp.svg" alt="" loading="lazy" width="34" height="34" /><img src="/assets/img/apps/docusign.svg" alt="" loading="lazy" width="34" height="34" /><img src="/assets/img/apps/one_drive.svg" alt="" loading="lazy" width="34" height="34" /><img src="/assets/img/apps/excel.svg" alt="" loading="lazy" width="34" height="34" /><img src="/assets/img/apps/googleslides.svg" alt="" loading="lazy" width="34" height="34" /><img src="/assets/img/apps/googlemeet.svg" alt="" loading="lazy" width="34" height="34" /><img src="/assets/img/apps/googletasks.svg" alt="" loading="lazy" width="34" height="34" /><img src="/assets/img/apps/googlecontacts.svg" alt="" loading="lazy" width="34" height="34" /><img src="/assets/img/apps/googlephotos.svg" alt="" loading="lazy" width="34" height="34" /><img src="/assets/img/apps/googleforms.svg" alt="" loading="lazy" width="34" height="34" /><img src="/assets/img/apps/googleads.svg" alt="" loading="lazy" width="34" height="34" /><img src="/assets/img/apps/google_maps.svg" alt="" loading="lazy" width="34" height="34" /><img src="/assets/img/apps/gong.svg" alt="" loading="lazy" width="34" height="34" /><img src="/assets/img/apps/freshdesk.svg" alt="" loading="lazy" width="34" height="34" /><img src="/assets/img/apps/freshservice.svg" alt="" loading="lazy" width="34" height="34" /><img src="/assets/img/apps/servicenow.svg" alt="" loading="lazy" width="34" height="34" /><img src="/assets/img/apps/pipedrive.svg" alt="" loading="lazy" width="34" height="34" /><img src="/assets/img/apps/zoho.svg" alt="" loading="lazy" width="34" height="34" /><img src="/assets/img/apps/zoho_mail.svg" alt="" loading="lazy" width="34" height="34" /></div></div>
        <p class="p-count"><b>Every app with a cursor</b> for your words · <b>900+ apps</b> for Buddy, and more each week</p>
      </section>

      <!-- The clicks you no longer make: the steps strike through, come back, strike through again. -->
      <section class="c-band" aria-labelledby="clicks-title" data-clicks>
        <div class="wrap">
          <h2 id="clicks-title" class="reveal">The clicks you<br />no longer make.</h2>
          <div class="c-rows">
            <div class="c-row">
              <h3>Reply to a mail</h3>
              <ol class="c-before"><li style="--i:0">Open your inbox</li><li style="--i:1">Search for the thread</li><li style="--i:2">Read it</li><li style="--i:3">Type a reply</li><li style="--i:4">Send</li></ol>
              <p class="c-now"><span class="wave" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i></span><span>Tell Riya Friday at 4 works.</span></p>
              <span class="c-count">5 steps → 1 sentence</span>
            </div>
            <div class="c-row">
              <h3>Move a meeting</h3>
              <ol class="c-before"><li style="--i:0">Open your calendar</li><li style="--i:1">Find the meeting</li><li style="--i:2">Drag it to a free slot</li><li style="--i:3">Let the others know</li></ol>
              <p class="c-now"><span class="wave" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i></span><span>Move my 4 o'clock to tomorrow.</span></p>
              <span class="c-count">4 steps → 1 sentence</span>
            </div>
            <div class="c-row">
              <h3>Update the team</h3>
              <ol class="c-before"><li style="--i:0">Open Slack</li><li style="--i:1">Find the channel</li><li style="--i:2">Write the update</li><li style="--i:3">Post it</li></ol>
              <p class="c-now"><span class="wave" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i></span><span>Post the release note in #team.</span></p>
              <span class="c-count">4 steps → 1 sentence</span>
            </div>
            <div class="c-row">
              <h3>Fix a paragraph</h3>
              <ol class="c-before"><li style="--i:0">Copy it</li><li style="--i:1">Paste it into a chatbot</li><li style="--i:2">Ask for a rewrite</li><li style="--i:3">Copy it back</li></ol>
              <p class="c-now"><span class="wave" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i></span><span>Make this shorter and friendlier.</span></p>
              <span class="c-count">4 steps → 1 sentence</span>
            </div>
          </div>
        </div>
      </section>

      <!-- Say it once: the words leave the pill glowing and land on the right as work that's done. -->
      <section class="w-band" aria-labelledby="land-title" data-land>
        <div class="wrap w-grid">
          <div class="w-left">
            <h2 id="land-title" class="reveal">Say it once.<br /><span>Watch it land.</span></h2>
            <p class="sub reveal">Every sentence leaves as words and comes back as something finished: a reply sent, a meeting moved, a note posted, a line typed.</p>
            <div class="w-pill" data-wsource><span class="wave" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i></span><span data-wsaid>tell riya friday works</span></div>
          </div>
          <div class="w-right"><div class="w-stack" data-wstack aria-live="polite"></div></div>
        </div>
      </section>

      <section class="a-day" aria-labelledby="day-title">
        <div class="t-line" aria-hidden="true" data-dayline><i style="--h:8"><b>08:00</b></i><i style="--h:9"><b>09:00</b></i><i style="--h:10"><b>10:00</b></i><i style="--h:11"><b>11:00</b></i><i style="--h:12"><b>12:00</b></i><i style="--h:13"><b>13:00</b></i><i style="--h:14"><b>14:00</b></i><i style="--h:15"><b>15:00</b></i><i style="--h:16"><b>16:00</b></i><i style="--h:17"><b>17:00</b></i><i style="--h:18"><b>18:00</b></i><i style="--h:19"><b>19:00</b></i></div>
        <div class="wrap a-day-grid">
          <div>
            <h2 id="day-title" class="reveal">An ordinary Tuesday,<br /><span>spoken.</span></h2>
            <p class="sub reveal">Each line is something you'd have opened an app, searched, clicked and typed for. Said instead, in a sentence. Talking is also about three times faster than typing: around 150 words a minute against 40.</p>
          </div>
          <div class="a-slot reveal">
            <div class="a-receipt" aria-label="An example day with SUBXVoice">
              <h3>YOUR DAY, SPOKEN</h3>
              <p class="a-meta">an example · Tuesday</p>
              <hr />
              <div class="a-feed" data-feed></div>
              <hr />
              <div class="a-total"><span>STEPS SKIPPED</span><b data-total>0</b></div>
            </div>
          </div>
        </div>
      </section>

      <!-- The rest of the day, round a clock: the hand stops at each hour and what it does there lights. -->
      <section class="a-more" aria-labelledby="more-title">
        <div class="wrap d-grid">
          <div>
            <h2 id="more-title" class="reveal">And the rest<br />of your day.</h2>
            <p class="sub reveal">From the first meeting to the last call, there's a part of SUBXVoice for each hour. Tap the dial, or let it run.</p>
          </div>
          <div class="d-dial reveal" data-dial>
            <div class="d-face"></div>
            <div class="d-hand" data-hand></div>
            <button class="d-mark" style="left:50.00%;top:3.00%" data-i="0"><span>08:00</span><b>Routines</b></button><button class="d-mark" style="left:90.70%;top:26.50%" data-i="1"><span>10:00</span><b>Your day</b></button><button class="d-mark" style="left:90.70%;top:73.50%" data-i="2"><span>12:00</span><b>Meeting notes</b></button><button class="d-mark" style="left:50.00%;top:97.00%" data-i="3"><span>14:00</span><b>Snippets</b></button><button class="d-mark" style="left:9.30%;top:73.50%" data-i="4"><span>16:00</span><b>Background work</b></button><button class="d-mark" style="left:9.30%;top:26.50%" data-i="5"><span>18:00</span><b>Teleprompter</b></button>
            <div class="d-center" data-facts><p data-i="0"><b>Routines</b>Every morning at 9, your meetings read out to you. Buddy runs it on its own, on schedule.</p><p data-i="1"><b>Your day</b>Every calendar in one view, meetings found in your mail, and a nudge before each one.</p><p data-i="2"><b>Meeting notes</b>Any call becomes notes with no bot joining: who said what, what was decided, what's next.</p><p data-i="3"><b>Snippets</b>Say a short trigger and the whole text you type every day goes in.</p><p data-i="4"><b>Background work</b>Hand Buddy a bigger job and keep going. The result comes back as a page.</p><p data-i="5"><b>Teleprompter</b>Your script under the camera, scrolling with your voice, so you look at people while you read.</p></div>
          </div>
        </div>
      </section>

      <!-- Languages: all sixty, in their own scripts, moving. -->
      <section class="l-band" id="languages" aria-labelledby="lang-title">
        <div class="wrap l-head">
          <p class="l-count reveal" aria-hidden="true">60</p>
          <div>
            <h2 id="lang-title" class="reveal">Languages. Switch<br />mid-sentence.</h2>
            <p class="sub reveal">Speak English, then Hindi, then back again: each part is written in its own words, and Buddy answers in the language you asked in. Nothing is translated unless you ask. <a href="/languages/">See all 60</a> · <a href="/hinglish/">Hindi and English together</a></p>
          </div>
        </div>
        <div class="l-rows" aria-hidden="true">
          <div class="l-row "><div><span>Afrikaans</span><span>shqip</span><span>العربية</span><span>azərbaycan</span><span>euskara</span><span>беларуская</span><span>বাংলা</span><span>bosanski</span><span>български</span><span>català</span><span>中文</span><span>hrvatski</span><span>čeština</span><span>dansk</span><span>Nederlands</span><span>English</span><span>eesti</span><span>suomi</span><span>français</span><span>galego</span><span>Afrikaans</span><span>shqip</span><span>العربية</span><span>azərbaycan</span><span>euskara</span><span>беларуская</span><span>বাংলা</span><span>bosanski</span><span>български</span><span>català</span><span>中文</span><span>hrvatski</span><span>čeština</span><span>dansk</span><span>Nederlands</span><span>English</span><span>eesti</span><span>suomi</span><span>français</span><span>galego</span></div></div>
          <div class="l-row mid back"><div><span>Deutsch</span><span>Ελληνικά</span><span>ગુજરાતી</span><span>עברית</span><span>हिन्दी</span><span>magyar</span><span>Indonesia</span><span>italiano</span><span>日本語</span><span>ಕನ್ನಡ</span><span>қазақ тілі</span><span>한국어</span><span>latviešu</span><span>lietuvių</span><span>македонски</span><span>Melayu</span><span>മലയാളം</span><span>मराठी</span><span>norsk</span><span>فارسی</span><span>Deutsch</span><span>Ελληνικά</span><span>ગુજરાતી</span><span>עברית</span><span>हिन्दी</span><span>magyar</span><span>Indonesia</span><span>italiano</span><span>日本語</span><span>ಕನ್ನಡ</span><span>қазақ тілі</span><span>한국어</span><span>latviešu</span><span>lietuvių</span><span>македонски</span><span>Melayu</span><span>മലയാളം</span><span>मराठी</span><span>norsk</span><span>فارسی</span></div></div>
          <div class="l-row "><div><span>polski</span><span>português</span><span>ਪੰਜਾਬੀ</span><span>română</span><span>русский</span><span>српски</span><span>slovenčina</span><span>slovenščina</span><span>español</span><span>Kiswahili</span><span>svenska</span><span>Filipino</span><span>தமிழ்</span><span>తెలుగు</span><span>ไทย</span><span>Türkçe</span><span>українська</span><span>اردو</span><span>Tiếng Việt</span><span>Cymraeg</span><span>polski</span><span>português</span><span>ਪੰਜਾਬੀ</span><span>română</span><span>русский</span><span>српски</span><span>slovenčina</span><span>slovenščina</span><span>español</span><span>Kiswahili</span><span>svenska</span><span>Filipino</span><span>தமிழ்</span><span>తెలుగు</span><span>ไทย</span><span>Türkçe</span><span>українська</span><span>اردو</span><span>Tiếng Việt</span><span>Cymraeg</span></div></div>
        </div>
      </section>

      <!-- Everything inside, in one place: what each key does and what comes with it. -->
      <section class="a-plain e-band" id="everything" aria-labelledby="all-title">
        <div class="wrap">
          <h2 id="all-title" class="reveal">Everything inside.</h2>
          <div class="e-grid"><div class="e-col reveal"><h3 class="e-blue">Writing</h3><ul><li>Types in any app with a cursor</li><li>60 languages, switch mid-sentence</li><li>Ums and false starts taken out</li><li>Learns your names and words</li><li>A style for each app</li><li>Snippets: say a few words, get the whole text</li><li>Say "send" and it presses Enter</li><li>Hands-free: tap twice and keep talking</li><li>A language for each app</li><li>Everything you said, in your history</li></ul></div><div class="e-col reveal"><h3 class="e-sun">Buddy</h3><ul><li>Reads your mail and writes back</li><li>Books and moves meetings</li><li>Works in 900+ apps you connect</li><li>Explains your screen and draws on it</li><li>Rewrites the text you select</li><li>Several steps from one sentence</li><li>Looks things up on the web</li><li>Remembers what you tell it</li><li>Answers out loud, in the voice you pick</li><li>Asks before anything goes out</li></ul></div><div class="e-col reveal"><h3 class="">Your day</h3><ul><li>Routines that run on schedule</li><li>Every calendar in one view</li><li>Meeting notes, no bot in the call</li><li>A teleprompter that follows your voice</li><li>Bigger jobs in the background</li></ul></div><div class="e-col reveal"><h3 class="">Teams and you</h3><ul><li>One dictionary for the whole team</li><li>Shared snippets</li><li>One bill, people added any time</li><li>Recordings stay on your computer</li><li>Delete your history or account any time</li></ul></div></div>
        </div>
      </section>

      <!-- Privacy. -->
      <section class="a-plain" id="privacy" aria-labelledby="privacy-title">
        <div class="wrap a-privacy">
          <h2 id="privacy-title" class="reveal">Your recordings stay<br />on your computer.</h2>
          <ul class="a-list">
            <li class="reveal"><b>Kept with you</b><span>Recordings, history and meeting notes stay on your computer, as long as you choose.</span></li>
            <li class="reveal"><b>Not kept by us</b><span>Your voice is written down as you talk and not stored. Our logs hold timings, never words.</span></li>
            <li class="reveal"><b>Asked first</b><span>Buddy shows you anything that goes out in your name before it goes.</span></li>
            <li class="reveal"><b>Yours to delete</b><span>Clear your history or your whole account any time. No ads, and your data is never sold. <a href="/privacy/">Privacy policy</a></span></li>
          </ul>
        </div>
      </section>

      <section class="a-plain" id="faq" aria-labelledby="faq-title">
        <div class="wrap">
          <h2 id="faq-title" class="reveal">Good to know.</h2>
          ${faqList(HOME_FAQ)}
        </div>
      </section>

      <!-- The close: the pill itself, hearing one thing after another and getting each done. -->
      <section class="f-band" id="download" aria-labelledby="final-title">
        <div class="wrap">
          <div class="f-pill" data-pill aria-hidden="true"><span class="wave"><i></i><i></i><i></i><i></i><i></i><i></i></span><span class="f-said" data-said>Book a table for two at 8</span><span class="f-ok">Done</span></div>
          <h2 id="final-title" class="reveal">Say it.<br /><span>It's done.</span></h2>
          <p class="sub reveal">Free to start. Takes a minute to set up.</p>
          <a class="btn cream" href="/download/">Download free</a>
        </div>
      </section>`
});

// ---- Download --------------------------------------------------------------------------------

const DOWNLOAD_FAQ = [
  [
    "Why does my computer ask me to confirm it the first time?",
    "This early version isn't signed by Apple or Microsoft yet, so your computer checks with you once. On a Mac: open System Settings, then Privacy &amp; Security, and click Open Anyway next to SUBXVoice. On Windows: click More info, then Run anyway. You only do this the first time.",
  ],
  [
    "What does the app ask for when it opens?",
    "The microphone, so it can hear you, and the access it needs to type where your cursor is and to hear your key. It asks for each one as you set it up, and says why. <a href=\"/privacy/\">What happens to your data</a>.",
  ],
  [
    "How does it stay up to date?",
    "It checks for new versions by itself and tells you when one is ready. Your account, languages and dictionary carry over.",
  ],
  [
    "What do I need?",
    "A Mac with macOS 14 or later (Apple silicon or Intel), or a PC with Windows 10 or 11. A microphone, the built-in one works, and an internet connection while you talk.",
  ],
];

const DOWNLOAD_ICON = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v12M6 11l6 6 6-6M5 20h14" /></svg>`;
const osChoice = (os, icon, name, needs, href) => `<a class="d2-choice" data-os="${os}" href="${href}">
              <span class="d2-icon">${icon}</span>
              <span class="d2-name">${name}<small>${needs}</small></span>
              <span class="d2-here">This computer</span>
              <span class="wave d2-wave" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i></span>
              <span class="d2-go">${DOWNLOAD_ICON}<span>Download</span></span>
            </a>`;

const download = page({
  path: "/download/",
  title: "Download SUBXVoice: Free to Start",
  description:
    "Download SUBXVoice for Mac (macOS 14 or later) or Windows 10 and 11. Free to start, and set up in about a minute.",
  schema: [crumbs([["/download/", "Download"]]), APP],
  body: `      <!-- Download: one choice to make, the visitor's own computer first. -->
      <section class="d2-hero" aria-labelledby="dl-title">
        <div class="wrap">
          <h1 id="dl-title">Get SUBXVoice.</h1>
          <p class="d2-lede">Free to start. Set up in about a minute.</p>
          <div class="d2-choices" data-downloads>
            ${osChoice("mac", APPLE, "Mac", "macOS 14 or later · Apple silicon and Intel", MAC_DMG)}
            ${osChoice("windows", WINDOWS, "Windows", "Windows 10 and 11", WIN_EXE)}
          </div>
          <p class="d2-after">Open it, sign in with Google or your email, and hold your key to talk. The app shows you the rest as you go.</p>
        </div>
      </section>
      <section class="paper tight">
        <div class="wrap">
          <h2 class="reveal">Good to know.</h2>
          ${faqList(DOWNLOAD_FAQ)}
        </div>
      </section>`,
});

// ---- Mac and Windows -------------------------------------------------------------------------

const MAC_FAQ = [
  ["Which Macs does it run on?", "Any Mac with macOS 14 Sonoma or later, with Apple silicon (M1 and newer) or an Intel processor."],
  ["Which key do I hold?", "fn by default. You can choose another in Settings, and double-tap it to dictate hands-free."],
  [
    "Why does it ask for Accessibility and Input Monitoring?",
    "Accessibility lets SUBXVoice type the text into the app you're using; Input Monitoring lets it notice the key you hold. It does not read what you type.",
  ],
  ["Can I use my AirPods or iPhone as the microphone?", "Yes. Pick any microphone in Settings, with a live level so you can see it hears you."],
  [
    "Does it take meeting notes?",
    "Yes, on macOS 15 or later. In Zoom, Meet, Teams, WhatsApp or any other call, SUBXVoice records on your Mac, with no bot joining, and writes up who said what, the decisions and the next steps, in English. You can ask questions about the meeting afterwards and export the notes as a PDF, a Word file or Markdown.",
  ],
];

const mac = page({
  path: "/mac/",
  title: "Voice Typing for Mac: Dictation in Any App | SUBXVoice",
  description:
    "Voice typing for Mac that writes like you: hold fn, speak in any of 60 languages, and clean text appears in any app. For macOS 14+, Apple silicon and Intel.",
  schema: [
    crumbs([["/mac/", "SUBXVoice for Mac"]]),
    { ...APP, "@id": `${SITE}/mac/#app`, operatingSystem: "macOS 14 or later", downloadUrl: MAC_DMG },
    faqSchema(MAC_FAQ),
  ],
  body: `${pageHero({
    eyebrow: "SUBXVoice for Mac",
    phrases: ["Reply to Riya: Friday works", "Move standup to eleven", "Anything from the bank this week?", "Make this shorter"],
    h1: "Voice typing for Mac that writes like you",
    lede: "Hold one key and speak: clean, punctuated text lands at your cursor in Mail, Slack, Notes, Google Docs, your code editor, anywhere you can type. Hold the other and Buddy does the work: your mail, your calendar and 900+ apps.",
    ctas: `<div class="ctas">${macButton()}</div>`,
  })}
      <section class="paper tight">
        <div class="wrap">
          <p class="kicker reveal">On your Mac</p>
          <h2 class="reveal" style="margin-bottom: 44px">What you get</h2>
        </div>
        <div class="wrap grid3">
          <div class="reveal"><h3>Every Mac app</h3><p>It types into whatever has your cursor, so there is nothing to copy and paste and no window to switch to.</p></div>
          <div class="reveal"><h3>Cleaner than dictation</h3><p>Fillers, repeats and false starts are dropped, punctuation and lists are added, and your last change of mind is the one kept.</p></div>
          <div class="reveal"><h3>Background voices left out</h3><p>Your microphone goes through the Mac's own voice processing, the cleanup calls use, so a TV or people nearby are not written down.</p></div>
          <div class="reveal"><h3>Lives in the menu bar</h3><p>Today's usage, your microphone, languages and the last dictation, one click away. A small pill shows when it listens.</p></div>
          <div class="reveal"><h3>Learns your words</h3><p>Correct a name once after it's typed, and it's spelled your way from then on.</p></div>
          <div class="reveal"><h3>Private by design</h3><p>Recordings and history stay on your Mac. Your voice is written down, not stored.</p></div>
        </div>
      </section>
      <section class="paper tight" style="padding-top: 0">
        <div class="wrap">
          <p class="kicker reveal">Buddy</p>
          <h2 class="reveal" style="margin-bottom: 44px">Ask, and it gets done</h2>
        </div>
        <div class="wrap grid3">
          <div class="reveal"><h3>Your mail</h3><p>"Anything from the bank this week?" It reads, sums up and answers, and writes replies the way you write.</p></div>
          <div class="reveal"><h3>Your calendar</h3><p>"Move standup to eleven and tell the team." It finds the time, moves the meeting and lets people know.</p></div>
          <div class="reveal"><h3>900+ apps</h3><p>Slack, Jira, Notion, Linear, GitHub and hundreds more: connect once on the Connectors page, then just ask.</p></div>
          <div class="reveal"><h3>Selected text</h3><p>Select a paragraph, say "make this shorter", and it's rewritten in place in under a second.</p></div>
          <div class="reveal"><h3>Your screen, explained</h3><p>Ask about a chart, a diagram or code, and Buddy talks you through it, drawing on the screen as it goes.</p></div>
          <div class="reveal"><h3>Asks before it sends</h3><p>Anything that reaches other people waits for your yes, open to change, in the pill where you can see every step.</p></div>
        </div>
      </section>
      <section class="paper tight" style="padding-top: 0">
        <div class="wrap">
          <p class="kicker reveal">Beyond typing</p>
          <h2 class="reveal" style="margin-bottom: 44px">Your meetings and your day, too</h2>
        </div>
        <div class="wrap grid3">
          <div class="reveal"><h3>Meeting notes, no bot</h3><p>In Zoom, Meet, Teams, WhatsApp or any call, it records on your Mac and writes up who said what, what was decided and what comes next.</p></div>
          <div class="reveal"><h3>Ask your meeting</h3><p>Ask what was decided or what you have to do, and get the answer from what was said. Missed a bit? Tap What did I miss? while it runs.</p></div>
          <div class="reveal"><h3>Notes that fit the meeting</h3><p>An interview, a stand-up, a client call or a class: the notes take its shape. Export them as a PDF, a Word file or Markdown for Notion.</p></div>
          <div class="reveal"><h3>Your day in one place</h3><p>Your Google and Mac calendars together, meetings found in your email, a reminder with Join, and one tap to tell everyone you're running late.</p></div>
          <div class="reveal"><h3>Snippets</h3><p>Say "my address" or any phrase you choose, and the whole text you saved for it goes in.</p></div>
          <div class="reveal"><h3>A teleprompter by the camera</h3><p>Your script rolls just under the camera as you speak, so you read while looking at the lens, and it stays out of screen sharing.</p></div>
        </div>
        <div class="wrap"><p class="sub reveal">Meeting notes need macOS 15 or later.</p></div>
      </section>
      <section class="paper tight" style="padding-top: 0">
        <div class="wrap">
          <p class="kicker reveal">Questions</p>
          <h2 class="reveal">About the Mac app</h2>
          ${faqList(MAC_FAQ)}
          <p class="sub reveal"><a href="/download/#mac">How to install it on your Mac</a></p>
        </div>
      </section>`,
});

const WIN_FAQ = [
  ["Which versions of Windows does it run on?", "Windows 10 and Windows 11."],
  ["Which key do I hold?", "One you choose in Settings. Hold it while you talk, and let go to have it typed."],
  ["Does it work in every app?", "Yes: anything with a text field, from Outlook and Teams to Word, the browser and code editors."],
];

const windows = page({
  path: "/windows/",
  title: "Voice Typing for Windows: Dictation in Any App | SUBXVoice",
  description:
    "Voice typing for Windows 10 and 11: hold a key, speak in any of 60 languages, and clean, punctuated text appears in Outlook, Teams, Word and every other app.",
  schema: [
    crumbs([["/windows/", "SUBXVoice for Windows"]]),
    { ...APP, "@id": `${SITE}/windows/#app`, operatingSystem: "Windows 10, Windows 11", downloadUrl: WIN_EXE },
    faqSchema(WIN_FAQ),
  ],
  body: `${pageHero({
    eyebrow: "SUBXVoice for Windows",
    phrases: ["Thanks, see you at five", "Send the deck before lunch", "Let's ship it tonight"],
    h1: "Voice typing for Windows, in every app",
    lede: "Hold a key, speak, let go. Clean, punctuated text lands at your cursor in Outlook, Teams, Word, the browser, anywhere you can type.",
    ctas: `<div class="ctas">${winButton("cream")}</div>`,
  })}
      <section class="paper tight">
        <div class="wrap">
          <p class="kicker reveal">On your PC</p>
          <h2 class="reveal" style="margin-bottom: 44px">What you get</h2>
        </div>
        <div class="wrap grid3">
          <div class="reveal"><h3>Every Windows app</h3><p>It types into whatever has your cursor, from email and chat to documents and the browser, so there is nothing to copy and paste.</p></div>
          <div class="reveal"><h3>Cleaner than dictation</h3><p>Fillers, repeats and false starts are dropped, punctuation and lists are added, and your last change of mind is the one kept.</p></div>
          <div class="reveal"><h3>60 languages</h3><p>Speak the languages you use every day, even two in one sentence. <a href="/languages/">See them all</a>.</p></div>
          <div class="reveal"><h3>Hinglish built in</h3><p>Mix Hindi and English and get it written in English letters, the way you text. <a href="/hinglish/">How it works</a>.</p></div>
          <div class="reveal"><h3>One account everywhere</h3><p>Sign in with Google or your email; your languages, styles and dictionary follow you between your computers.</p></div>
          <div class="reveal"><h3>Your words stay yours</h3><p>What you say is written down, not stored on our servers, and our logs never contain your words.</p></div>
        </div>
      </section>
      <section class="paper tight" style="padding-top: 0">
        <div class="wrap">
          <p class="kicker reveal">Questions</p>
          <h2 class="reveal">About the Windows app</h2>
          ${faqList(WIN_FAQ)}
          <p class="sub reveal"><a href="/download/#windows">How to install it on Windows</a></p>
        </div>
      </section>`,
});

// ---- Hinglish --------------------------------------------------------------------------------

const HINGLISH_FAQ = [
  [
    "What is Hinglish voice typing?",
    "Speaking Hindi and English mixed together, the way many people in India talk, and getting it written in English letters: the Hindi words spelled as people text them, the English words left as they are.",
  ],
  [
    "Can I get Hindi in Devanagari instead?",
    "Yes. With Hinglish off and Hindi chosen as a language, Hindi is written in Devanagari (हिन्दी) and English in English.",
  ],
  ["Does it translate what I say?", "No. Your words are written the way you said them. Nothing is translated unless you ask SUBXVoice to write everything in one language."],
  ["Which other Indian languages does it understand?", "Bengali, Gujarati, Kannada, Malayalam, Marathi, Punjabi, Tamil, Telugu and Urdu, along with Hindi and English."],
];

const hinglish = page({
  path: "/hinglish/",
  title: "Hinglish Voice Typing: Hindi + English Together | SUBXVoice",
  description:
    "Speak Hindi and English in the same sentence and get it typed in English letters, the way you text. Hinglish voice typing for Mac and Windows, in any app.",
  schema: [crumbs([["/hinglish/", "Hinglish voice typing"]]), faqSchema(HINGLISH_FAQ)],
  body: `${pageHero({
    eyebrow: "Hinglish voice typing",
    phrases: ["Kal meeting 5 baje hai", "Yaar, file bhej do", "Main 10 minute mein aata hoon"],
    h1: "Speak Hindi and English together. Get it typed the way you text.",
    lede: "Mix the two languages mid-sentence, as you do with friends and at work. SUBXVoice writes the Hindi in English letters and keeps the English as it is.",
    ctas: downloads(),
  })}
      <section class="paper tight">
        <div class="wrap">
          <p class="kicker reveal">Example</p>
          <h2 class="reveal">One sentence, two languages.</h2>
          <div class="example reveal">
            <p class="label">You say</p>
            <p class="said-line">kal ki meeting ko 3 baje shift kar do, and send the deck to Rahul</p>
            <p class="label">It types</p>
            <p class="written-line">Kal ki meeting ko 3 baje shift kar do, and send the deck to Rahul.</p>
          </div>
          <p class="sub reveal">
            Turn it on in Settings → Languages → Hinglish. Prefer Devanagari? Turn Hinglish off and choose Hindi:
            Hindi is then written as हिन्दी.
          </p>
        </div>
      </section>
      <section class="paper tight" style="padding-top: 0">
        <div class="wrap">
          <p class="kicker reveal">Questions</p>
          <h2 class="reveal">About Hinglish</h2>
          ${faqList(HINGLISH_FAQ)}
        </div>
      </section>`,
});

// ---- Languages -------------------------------------------------------------------------------

// The server's list (subxvoice-api src/language.ts SUPPORTED_LANGUAGES), with English and own names.
const LANGUAGES = [["af","Afrikaans","Afrikaans"],["sq","Albanian","shqip"],["ar","Arabic","العربية"],["az","Azerbaijani","azərbaycan"],["eu","Basque","euskara"],["be","Belarusian","беларуская"],["bn","Bengali","বাংলা"],["bs","Bosnian","bosanski"],["bg","Bulgarian","български"],["ca","Catalan","català"],["zh","Chinese","中文"],["hr","Croatian","hrvatski"],["cs","Czech","čeština"],["da","Danish","dansk"],["nl","Dutch","Nederlands"],["en","English","English"],["et","Estonian","eesti"],["fi","Finnish","suomi"],["fr","French","français"],["gl","Galician","galego"],["de","German","Deutsch"],["el","Greek","Ελληνικά"],["gu","Gujarati","ગુજરાતી"],["he","Hebrew","עברית"],["hi","Hindi","हिन्दी"],["hu","Hungarian","magyar"],["id","Indonesian","Indonesia"],["it","Italian","italiano"],["ja","Japanese","日本語"],["kn","Kannada","ಕನ್ನಡ"],["kk","Kazakh","қазақ тілі"],["ko","Korean","한국어"],["lv","Latvian","latviešu"],["lt","Lithuanian","lietuvių"],["mk","Macedonian","македонски"],["ms","Malay","Melayu"],["ml","Malayalam","മലയാളം"],["mr","Marathi","मराठी"],["no","Norwegian","norsk"],["fa","Persian","فارسی"],["pl","Polish","polski"],["pt","Portuguese","português"],["pa","Punjabi","ਪੰਜਾਬੀ"],["ro","Romanian","română"],["ru","Russian","русский"],["sr","Serbian","српски"],["sk","Slovak","slovenčina"],["sl","Slovenian","slovenščina"],["es","Spanish","español"],["sw","Swahili","Kiswahili"],["sv","Swedish","svenska"],["tl","Filipino","Filipino"],["ta","Tamil","தமிழ்"],["te","Telugu","తెలుగు"],["th","Thai","ไทย"],["tr","Turkish","Türkçe"],["uk","Ukrainian","українська"],["ur","Urdu","اردو"],["vi","Vietnamese","Tiếng Việt"],["cy","Welsh","Cymraeg"]];

const languages = page({
  path: "/languages/",
  title: "Voice Typing in 60 Languages | SUBXVoice",
  description:
    "SUBXVoice understands 60 languages, from English, Hindi and Spanish to Arabic, Chinese and Tamil, and you can switch between them in the middle of a sentence.",
  schema: [crumbs([["/languages/", "Languages"]])],
  body: `${pageHero({
    eyebrow: "Languages",
    phrases: ["Hola, ¿cómo estás?", "नमस्ते, कैसे हो?", "お疲れさまです", "Bonjour à tous", "مرحبا بك", "Hello, how are you?"],
    h1: "Sixty languages, and more than one at a time",
    lede: "Speak the languages you live in. Switch in the middle of a sentence and each part is written in its own words. Nothing is translated unless you ask.",
  })}
      <section class="paper tight">
        <div class="wrap">
          <h2 class="reveal">Every language SUBXVoice understands</h2>
          <ul class="lang-grid">
            ${LANGUAGES.map(([code, en, own]) => `<li lang="${code}"><b>${en}</b>${own !== en ? `<span>${own}</span>` : ""}</li>`).join("\n            ")}
          </ul>
        </div>
      </section>
      <section class="paper tight" style="padding-top: 0">
        <div class="wrap grid3">
          <div class="reveal"><h3>Detected for you</h3><p>Leave it on automatic and SUBXVoice hears which language you speak, or pick the ones you use for the best accuracy.</p></div>
          <div class="reveal"><h3>Mixed languages</h3><p>Hindi and English, Spanish and English, any mix: each language is written as spoken. <a href="/hinglish/">Hinglish</a> is built in.</p></div>
          <div class="reveal"><h3>Write in one language</h3><p>Want everything in English, whatever you speak? Choose a language to always write in, and the rest is translated into it.</p></div>
        </div>
      </section>`,
});

// ---- Privacy and terms -----------------------------------------------------------------------

const legal = (path, title, description, file, crumb) =>
  page({
    path,
    title,
    description,
    dark: true,
    schema: [crumbs([[path, crumb]])],
    body: `      <div class="doc">
${readFileSync(join(root, "tools/content", file), "utf8")}
      </div>`,
  });

const privacy = legal(
  "/privacy/",
  "Privacy Policy: Your Voice and Your Data | SUBXVoice",
  "What SUBXVoice collects, where it is kept, and what you control. Your recordings and history stay on your computer.",
  "privacy.html",
  "Privacy policy",
);
const terms = legal(
  "/terms/",
  "Terms of Service for the SUBXVoice Apps",
  "The terms for using the SUBXVoice apps and service.",
  "terms.html",
  "Terms of service",
);

// ---- Feedback --------------------------------------------------------------------------------

const feedback = page({
  path: "/feedback/",
  title: "Share feedback - SUBXVoice",
  description:
    "Tell us how SUBXVoice works for you: a rating and a few words. We read every message, and approved feedback appears on the site.",
  body: `${pageHero({
    eyebrow: "We read every one",
    phrases: ["It's great, but I wish", "One thing I'd change", "Love the pill"],
    h1: "Tell us how it went.",
    lede: "A rating and a line or two is enough. What works, what got in your way, what you wish it did.",
  })}

      <section class="paper feedback-page">
        <div class="wrap feedback-grid">
          <form class="feedback-form" data-feedback-form novalidate>
            <fieldset class="stars">
              <legend>Your rating</legend>
              <div class="star-row">${[5, 4, 3, 2, 1]
                .map(
                  (n) =>
                    `<input type="radio" name="rating" id="star-${n}" value="${n}" required /><label for="star-${n}" title="${n} star${n > 1 ? "s" : ""}"><span class="visually-hidden">${n} star${n > 1 ? "s" : ""}</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.6l2.9 6 6.6.8-4.9 4.5 1.3 6.5L12 17.2l-5.9 3.2 1.3-6.5L2.5 9.4l6.6-.8z"/></svg></label>`,
                )
                .join("")}</div>
            </fieldset>
            <label class="field">
              <span>How did it go?</span>
              <textarea name="text" rows="5" maxlength="800" required placeholder="What you used it for, what worked, what didn't."></textarea>
            </label>
            <div class="field-row">
              <label class="field">
                <span>Your name <em>(optional)</em></span>
                <input name="name" maxlength="60" autocomplete="given-name" />
              </label>
              <label class="field">
                <span>You use it on <em>(optional)</em></span>
                <select name="platform">
                  <option value="">Choose</option>
                  <option value="mac">Mac</option>
                  <option value="windows">Windows</option>
                  <option value="other">Both</option>
                </select>
              </label>
            </div>
            <label class="trap" aria-hidden="true">Leave this empty <input name="website" tabindex="-1" autocomplete="off" /></label>
            <button class="btn ink" type="submit">Send feedback</button>
            <p class="form-status" role="status" data-feedback-status></p>
            <p class="fineprint">Approved feedback may appear on this site with the name you give. No email needed.</p>
          </form>
          <aside class="feedback-side">
            <p>
              We are a small team building SUBXVoice. Every message lands with us, and the useful ones
              turn into fixes. If something is broken, write to
              <a href="mailto:support@subxvoice.app">support@subxvoice.app</a> and we will reply.
            </p>
            <div class="voices-column" data-voices-wall hidden>
              <div class="voices-track vertical" data-voices-track></div>
            </div>
          </aside>
        </div>
      </section>`,
});

// ---- Pricing ---------------------------------------------------------------------------------

// What the page shows before the live prices arrive (and if they never do). The live ones come
// from GET /public/pricing, set on the admin dashboard, so a price change needs no new build.
const PRICES = {
  pro: { in: { month: 299, year: 249 }, intl: { month: 8, year: 6 } },
  power: { in: { month: 449, year: 399 }, intl: { month: 12, year: 10 } },
};
const PLAN_CARDS = [
  {
    id: "free",
    name: "Free",
    for: "To try it, and for light use.",
    price: '<b data-zero>$0</b><span>forever</span>',
    words: "Free words every week",
    points: ["Every language and every feature", "Mac and Windows", "Learns your names and words"],
    cta: ["Download free", "/download/"],
  },
  {
    id: "pro",
    name: "Plus",
    for: "For writing by voice every day.",
    words: "Unlimited words",
    points: ["Everything in Free", "Unlimited words", "Priority support", "New features first"],
    cta: ["Start 14 days free", "/download/"],
    note: "No card needed. Upgrade any time in the app.",
  },
  {
    id: "power",
    name: "Team",
    for: "For teams who write together.",
    words: "Unlimited words, per person",
    points: ["Everything in Plus, for each person", "One shared team dictionary", "One bill for the whole team", "Add and remove people any time"],
    cta: ["Start a team", "/download/"],
    note: "Choose Team in the app, under Settings, Plan.",
    per: "per person",
  },
  {
    id: "team",
    name: "Enterprise",
    for: "For companies.",
    price: "Let's talk",
    words: "Unlimited words",
    points: ["Everything in Team", "Help setting it up for everyone", "Invoices and terms that fit your company"],
    cta: ["Talk to us", "mailto:support@subxvoice.app?subject=SUBXVoice%20Enterprise"],
  },
];
const COMPARE = [
  ["Dictation", [
    ["Works in any app, on Mac and Windows", 1, 1, 1, 1],
    ["60 languages, mixed in one sentence", 1, 1, 1, 1],
    ["Hindi in English letters, or in Devanagari", 1, 1, 1, 1],
    ["Words", "Free words every week", "Unlimited", "Unlimited", "Unlimited"],
  ]],
  ["Writing", [
    ["Fillers removed, self-corrections fixed", 1, 1, 1, 1],
    ["A style for chats, work and email", 1, 1, 1, 1],
    ["A dictionary that learns your words", 1, 1, 1, 1],
    ["Your own instructions", 1, 1, 1, 1],
  ]],
  ["Privacy", [
    ["Recordings stay on your computer", 1, 1, 1, 1],
    ["Nothing you say is stored on our server", 1, 1, 1, 1],
  ]],
  ["Support and teams", [
    ["Help by email", 1, 1, 1, 1],
    ["Priority support", 0, 1, 1, 1],
    ["Shared team dictionary", 0, 0, 1, 1],
    ["One bill, people managed in one place", 0, 0, 1, 1],
    ["Setup help, invoices, company terms", 0, 0, 0, 1],
  ]],
];
const PRICING_FAQ = [
  ["How does the free trial work?", "Every new account gets 14 days of Plus, starting the first time you use the app. No card is needed. When it ends you move to the Free plan, unless you choose another."],
  ["What happens when my free words run out?", "Dictation pauses until Monday, when your free words come back. Nothing you wrote is lost, and you can upgrade from the app at any time."],
  ["How do I pay?", "In the app, from Settings, by card, or with UPI in India. Payments and invoices are handled by our payment partner, Dodo Payments."],
  ["Can I pay once, without autopay?", "Yes. In the app, choose Pay once to buy Plus for one month or one year, or Team for as many people as you need. Nothing renews by itself: your plan ends when that time runs out, and you can pay again at any time to add more."],
  ["How is a team billed?", "On autopay, the team starts with just you. Each person you add is billed from the day they join, for the rest of that billing period, with no limit on how many. Someone you remove stops being billed at once; days already paid for are not refunded. A team paid once is for the number of people you choose, and more seats are paid for the time it has left."],
  ["Can I cancel?", "Yes, at any time, from the app. You keep your plan until the end of the period you paid for, and you are not charged again."],
  ["Why are prices different in some countries?", "Prices are set so they are fair where you live, and shown in your currency. You see the prices for where you are, and you pay the same price you see."],
  ["Is what I say stored anywhere?", "Recordings stay on your computer. Our server turns your speech into text and keeps none of it."],
];
const money = (n, region) => (region === "in" ? `₹${n.toLocaleString("en-IN")}` : `$${n}`);
const tick = (v) =>
  v === 1 ? '<span class="yes" aria-label="Included">✓</span>' : v === 0 ? '<span class="no" aria-label="Not included">-</span>' : `<span>${v}</span>`;

const pricing = page({
  path: "/pricing/",
  title: "Pricing - SUBXVoice voice typing for Mac and Windows",
  description:
    "SUBXVoice plans: Free with free words every week, Plus with unlimited words from ₹249 or $6 a month, and plans for teams and companies. 14 days of Plus free, no card.",
  schema: [crumbs([["/pricing/", "Pricing"]]), faqSchema(PRICING_FAQ)],
  body: `${pageHero({
    eyebrow: "fair prices, in your currency",
    phrases: ["Talk more, pay less", "Free words every week", "Words for the whole team"],
    h1: "Talk more. Pay less.",
    lede: "Start with 14 days of Plus, no card. Then stay on Free, or pick the plan that fits how much you write.",
  })}

      <section class="paper pricing" data-pricing>
        <div class="wrap">
          <div class="price-switches">
            <div class="seg" role="group" aria-label="Billing">
              <button type="button" data-interval="month" aria-pressed="false">Monthly</button>
              <button type="button" data-interval="year" aria-pressed="true">Yearly <em data-save>save up to 25%</em></button>
            </div>
          </div>
          <p class="currency-note" data-currency-note>Prices in US dollars.</p>
          <div class="plan-grid">
${PLAN_CARDS.map(
  (plan) => `            <article class="plan-card${plan.id === "pro" ? " popular" : ""}" data-plan="${plan.id}">
              ${plan.id === "pro" ? '<p class="plan-flag" data-flag>Recommended</p>' : ""}
              <h2 data-name>${plan.name}</h2>
              <p class="plan-for">${plan.for}</p>
              <p class="plan-price">${
                plan.price
                  ? plan.price.startsWith("<") ? plan.price : `<b>${plan.price}</b>`
                  : `<b data-amount>${money(PRICES[plan.id].intl.year, "intl")}</b><span data-unit>a month${plan.per ? `, ${plan.per}` : ""}, billed yearly</span>`
              }</p>
              <p class="plan-words" data-words>${plan.words}</p>
              <ul>${plan.points.map((point) => `<li>${point}</li>`).join("")}</ul>
              <a class="btn ${plan.id === "pro" ? "cream" : "ink"}" href="${plan.cta[1]}" data-cta>${plan.cta[0]}</a>
              ${plan.note ? `<p class="plan-note">${plan.note}</p>` : ""}
            </article>`,
).join("\n")}
          </div>
          <p class="fineprint center"><a href="/download/">Download the app</a> to start. You choose a plan inside it, under Settings, and can cancel any time.</p>
        </div>
      </section>

      <section class="paper tight compare-wrap">
        <div class="wrap">
          <p class="kicker reveal">Side by side</p>
          <h2 class="reveal">Every plan, every feature</h2>
          <div class="compare-scroll">
            <table class="compare">
              <thead><tr><th scope="col"><span class="visually-hidden">Feature</span></th>${PLAN_CARDS.map((plan) => `<th scope="col" data-plan-head="${plan.id}">${plan.name}</th>`).join("")}</tr></thead>
              ${COMPARE.map(
                ([section, rows]) => `<tbody><tr class="compare-section"><th scope="rowgroup" colspan="5">${section}</th></tr>${rows
                  .map(([label, ...cells]) => `<tr><th scope="row">${label}</th>${cells.map((v) => `<td>${tick(v)}</td>`).join("")}</tr>`)
                  .join("")}</tbody>`,
              ).join("")}
            </table>
          </div>
        </div>
      </section>

      <section class="paper tight" style="padding-top: 0">
        <div class="wrap">
          <p class="kicker reveal">Questions</p>
          <h2 class="reveal">About plans and paying</h2>
          ${faqList(PRICING_FAQ)}
        </div>
      </section>`,
});

/** A small page in the look of /signed-in/: a title, a line, and a note under a rule. */
function SIGNED_IN_SHELL(title, h1, body, note) {
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="robots" content="noindex, nofollow" />
    <title>${title}</title>
    <link rel="icon" href="/favicon.ico?v=2" />
    <style>
      body{margin:0;min-height:100vh;display:grid;place-items:center;background:#161412;color:#f2e8c8;font:16px/1.55 -apple-system,BlinkMacSystemFont,"Segoe UI",system-ui,sans-serif}
      main{width:min(440px,calc(100vw - 48px))}
      .brand{display:flex;align-items:center;gap:10px;font-weight:600;font-size:17px;margin-bottom:34px;color:#f2e8c8;text-decoration:none}
      .brand img{width:28px;height:28px;border-radius:7px}
      .rule{width:44px;height:3px;border-radius:2px;background:#6fa6f0;margin-bottom:22px}
      h1{font-size:30px;letter-spacing:-.02em;margin:0 0 10px}
      p{margin:0;color:rgba(242,232,200,.68)}
      .small{font-size:14px;margin-top:24px;padding-top:18px;border-top:1px solid rgba(242,232,200,.09)}
    </style>
  </head>
  <body>
    <main>
      <a class="brand" href="/"><img src="/assets/img/icon-256.png" alt="" />SUBXVoice</a>
      <div class="rule"></div>
      <h1>${h1}</h1>
      <p>${body}</p>
      <p class="small">${note}</p>
    </main>
  </body>
</html>
`;
}

// Where the browser lands after paying (BILLING_RETURN_URL on the server). Not for search.
const BILLING_DONE = SIGNED_IN_SHELL("Thank you - SUBXVoice", "Thank you", "Your plan is ready. Go back to SUBXVoice: it updates within a few seconds. You can close this tab.", "Your receipt is on its way by email. Manage or cancel your plan any time in SUBXVoice, under Settings.");

// ---- Write -----------------------------------------------------------------------------------

const PAGES = [
  ["/", home, "1.0"],
  ["/download/", download, "0.9"],
  ["/mac/", mac, "0.9"],
  ["/windows/", windows, "0.9"],
  ["/hinglish/", hinglish, "0.8"],
  ["/languages/", languages, "0.7"],
  ["/pricing/", pricing, "0.8"],
  ["/feedback/", feedback, "0.4"],
  ["/privacy/", privacy, "0.3"],
  ["/terms/", terms, "0.3"],
];

for (const [path, html] of PAGES) {
  const file = join(root, "site", path, "index.html");
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, html);
}

// Where the Mac app sends the browser after Google sign-in (it used to answer from
// http://localhost:47821/callback?code=…, which people should not have to look at). Not a page for
// search: noindex, out of the sitemap and robots.txt. "?r=linking" and "?r=failed" pick the message;
// the address is cleaned to /signed-in/ right away.
const SIGNED_IN = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="robots" content="noindex, nofollow" />
    <title>Signed in - SUBXVoice</title>
    <link rel="icon" href="/favicon.ico?v=2" />
    <style>
      body{margin:0;min-height:100vh;display:grid;place-items:center;background:#161412;color:#f2e8c8;font:16px/1.55 -apple-system,BlinkMacSystemFont,"Segoe UI",system-ui,sans-serif}
      main{width:min(440px,calc(100vw - 48px))}
      .brand{display:flex;align-items:center;gap:10px;font-weight:600;font-size:17px;margin-bottom:34px;color:#f2e8c8;text-decoration:none}
      .brand img{width:28px;height:28px;border-radius:7px}
      .rule{width:44px;height:3px;border-radius:2px;background:#6fa6f0;margin-bottom:22px}
      h1{font-size:30px;letter-spacing:-.02em;margin:0 0 10px}
      p{margin:0;color:rgba(242,232,200,.68)}
      .small{font-size:14px;margin-top:24px;padding-top:18px;border-top:1px solid rgba(242,232,200,.09)}
    </style>
  </head>
  <body>
    <main>
      <a class="brand" href="/"><img src="/assets/img/icon-256.png" alt="" />SUBXVoice</a>
      <div class="rule"></div>
      <h1 id="title">You're signed in</h1>
      <p id="body">Go back to SUBXVoice. You can close this tab.</p>
      <p class="small" id="note">Not the right account? In SUBXVoice, sign out, then continue with Google again and pick another.</p>
    </main>
    <script>
      var r = new URLSearchParams(location.search).get("r");
      var text = {
        linking: ["Almost there", "Your Google account is now linked. Finishing in a new tab...", ""],
        failed: ["Sign-in didn't finish", "Go back to SUBXVoice and try again.", ""],
      }[r];
      if (text) {
        document.getElementById("title").textContent = text[0];
        document.getElementById("body").textContent = text[1];
        document.getElementById("note").remove();
      }
      history.replaceState(null, "", "/signed-in/");
    </script>
  </body>
</html>
`;
mkdirSync(join(root, "site/signed-in"), { recursive: true });
writeFileSync(join(root, "site/signed-in/index.html"), SIGNED_IN);
// A short review for the people we show SUBXVoice to (the QR on the deck's last slide, 2026-12-01):
// should we take it further, should it get cloud credits to grow, would they use it, and their name.
// Not a page for search: noindex, out of the sitemap. Answers go to the same /public/feedback as
// the feedback page, so they land unpublished in the admin dashboard; the choices are written into
// the text, which keeps the server's contract as it is.
const choice = (name, options) =>
  `<div class="opts">${options
    .map((o, i) => `<input type="radio" name="${name}" id="${name}-${i}" value="${o}" required /><label for="${name}-${i}">${o}</label>`)
    .join("")}</div>`;
const REVIEW = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="robots" content="noindex, nofollow" />
    <title>Your take on SUBXVoice</title>
    <meta name="description" content="Four quick questions about SUBXVoice: should we take it further, and should it get cloud credits to grow." />
    <link rel="icon" href="/favicon.ico?v=2" />
    <meta name="theme-color" content="#161412" />
    <style>
      :root{--bg:#161412;--ink:#f3efe6;--soft:rgba(243,239,230,.68);--line:rgba(243,239,230,.14);--blue:#6fa6f0;--deep:#1d5aae;--field:#201d1a}
      *{box-sizing:border-box}
      body{margin:0;background:var(--bg);color:var(--ink);font:17px/1.5 -apple-system,BlinkMacSystemFont,"Segoe UI",system-ui,sans-serif}
      main{width:min(560px,calc(100vw - 32px));margin:0 auto;padding:32px 0 56px}
      .brand{display:flex;align-items:center;gap:10px;font-weight:600;color:var(--ink);text-decoration:none;margin-bottom:28px}
      .brand img{width:28px;height:28px;border-radius:7px}
      h1{font-size:30px;line-height:1.15;letter-spacing:-.02em;margin:0 0 8px}
      .lede{color:var(--soft);margin:0 0 28px}
      form{display:grid;gap:26px}
      fieldset{border:0;margin:0;padding:0;min-width:0}
      legend,.field>span{display:block;font-weight:600;margin-bottom:10px}
      .opts{display:flex;flex-wrap:wrap;gap:8px}
      .opts input,.stars input{position:absolute;opacity:0;pointer-events:none}
      .opts label{padding:10px 16px;border:1px solid var(--line);border-radius:999px;cursor:pointer;background:var(--field)}
      .opts input:checked+label{background:var(--deep);border-color:var(--deep)}
      .opts input:focus-visible+label,.stars input:focus-visible+label{outline:2px solid var(--blue);outline-offset:2px}
      .stars{display:flex;flex-direction:row-reverse;justify-content:flex-end;gap:6px}
      .stars label{cursor:pointer;width:44px;height:44px;display:grid;place-items:center}
      .stars svg{width:34px;height:34px;fill:none;stroke:var(--soft);stroke-width:1.5}
      .stars label:hover svg,.stars label:hover~label svg,.stars input:checked~label svg{fill:var(--blue);stroke:var(--blue)}
      .field{display:grid}
      .field em{font-style:normal;font-weight:400;color:var(--soft)}
      input[type=text],select,textarea{width:100%;font:inherit;color:var(--ink);background:var(--field);border:1px solid var(--line);border-radius:12px;padding:12px 14px}
      textarea{resize:vertical;min-height:84px}
      input[type=text]:focus-visible,select:focus-visible,textarea:focus-visible{outline:2px solid var(--blue);outline-offset:1px}
      .row{display:grid;grid-template-columns:1fr 1fr;gap:12px}
      @media(max-width:480px){.row{grid-template-columns:1fr}}
      .trap{position:absolute;left:-9999px}
      button{font:inherit;font-weight:600;color:#fff;background:var(--deep);border:0;border-radius:12px;padding:14px 20px;cursor:pointer}
      button:disabled{opacity:.6;cursor:default}
      .status{min-height:1.5em;margin:0;color:var(--soft)}
      .status.error{color:#f0a37a}
      .done h2{font-size:26px;margin:0 0 8px}
      .done p{color:var(--soft);margin:0 0 20px}
      .done a{color:var(--blue)}
      .visually-hidden{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}
    </style>
  </head>
  <body>
    <main>
      <a class="brand" href="/"><img src="/assets/img/icon-256.png" alt="" />SUBXVoice</a>
      <div data-review-form-wrap>
        <h1>Your take on SUBXVoice</h1>
        <p class="lede">Four quick questions, under a minute. Your answer comes straight to the team.</p>
        <form data-review-form novalidate>
          <fieldset><legend>Should we take SUBXVoice further?</legend>${choice("further", ["Yes, keep going", "Yes, with changes", "Not yet"])}</fieldset>
          <fieldset><legend>Should it get cloud credits or backing to grow?</legend>${choice("credits", ["Yes", "Maybe", "No"])}</fieldset>
          <fieldset><legend>Would you use it yourself?</legend>${choice("use", ["Yes", "Maybe", "No"])}</fieldset>
          <fieldset><legend>How good is the idea, overall?</legend>
            <div class="stars">${[5, 4, 3, 2, 1]
              .map((n) => `<input type="radio" name="rating" id="r-${n}" value="${n}" required /><label for="r-${n}" title="${n} of 5"><span class="visually-hidden">${n} of 5</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.6l2.9 6 6.6.8-4.9 4.5 1.3 6.5L12 17.2l-5.9 3.2 1.3-6.5L2.5 9.4l6.6-.8z"/></svg></label>`)
              .join("")}</div>
          </fieldset>
          <label class="field"><span>One thing to add or improve <em>(optional)</em></span><textarea name="note" maxlength="500" rows="3"></textarea></label>
          <div class="row">
            <label class="field"><span>Your name</span><input type="text" name="name" maxlength="60" autocomplete="name" required /></label>
            <label class="field"><span>You are <em>(optional)</em></span>
              <select name="role"><option value="">Choose</option><option>A teacher or mentor</option><option>A student</option><option>A working professional</option><option>An investor</option><option>Other</option></select>
            </label>
          </div>
          <label class="trap" aria-hidden="true">Leave this empty <input type="text" name="website" tabindex="-1" autocomplete="off" /></label>
          <button type="submit">Send my review</button>
          <p class="status" role="status" data-review-status></p>
        </form>
      </div>
      <div class="done" data-review-done hidden>
        <h2 data-review-thanks>Thank you</h2>
        <p>Your answer helps us decide what SUBXVoice does next.</p>
        <a href="/">See SUBXVoice</a>
      </div>
    </main>
    <script type="module" src="/assets/review.js"></script>
  </body>
</html>
`;
mkdirSync(join(root, "site/review"), { recursive: true });
writeFileSync(join(root, "site/review/index.html"), REVIEW);
mkdirSync(join(root, "site/billing/done"), { recursive: true });
writeFileSync(join(root, "site/billing/done/index.html"), BILLING_DONE);

writeFileSync(
  join(root, "site/sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${PAGES.map(([path, , priority]) => `  <url><loc>${SITE}${path}</loc><lastmod>${UPDATED}</lastmod><priority>${priority}</priority></url>`).join("\n")}
</urlset>
`,
);

// Search engines and AI answer engines alike may read every page; the email images are not pages.
writeFileSync(
  join(root, "site/robots.txt"),
  `User-agent: *
Allow: /
Disallow: /email/
Disallow: /signed-in/
Disallow: /billing/

Sitemap: ${SITE}/sitemap.xml
`,
);

// A plain summary for AI assistants that read llms.txt; the pages say the same at greater length.
writeFileSync(
  join(root, "site/llms.txt"),
  `# SUBXVoice

> Voice typing for Mac and Windows. Hold one key, speak in any of 60 languages, and clean, ready-to-send text appears at your cursor in any app. Free to start.

- Works in any app with a text field: email, chat, documents, the browser, code editors.
- Removes fillers, repeats and false starts; adds punctuation and lists; keeps your last change of mind.
- 60 languages, more than one in the same sentence. Hinglish: Hindi and English written in English letters.
- Learns names and words from your corrections; a writing style for each kind of app.
- On Mac (macOS 15+ for notes): meeting notes of any call with no bot joining (who said what, decisions, next steps, in English, shaped by the kind of meeting), questions answered about a meeting, What did I miss? while it runs, export to PDF, Word or Markdown; a day view of Google and Mac calendars with meetings found in Gmail and a running-late note; snippets; a teleprompter by the camera.
- Recordings, history and meeting notes stay on the user's computer; the server does not keep what was said.
- Mac: macOS 14 or later, Apple silicon or Intel. Windows: Windows 10 and 11.

## Pages

- [Home](${SITE}/): what it does and how
- [Download](${SITE}/download/): installers and the install guide
- [SUBXVoice for Mac](${SITE}/mac/)
- [SUBXVoice for Windows](${SITE}/windows/)
- [Hinglish voice typing](${SITE}/hinglish/)
- [All 60 languages](${SITE}/languages/)
- [Privacy policy](${SITE}/privacy/)
- [Terms of service](${SITE}/terms/)

Contact: support@subxvoice.app
`,
);

console.log(`built ${PAGES.length} pages, sitemap.xml, robots.txt, llms.txt`);
