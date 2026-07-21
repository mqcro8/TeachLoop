# TeachLoop

*Every wrong answer has a specific shape. TeachLoop finds it — and turns that one insight into a sharper next question, a class-wide reteach plan, and a plain-language update for home, automatically.*

## Why this exists

School feedback is usually one-size-fits-all: a grade, a checkmark, "review chapter 4." That fails two kinds of students in exactly the same way — the ones quietly stuck on one specific misunderstanding who need more than a generic note to catch back up, and the ones ready to go further than the class pace who get the same feedback as everyone else. Neither one just needs to know *that* they got something wrong. They need to know *what*, specifically, and *why*.

TeachLoop exists to close that gap. It gives a teacher — or a tutor, or a student working through material on their own — a way to generate that kind of specific, individual signal at the speed a generic comment used to take: not just marking an answer right or wrong, but diagnosing the actual misconception behind a wrong one, and turning that into the next question to ask, a reteach plan, and a note home that says something real.

It works the same way whether you're checking a class of thirty or checking your own understanding of something you're teaching yourself.

## What it does

1. Paste class material (or whatever you're studying) → generate a short formative quiz grounded in that material.
2. Enter a student's actual answer → get a specific misconception diagnosis, a jargon-free explanation, and one Socratic follow-up question that pushes their thinking without handing them the answer.
3. Repeat across a few students → aggregate the diagnoses into a class-wide reteach plan: the misconceptions worth addressing first, and a concrete move for each.
4. Turn any one student's diagnosis into a warm, specific note home.

Four stages, one underlying diagnosis, three audiences — the student's next question, the teacher's reteach plan, the parent's update — with no redundant work translating the same insight by hand three times.

## Track

Submitted to the **Education** track of OpenAI Build Week.

## Live demo

[Add deployed link here]

## Run locally

1. Copy `.env.example` to `.env.local`.
2. Add `OPENAI_API_KEY` and, if needed, set `OPENAI_MODEL` to an approved model available to your account.
3. Run `npm run dev`, then open `http://localhost:3000`.

`npm run build` verifies the production build.

The loaded Grade 6 photosynthesis material and four sample student responses form the intended demo path — each sample answer is written to represent one distinct, realistic misconception on purpose, not just "wrong."

## Architecture

- `src/app/page.tsx` — one coherent, interactive workflow: quiz → diagnose → class plan → parent note.
- `src/app/api/*` — four focused routes, one job each: quiz generation, diagnosis, class-level follow-up, parent note.
- `src/lib/schemas.ts` — shared Zod schemas the model output is validated against.
- `src/lib/openai.ts` — one shared OpenAI Responses API wrapper; every route uses it.
- `src/lib/demo-data.ts` — the deliberate golden-path dataset used in the demo video.

## Built with Codex and GPT-5.6

Codex scaffolded the Next.js app, built all four schema-driven API routes end to end from the spec, and wired the full interactive flow across the four stages, including the diagnosis-to-reteach-plan aggregation logic and the parent-note view.

The product decisions were mine: the four-stage split itself — quiz, diagnose, reteach, parent note — as one connected product rather than four separate features; what counts as a genuinely *specific* misconception explanation versus a vague one; making the Socratic follow-up a question instead of an answer, so the tool sharpens the next move instead of doing the teaching itself; and the photosynthesis demo dataset, written by hand so each wrong answer represents a distinct, plausible misunderstanding rather than a generic mistake.

GPT-5.6 powers the product itself, not just the build: it generates each quiz, each misconception diagnosis, the class-level reteach synthesis, and the parent-note translation, using structured JSON-schema output validated with Zod rather than parsed from free text.

**Codex Session ID:** `019f8313-2646-73b0-a22d-ef59a2f20353`