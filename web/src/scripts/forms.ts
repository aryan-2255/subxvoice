// The two forms that talk to our server: asking for a download (and opening one with a personal
// invite link), and sending feedback. Downloads are invite only since 2026-12-10: the installers'
// addresses are never in the page; a link from us (?invite=…) is checked by the server, which
// answers with them.
import { API } from "../data/site";

const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
const $ = <T extends Element = HTMLElement>(s: string, root: ParentNode = document) => root.querySelector<T>(s);

function speaker(form: HTMLFormElement) {
  const status = $("[data-status]", form)!;
  return (text: string, kind = "") => {
    status.textContent = text;
    status.className = `status ${kind}`;
  };
}

async function send(path: string, body: object) {
  const response = await fetch(`${API}${path}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  const reply = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(reply.message || "That didn't go through. Try again in a moment.");
}

const failed = (e: unknown) => (e instanceof Error && e.message ? e.message : "That didn't go through. Try again in a moment.");

export function startRequest() {
  const form = $<HTMLFormElement>("[data-request]");
  if (!form) return;
  const say = speaker(form);
  const button = $<HTMLButtonElement>("button[type=submit]", form)!;
  const platform = $<HTMLSelectElement>("select[name=platform]", form)!;
  const choices = [...document.querySelectorAll<HTMLAnchorElement>("[data-os]")];
  const mine = /Windows/i.test(navigator.userAgent) ? "windows" : /Mac/i.test(navigator.userAgent) ? "mac" : "";
  if (mine) platform.value = mine;
  for (const c of choices) {
    c.classList.toggle("mine", c.dataset.os === mine);
    c.addEventListener("click", (event) => {
      if (c.dataset.unlocked) return;
      event.preventDefault();
      platform.value = c.dataset.os!;
      form.scrollIntoView({ behavior: still ? "auto" : "smooth", block: "center" });
      $<HTMLInputElement>("input[name=email]", form)!.focus({ preventScroll: true });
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
      await send("/public/download-request", { email, name: String(data.get("name") ?? ""), platform: String(data.get("platform") ?? ""), website: String(data.get("website") ?? "") });
      form.reset();
      say("Thanks, you're on the list. We'll email your download link as soon as you're in.", "ok");
    } catch (e) {
      say(failed(e), "error");
    } finally {
      button.disabled = false;
    }
  });

  const invite = new URLSearchParams(location.search).get("invite");
  if (!invite || !/^[A-Za-z0-9_-]{16,64}$/.test(invite)) return;
  fetch(`${API}/public/download-invite?token=${encodeURIComponent(invite)}`)
    .then((r) => (r.ok ? r.json() : null))
    .then((reply) => {
      if (!reply?.installers) return say("This link isn't active. Ask for access below and we'll send a new one.", "error");
      for (const c of choices) {
        const href = reply.installers[c.dataset.os!];
        if (!href) continue;
        c.href = href;
        c.dataset.unlocked = "1";
        $("[data-go]", c)!.textContent = "Download";
      }
      form.hidden = true;
      $("[data-invite-lede]")!.textContent = "You're in. Pick your computer to download.";
      $("[data-invite-after]")!.hidden = false;
    })
    .catch(() => say("We couldn't check your link. Refresh the page to try again.", "error"));
}

export function startFeedback() {
  const form = $<HTMLFormElement>("[data-feedback]");
  if (!form) return;
  const say = speaker(form);
  const button = $<HTMLButtonElement>("button[type=submit]", form)!;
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
      await send("/public/feedback", { rating, text, name: String(data.get("name") ?? ""), platform: String(data.get("platform") ?? ""), website: String(data.get("website") ?? "") });
      form.reset();
      say("Thank you. We read every message, and the ones we approve appear on this site.", "ok");
    } catch (e) {
      say(failed(e), "error");
    } finally {
      button.disabled = false;
    }
  });
}
