# Action plan: subxvoice.app

## Now (owner: Aryan, needs his Google/Microsoft login)
1. Search Console, Domain property `subxvoice.app` (DNS verification is already in place).
   Sitemaps → `https://subxvoice.app/sitemap.xml` (the full address: a Domain property rejects
   `sitemap.xml` alone). URL Inspection → Request indexing for /, /mac/, /windows/, /hinglish/, /download/.
2. Bing Webmaster Tools → Import from Google Search Console.
3. Google Auth Platform → Audience → Publishing status must be "In production".

## Next 2 weeks (High)
- An About page: who makes SUBXVoice, where, and how to reach them (trust signals; needs real facts).
- 3–4 guides people search for: "How to type in Hinglish on a Mac", "Voice typing in Hindi on
  Windows", "Speak instead of type: how much faster is it", "Voice typing in Tamil/Bengali/…".
- Launch listings for first links: Product Hunt, AlternativeTo, There's An AI For That, Indie Hackers.

## Month 2 (Medium)
- Privacy-friendly analytics (Cloudflare Web Analytics or Plausible); the CSP must allow it.
- Apple Developer ID: removes the install warning, which costs downloads.
- Optional AI signals: Content-Signal line in robots.txt.

## Ongoing
- One guide a month; resubmit changed pages with IndexNow (command in the README).
- Re-run `page_checks.py` on every page after edits; keep 0 issues.
