// Pricing: monthly or yearly, in the visitor's own currency. The page is built with the starting
// dollar prices; the live ones come from our server, which also picks the currency from where the
// visitor is (rupees in India, dollars elsewhere). There is no switch: the price shown is the
// price charged. Amounts stay hidden until the server answers so no currency flashes into another;
// if it never answers, the dollar prices show.
import { API } from "../data/site";
import { PRICES } from "../data/pages";

type Live = { currency: string; plans: { id: string; name?: string; unlimited?: boolean; price?: { month: number; year: number } }[]; popular?: string; trial?: { days: number; plan: string } };

export function startPricing() {
  const root = document.querySelector<HTMLElement>("[data-pricing]");
  if (!root) return;
  const $$ = (s: string, r: ParentNode = root) => [...r.querySelectorAll<HTMLElement>(s)];
  let interval: "month" | "year" = "year";
  let data: Live = { currency: "USD", plans: [{ id: "pro", price: PRICES.pro }, { id: "power", price: PRICES.power }] };
  const money = (n: number, c: string) => (c === "INR" ? `₹${n.toLocaleString("en-IN")}` : `$${n.toLocaleString("en-US")}`);
  // Only whether a plan has a limit: how many free words there are is never shown.
  const words = (p: Live["plans"][0]) => (p.unlimited ? (p.id === "power" ? "Unlimited words, per person" : "Unlimited words") : "Free words every week");

  const draw = () => {
    const { currency } = data;
    for (const b of $$("[data-interval]")) b.setAttribute("aria-pressed", String(b.dataset.interval === interval));
    let best = 0;
    for (const plan of data.plans) {
      const card = root.querySelector<HTMLElement>(`[data-plan="${plan.id}"]`);
      if (!card) continue;
      if (plan.name) {
        card.querySelector("[data-name]")!.textContent = plan.name;
        const head = document.querySelector(`[data-plan-head="${plan.id}"]`);
        if (head) head.textContent = plan.name;
      }
      if (plan.unlimited !== undefined) card.querySelector("[data-words]")!.textContent = words(plan);
      const p = plan.price;
      if (!p) continue;
      const per = plan.id === "power" ? ", per person" : "";
      card.querySelector("[data-amount]")!.textContent = money(p[interval], currency);
      card.querySelector("[data-unit]")!.textContent = interval === "year" ? `a month${per}, billed yearly (${money(p.year * 12, currency)})` : `a month${per}`;
      if (p.month > 0) best = Math.max(best, Math.round((1 - p.year / p.month) * 100));
    }
    for (const z of $$("[data-zero]")) z.textContent = money(0, currency);
    const note = root.querySelector("[data-currency]");
    if (note) note.textContent = currency === "INR" ? "Prices in Indian rupees." : "Prices in US dollars.";
    const save = root.querySelector("[data-save]");
    if (save) save.textContent = best > 0 ? `save up to ${best}%` : "";
  };

  for (const b of $$("[data-interval]")) b.addEventListener("click", () => { interval = b.dataset.interval as "month" | "year"; draw(); });
  draw();
  const ready = () => root.classList.add("priced");
  const fallback = setTimeout(ready, 1500);
  fetch(`${API}/public/pricing`)
    .then((r) => (r.ok ? r.json() : null))
    .then((live: Live | null) => {
      if (!live || !Array.isArray(live.plans)) return;
      data = live;
      const trialName = live.trial ? (live.plans.find((p) => p.id === live.trial!.plan)?.name ?? "") : "";
      for (const el of document.querySelectorAll<HTMLElement>("[data-trial], [data-cta]")) {
        // A trial of 0 days means no trial: the button simply downloads.
        el.textContent = live.trial && live.trial.days > 0
          ? el.textContent!.replace("14 days of Plus", `${live.trial.days} days of ${trialName}`).replace("Start 14 days free", `Start ${live.trial.days} days free`)
          : el.matches("[data-trial]")
            ? "Start on Free, then pick the plan that fits how much you write."
            : el.textContent!.replace("Start 14 days free", "Download free");
      }
      for (const card of $$("[data-plan]")) card.classList.toggle("popular", card.dataset.plan === live.popular);
      draw();
    })
    .catch(() => {})
    .finally(() => { clearTimeout(fallback); ready(); });
}
