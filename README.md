# 같이 Gachi Care

A free, offline-capable Korean-English phrasebook for **medical appointments**, designed for older adults who are more comfortable in Korean. 같이 (*gachi*) means "together".

| Phrases | Show to staff | My card |
|---|---|---|
| ![Phrases](docs/screenshots/phrases.png) | ![Show to staff](docs/screenshots/show-to-staff.png) | ![My card](docs/screenshots/my-card.png) |

## Why this exists

<!-- Write this section in your own words: who inspired the project, what you saw, what you wanted to fix. -->

Many older Korean-speaking patients struggle at the doctor's office: they cannot follow quick English, they are not sure how to describe pain, and they do not remember their medicine names under stress. Gachi Care puts the most common appointment conversations in one large-print app.

## Features

- **Show to staff.** Tap any phrase to fill the screen with large English for the clinic staff, with the Korean underneath. When staff ask a question, the screen shows the Korean large for the patient.
- **Pain builder.** Choose where it hurts, since when, and how bad (1 to 10). The app builds a correct Korean and English sentence from reviewed parts. It fixes Korean grammar automatically, for example 머리**가** but 눈**이** (see `site/src/korean.js`).
- **My card.** A bilingual information sheet: allergies, conditions, medicines, insurance and emergency contact. It is stored only in the browser on that device, and it can be printed.
- **Emergency tab.** Eight short phrases, shown in high-contrast red.
- **Quick answers.** Yes, no, "I am not sure", "One moment, please".
- **Large type.** Three text sizes, 20px minimum, high contrast, dark mode, big tap targets.
- **Audio.** Uses the device's built-in text-to-speech (`ko-KR` and `en-US`) at a slower rate.
- **Search.** Works in Korean, English, or romanization.
- **Works offline** after the first visit (service worker), and can be added to the home screen.
- **Private.** No accounts, no analytics, no server. Nothing leaves the device.

## Important limits

- This is a **communication aid, not a medical interpreter.** In the U.S., many healthcare providers must offer a qualified interpreter at no cost, and patients can always ask for one. The app has a phrase for that.
- The phrase set is a **draft that still needs review** by a native Korean speaker and a medical interpreter. See [`docs/REVIEW.md`](docs/REVIEW.md). Please do not use it for real care until it has been reviewed.
- The emergency tab does not replace calling 911.
- Text-to-speech quality depends on the voices installed on the device.

## Run it

```bash
npm test     # 18 tests: data integrity, Korean particle logic, sentence builder
npm start    # http://localhost:8080
```

No build step and no dependencies. It is plain HTML, CSS and JavaScript (ES modules). Any static host works.

### Deploy on GitHub Pages

1. Push to GitHub on the `main` branch.
2. In **Settings > Pages**, set the source to **GitHub Actions**.
3. `.github/workflows/pages.yml` runs the tests and publishes `site/`.

## How it works

```
site/
  index.html, styles.css, app.js   UI and event handling
  sw.js, manifest.webmanifest      offline cache and installable app
  src/korean.js                    batchim detection and 이/가 particle logic
  src/sentence.js                  pain-sentence builder and search matching
  data/phrases.json                all phrases, body parts, lists (the content)
tests/                             node:test unit and data tests
docs/REVIEW.md                     translation review checklist
```

Design decisions:

- **No machine translation at runtime.** Medical text must be predictable, so every sentence is either a reviewed phrase or assembled from reviewed parts.
- **Content is data.** Translators can fix `phrases.json` without touching code, and the tests catch missing fields, wrong scripts, duplicate IDs and particle mismatches.
- **The speaker decides what is large.** Patient sentences show large English, staff sentences show large Korean, so the right person can read the screen.

## Roadmap

- [ ] Native-speaker and medical-interpreter review of all phrases
- [ ] More languages through the same data format (Chinese, Spanish, Vietnamese)
- [ ] Favorites and recent phrases
- [ ] Medication-label helper (dose and frequency builder)
- [ ] Printable one-page "visit summary" to bring home
- [ ] Voice input so staff can speak and the patient sees Korean text

## License

MIT. See [`LICENSE`](LICENSE).
