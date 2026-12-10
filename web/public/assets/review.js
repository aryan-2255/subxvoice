// The review page (/review/, the QR on the deck's last slide). The answers travel as one text to
// /public/feedback, the same route as the feedback page, so they arrive unpublished for us to read.
const API = "https://api.subxvoice.app";
const form = document.querySelector("[data-review-form]");
const status = document.querySelector("[data-review-status]");
const button = form.querySelector("button[type=submit]");
const say = (text, kind = "") => {
  status.textContent = text;
  status.className = `status ${kind}`;
};

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const data = new FormData(form);
  const get = (key) => String(data.get(key) ?? "").trim();
  if (!get("further")) return say("Choose whether we should take it further.", "error");
  if (!get("credits")) return say("Choose whether it should get cloud credits.", "error");
  if (!get("use")) return say("Choose whether you would use it.", "error");
  const rating = Number(get("rating"));
  if (!rating) return say("Choose a rating from 1 to 5.", "error");
  const name = get("name");
  if (!name) return say("Add your name, so we know whose review it is.", "error");
  const text = [
    "Review from the presentation",
    `Take it further: ${get("further")}`,
    `Cloud credits or backing: ${get("credits")}`,
    `Would use it: ${get("use")}`,
    get("role") && `Role: ${get("role")}`,
    get("note") && `To add or improve: ${get("note")}`,
  ].filter(Boolean).join("\n");
  button.disabled = true;
  say("Sending...");
  try {
    const response = await fetch(`${API}/public/feedback`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ rating, text, name, platform: "", website: get("website") }),
    });
    const reply = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(reply.message || "That didn't go through. Try again in a moment.");
    document.querySelector("[data-review-thanks]").textContent = `Thank you, ${name.split(" ")[0]}`;
    document.querySelector("[data-review-form-wrap]").hidden = true;
    document.querySelector("[data-review-done]").hidden = false;
  } catch (error) {
    say(error instanceof Error && error.message ? error.message : "That didn't go through. Try again in a moment.", "error");
    button.disabled = false;
  }
});
