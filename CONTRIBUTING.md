# Contributing

The most valuable contribution is **review**, not code. Medical wording has to be right.

## Reviewing or adding phrases

All text lives in `site/data/phrases.json`. A phrase looks like this:

```json
{ "id": "md-bp", "cat": "medicine", "who": "patient",
  "ko": "혈압약을 먹고 있어요.",
  "en": "I take blood pressure medicine.",
  "rom": "hyeorabyageul meokgo isseoyo." }
```

- `who` is `patient` (the patient says it, staff read the English) or `staff` (staff say it, the patient reads the Korean).
- `rom` is Revised Romanization **of how it is pronounced** (for example 같이 is "gachi", not "gat-i").
- Use polite speech (해요체 or 합쇼체). Older adults should never get casual 반말 forms.
- Keep sentences short. One idea per sentence.
- Do not machine-translate. Every entry should be checked by a fluent Korean speaker, and clinical items by someone with medical interpreting experience. See `docs/REVIEW.md`.

## Code

```bash
npm test      # data checks + unit tests, no dependencies to install
npm start     # serves ./site at http://localhost:8080
```

Pull requests should keep the tests passing. If you change a file listed in `ASSETS` in `site/sw.js`, bump the `CACHE` name there so installed copies update.

## Accessibility rules for the UI

- Minimum body size 20px, three text-size steps, no information carried by color alone.
- Every control is a real `<button>`, `<input>` or `<label>`, with a visible focus ring.
- Every label is bilingual (Korean first).
