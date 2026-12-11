// What every page shares: the address, who we are, and the app as search engines should know it.
export const SITE = "https://subxvoice.app";

export const NAV: [string, string][] = [
  ["/#how", "How it works"],
  ["/#buddy", "Buddy"],
  ["/languages/", "Languages"],
  ["/pricing/", "Pricing"],
  ["/#faq", "FAQ"],
];

export const ORGANIZATION = {
  "@type": "Organization",
  "@id": `${SITE}/#organization`,
  name: "SUBXVoice",
  url: `${SITE}/`,
  logo: `${SITE}/img/favicon-192.png?v=2`,
  email: "support@subxvoice.app",
};

export const APP = {
  "@type": "SoftwareApplication",
  "@id": `${SITE}/#app`,
  name: "SUBXVoice",
  description:
    "Voice typing and an assistant in one app. Hold a key, speak in any of 60 languages, and clean, ready-to-send text appears at your cursor in any app. Hold the other and Buddy gets work done in your mail, calendar and 900+ apps.",
  applicationCategory: "BusinessApplication",
  applicationSubCategory: "Dictation and voice typing",
  operatingSystem: "macOS 14 or later, Windows 10, Windows 11",
  url: `${SITE}/`,
  downloadUrl: `${SITE}/download/`,
  offers: { "@type": "Offer", price: "0", priceCurrency: "USD", description: "Free to start" },
  publisher: { "@id": `${SITE}/#organization` },
  featureList: [
    "Voice typing in any app with a text field",
    "60 languages, and more than one in the same sentence",
    "Removes fillers, repeats and false starts",
    "Learns names and words from your corrections",
    "An assistant that works in mail, calendar and 900+ connected apps",
    "Recordings and history stay on your computer",
  ],
};

export const faqSchema = (items: [string, string][]) => ({
  "@type": "FAQPage",
  mainEntity: items.map(([q, a]) => ({
    "@type": "Question",
    name: q,
    acceptedAnswer: { "@type": "Answer", text: a.replace(/<[^>]+>/g, "") },
  })),
});

export const crumbs = (trail: [string, string][]) => ({
  "@type": "BreadcrumbList",
  itemListElement: [["/", "Home"], ...trail].map(([path, name], i) => ({ "@type": "ListItem", position: i + 1, name, item: `${SITE}${path}` })),
});

export const API = "https://api.subxvoice.app";

/** Our launch page, where visitors can vote; the corner badge on every page links to it. */
export const LAUNCH = "https://www.producthunt.com/posts/subxvoice?utm_source=subxvoice.app&utm_medium=badge";
