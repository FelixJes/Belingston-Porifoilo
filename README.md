# Belingston-Porifoilo

Static portfolio site, hosted on Firebase (`felixportfolio-438d8`). There is no build step.

| File | What it does |
| --- | --- |
| `public/index.html` | Content and base styles |
| `public/js/motion.js`, `public/css/motion.css` | Smooth scroll, loader, scroll animation |
| `public/js/scene.js` | Glowing background scene |
| `public/css/glass.css` | Glass cards, header, and the Highlights, Demo and Process sections |
| `public/js/interact.js` | SMAAKER demo, reminder queue, project filter, pointer effects |
| `public/js/guide.js`, `public/css/guide.css` | Iniyal, the guide bubble, and the guided tour |
| `public/js/guide-body.js` | How Iniyal jumps, sits on things and gets thrown |
| `public/js/guide-lines.js` | Everything Iniyal says. `steps` lists what she jumps to, and on which phrase |
| `public/audio/` | Her recorded voice. After editing a line, re-record it with `scripts/make-voice.py` |
| `public/vendor/` | Lenis 1.3.32 and GSAP 3.15.1. Files are cached for a year, so rename them when updating |

Run it locally with `firebase serve --only hosting`, and check it with `node scripts/check-site.mjs`.

## Deployment

`.github/workflows/deploy.yml` checks every pull request to `main`, and deploys every push to `main`.

It needs one repository secret, `FIREBASE_SERVICE_ACCOUNT_FELIXPORTFOLIO_438D8`. To create it, run:

    firebase init hosting:github

Enter `FelixJes/Belingston-Porifoilo` as the repository, and answer **No** to both the build script and the automatic deployment on merge, because `deploy.yml` already does that.
The command also adds a `firebase-hosting-pull-request.yml` workflow. Keep it for a preview link on each pull request, or delete it.
