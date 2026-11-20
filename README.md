# SUBXVoice website

The site at **https://subxvoice.app**: the home page, the privacy policy and the terms, with the
Mac and Windows downloads.

| Part | Repository |
|---|---|
| macOS app | [aryan-2255/subxvoice_mack](https://github.com/aryan-2255/subxvoice_mack) |
| Windows app | [voldemort9999/subxvoice_win](https://github.com/voldemort9999/subxvoice_win) |
| Server (API both apps share) | [aryan-2255/subxvoice_server](https://github.com/aryan-2255/subxvoice_server) |

## How it is built

Plain HTML, CSS and JavaScript in `site/`: no framework and no build step, so what is in the folder
is exactly what is served. The fonts and colours are the app's own (Funnel Display, Geist,
JetBrains Mono; soft black, cream, ultramarine). The hero is the app's launch stage, a field of
characters drawn on a canvas (`site/assets/stage.js`); the logo's motion is drawn from the same
numbers as the app (`MOTION` in the Mac app's `shared/mark.ts`).

```
site/
├── index.html          home
├── privacy/index.html  privacy policy  (subxvoice.app/privacy)
├── terms/index.html    terms           (subxvoice.app/terms)
├── 404.html
├── email/              for the sign-in emails: icon.png (the app icon, from brand/) and motion.gif (tools/build-email-art.mjs)
└── assets/             site.css, site.js, stage.js, fonts/, img/
```

Try it locally: `cd site && python3 -m http.server 4173`, then open http://127.0.0.1:4173.

## Deploying

Every push to `main` goes live by itself (`.github/workflows/deploy.yml`): GitHub Actions signs in
to AWS without stored keys (OIDC, role `subxvoice-website-deploy`) and publishes `site/` to the
Amplify app `subxvoice-website` in Mumbai. DNS for `subxvoice.app` is at name.com: the bare domain
and `www` point at Amplify, `api.` at the server and `auth.` at sign-in.

## Downloads

The buttons link to each app's latest GitHub release, so a new release needs no change here:

- Mac: `aryan-2255/subxvoice-releases` → `releases/latest/download/SUBXVoice-mac.dmg`
- Windows: `voldemort9999/subxvoice-releases` (the Windows app publishes its installers there) →
  `releases/latest/download/SUBXVoice-windows-setup.exe`

The file names must match `artifactName` in each app's `electron-builder.yml`.

## Before you change the privacy policy

It describes what the apps and the server really do (what is sent, what is kept, which providers
see it). Change it only together with the behaviour, and update its date.

## Pages are generated

Every page is built by `node tools/build-site.mjs` (one header, footer and SEO head for all of
them; sitemap.xml, robots.txt and llms.txt from the same list). Edit the words there, or the
privacy policy and terms in `tools/content/`, then run it. `node tools/build-share.mjs` renders the
share image (`site/assets/img/share.png`). Security headers live in `customHttp.yml` and are applied
to the Amplify app with the command at its top.

Two hosting rules are set on the Amplify app (`aws amplify update-app --custom-rules`), in this
order: `https://www.subxvoice.app` → `https://subxvoice.app` (301, so search engines see one site,
not two), then `/<*>` → `/404.html` (404) for anything else that does not exist.

## IndexNow

`site/9c7fa96a99343417cd8c57b22870ffd9.txt` is the site's IndexNow key (public by design: it proves the site is ours). After
changing pages, tell Bing and the other IndexNow engines:
`~/.claude/skills/seo/scripts/claude-seo run indexnow_submit.py --host subxvoice.app --key 9c7fa96a99343417cd8c57b22870ffd9 --key-location https://subxvoice.app/9c7fa96a99343417cd8c57b22870ffd9.txt --urls https://subxvoice.app/ …`
