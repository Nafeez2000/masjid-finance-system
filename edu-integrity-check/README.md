# ClarityCheck

An AI-writing indicator built for individual teachers and professors — paste a
submission, get a statistical read on whether it looks AI-assisted, with the
reasoning shown alongside the score.

This lives in its own folder inside `masjid-finance-system` for now (see "Repo
status" below) and is a fully separate Node/Express app with its own
`package.json` and `node_modules`.

## Why this exists, and what it is not

This is **not** a tool for helping written work evade detection — it's the
opposite: a detector marketed to educators to help them think through whether
a submission looks AI-assisted. It intentionally:

- Shows its work (feature breakdown, flagged phrases) instead of a bare verdict.
- Displays a disclaimer on every result. Every published AI detector has a
  real false-positive rate, and false accusations have serious consequences
  for students — especially non-native English speakers, whose writing
  patterns are disproportionately flagged by most commercial detectors.
- Is framed as a conversation-starter for the teacher, not an automated
  disciplinary decision.

Keep that framing if you extend this — it's both an ethical requirement and
a real legal-liability consideration for anyone selling a product like this.

## How detection currently works (v0.1, heuristic-only)

There is no trained ML classifier yet — no labeled dataset and no model
hosting in this build. `lib/detector.js` combines five lightweight,
explainable statistical signals into a single 0-100 score:

| Signal | Rationale |
|---|---|
| **Burstiness** (sentence-length variation) | Human prose varies sentence length more than most LLM output. |
| **Segmented vocabulary diversity (TTR)** | Computed per 50-word chunk so it doesn't just track document length; lower diversity skews toward "AI-like". |
| **AI-tell phrase bank** (`lib/wordlists.js`) | Phrases over-represented in LLM output ("delve into", "it is important to note", "in the realm of", etc.), sourced from public stylometric writeups. |
| **Em dash frequency** | Widely reported as elevated in ChatGPT-style output relative to typical human prose. |
| **Repeated trigram ratio** | Catches formulaic/templated repetition. |

Each is normalized to 0–1 and combined with fixed weights (see
`analyzeText()` in `lib/detector.js`). This is intentionally simple and
**will produce false positives/negatives** — it's a starting point, not a
finished detector. Treat the weights as a first guess to tune once you have
real feedback from users, ideally against a labeled validation set.

### Realistic next step for accuracy

The credible way to improve this is a small trained classifier (logistic
regression or gradient-boosted trees over these same kinds of features, or
a fine-tuned perplexity model) trained on a labeled corpus of known-human
vs. known-AI text. That requires collecting/licensing labeled data — treat
the current heuristic scorer as v0, not the end state.

## Roadmap: plagiarism matching (phase 2)

Not implemented yet. Realistic scope for a solo build:

1. **Internal corpus matching** — every submission a teacher checks gets
   stored (with consent/ToS) and future submissions are compared against
   that growing internal set for exact/near-duplicate phrases (shingling +
   hashing, e.g. MinHash/SimHash over 5-gram shingles). This alone catches
   students reusing old papers or each other's work — the most common case
   for an individual teacher.
2. **Web matching via search API** — for open-web matches, query a search
   API (Bing Search API or similar) with distinctive extracted phrases and
   check for verbatim overlap. This is meaningfully weaker than Turnitin's
   proprietary licensed corpus (which includes paywalled academic papers,
   past institutional submissions, etc.) — be upfront about that gap with
   customers rather than implying Turnitin-equivalent coverage.
3. Do **not** attempt to replicate a full web-scale crawl/index solo — that's
   the part of Turnitin's moat that isn't realistically reproducible without
   significant capital.

## Running locally

```bash
cd edu-integrity-check
npm install
npm start
# open http://localhost:4100
```

## Project structure

```
edu-integrity-check/
  server.js            Express app: static file serving + POST /api/analyze
  lib/detector.js       Scoring engine
  lib/wordlists.js      AI-tell phrase/word bank
  public/                Landing page, analyzer UI, pricing page
  test/detector.test.js  Basic sanity tests for the scorer
```

## Business notes

- Target customer per current scope: **individual teachers/professors**,
  self-serve, no institutional procurement needed for v1.
- Suggested pricing tiers are stubbed in `public/pricing.html` (free tier +
  $9/mo educator tier + custom department tier) — checkout currently routes
  to `mailto:`, not real billing. Wiring up Stripe Checkout/Billing is the
  next concrete step once you want to take payment.
- No user accounts/auth yet — add before launching publicly, since this
  currently exposes a public unauthenticated `/api/analyze` endpoint that
  should at minimum be rate-limited.

## Repo status

This currently lives inside `masjid-finance-system` as a sibling top-level
folder, separate from the mosque finance app (different `package.json`,
different `node_modules`). It's unrelated in domain — split it into its own
repository whenever convenient; nothing here depends on the finance app.
