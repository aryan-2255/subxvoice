# SEO audit: subxvoice.app (2026-11-19)

Run with the claude-seo skill's tools (page_checks, transport_check, agentic_check, preload_check,
sitemap_discovery, indexnow_submit) plus a throttled Chrome measurement. Business type: SaaS /
desktop app (voice typing for Mac and Windows). 8 pages.

## Score: 88 / 100

| Category | Weight | Score | Notes |
|---|---|---|---|
| Technical SEO | 22% | 95 | HTTPS (TLS 1.3, cert to 2027-06), one-hop http→https, www now 301s to the apex, sitemap valid, robots.txt open, 404s are real 404s, all security headers. |
| Content quality | 23% | 70 | Clear and specific, but the site is new: no About page (who makes it), no guides or blog, no reviews or usage numbers yet. |
| On-page SEO | 20% | 100 | Every page: 0 issues of 47 checks (titles, descriptions, headings, canonicals, length). |
| Schema | 10% | 90 | Organization, WebSite, SoftwareApplication, FAQPage, BreadcrumbList; all valid JSON-LD. No reviews/ratings (none to show yet). |
| Performance | 10% | 92 | Phone on slow 4G with 4× CPU: LCP 2.0 s, CLS 0, 115 KB. Desktop: LCP 0.34 s. PageSpeed field data needs a Google API key. |
| AI search readiness | 10% | 85 | llms.txt, FAQ answers in plain sentences, open robots.txt. Optional: Content-Signal in robots.txt, Markdown copies. |
| Images | 5% | 90 | 1200×630 share image; the hero is a canvas, so there are few images to optimise. |

## Fixed during the audit
- `www.subxvoice.app` served a second copy of the site; it now redirects (301) to `subxvoice.app`.
- IndexNow key published; all 8 pages submitted (Bing, Yandex, Amazon, Naver, Seznam, Yep).
- Earlier the same day: titles and descriptions to length, heading order, thin pages filled,
  security headers, share image, sitemap, robots.txt, llms.txt, structured data.

## Not measured
- Google field data (CrUX) and Search Console data: no Google API key is configured for the skill.
- Backlinks: a new domain has none yet.
