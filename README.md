# WhyWrong

**The tutor that diagnoses *why* an answer is wrong — not just that it is.**

Most quiz software treats a wrong answer as a dead end: red X, correct answer, next question. But wrong answers are not random. `1/2 + 1/3 = 2/5` and `1/2 + 1/3 = 1/6` are *different misunderstandings* that need *different teaching*. WhyWrong is built on that insight: every wrong option in its question bank is engineered to expose one specific, named misconception, and the app responds with a diagnosis, a targeted 60-second micro-lesson, and a follow-up check.

Built for **ConstructEd 2026** (Devpost), thematic track **Understand and Diagnose**.

## Try it

- Live demo: https://fahrezigalib-hue.github.io/whywrong/
- Or just open `index.html` in any browser. No build step, no server, no account, no network — it works fully offline.

## Features

- **Diagnostic question bank** — 24 questions across fractions, percentages, exponents, and algebra (6 per concept). Each of the 72 wrong options maps to one of 16 named misconceptions (e.g. *adds denominators*, *distributes exponent over a sum*, *uses the wrong base for percent change*, *moves a term without changing its sign*), each with a plain-language explanation of the faulty reasoning.
- **Diagnosis, not just marking** — after answering, the student sees the named misconception, why their specific answer reveals it, the correct answer, and a **micro-lesson card** (concept, worked example) ending in a **follow-up check question** that verifies the fix landed.
- **Adaptive sequencing** — the first 8 questions sweep every concept twice; after that, each next question targets the student's weakest concept (lowest mastery, ties broken by misconception frequency).
- **Misconception profile dashboard** — per-concept mastery bars, every misconception found with counts and explanations, and an **SVG concept map** (prerequisite graph: fractions → percentages, fractions + exponents → algebra) with nodes colored by mastery.
- **Teacher summary export** — one click copies a plain-text report naming exact misconceptions to reteach, mastery per concept, micro-lesson check results, and the recommended next focus. Paste it into a gradebook, email, or lesson plan.
- **Private by design** — progress persists in `localStorage` only. Nothing leaves the browser; there is no backend, no tracking, no external assets, fonts, or images.
- **Accessible & responsive** — semantic landmarks, skip link, ARIA progress bars and live status regions, visible focus, full keyboard operation, layout adapts from phone to desktop.

Demo/sample views (seeded data, does not overwrite real progress): append `?view=dashboard&demo=1` or `?view=result&demo=1`.

## How it works

| File | Role |
|---|---|
| `index.html` | Page shell and landmarks |
| `style.css` | All styling (system font stack, no external assets) |
| `logic.js` | Pure diagnostic engine: concepts, misconceptions, question bank, adaptive selection, mastery, profile, teacher summary. No DOM; runs in browser and Node via a `module.exports` guard |
| `app.js` | Vanilla-JS UI: home, diagnostic session, diagnosis result, dashboard/concept map |
| `tests/logic.test.js` | Plain-Node test suite (no framework) |

The diagnostic model is deliberately transparent and rule-based — a teacher can read `logic.js` and audit exactly why the app reached each diagnosis. There is no black box between a student's answer and the feedback they receive.

## Run the tests

```sh
node tests/logic.test.js
```

17 tests cover bank integrity (24+ questions, 6+ per concept, exactly one correct option each, every wrong option mapped to a misconception with lesson + check), diagnosis correctness, mastery math, misconception profiling, adaptive sweep-then-target-weakest sequencing, teacher summary content, and state serialization.

## Evaluation plan (summary)

Success is measured by misconception recurrence, not raw score: (1) follow-up check pass rate after each micro-lesson (target ≥ 70% first attempt); (2) reduction in repeat occurrences of the same misconception within a session (target ≥ 50% drop from first to second half); (3) teacher usefulness — can a teacher name the reteach topic from the exported summary in under 60 seconds (target ≥ 4/5 usefulness rating). Full plan in `DEVPOST-DRAFT.md`.

## Roadmap

- Expand the bank (decimals, integers, geometry, word problems) with misconceptions sourced from classroom error analysis.
- Spaced re-checks: resurface a misconception days later to test retention, not just immediate repair.
- Teacher mode: aggregate anonymized class profiles to plan whole-class reteaching.
- Localization (Bahasa Indonesia first) and printable diagnosis worksheets for low-connectivity classrooms.

## AI disclosure

Built by solo student Fahrezi Galib (Indonesia) with the Muse AI coding agent, as explicitly permitted by the ConstructEd 2026 rules (disclosure encouraged, no score effect). The concept, misconception taxonomy, and evaluation plan were directed and reviewed by the author; code and copy were generated with AI assistance and verified by the included test suite.

## License

MIT — see `LICENSE`.
