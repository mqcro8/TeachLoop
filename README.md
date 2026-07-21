# TeachLoop

TeachLoop is a teacher-facing feedback loop: turn lesson material into a quiz, identify the idea behind a wrong answer, aggregate patterns into a reteach plan, and translate the same insight into a parent-ready note.

## Run locally

1. Copy `.env.example` to `.env.local`.
2. Add `OPENAI_API_KEY` and, if necessary, set `OPENAI_MODEL` to an approved model available to your account.
3. Run `npm run dev`, then open `http://localhost:3000`.

`npm run build` verifies the production build.

## The teaching loop

1. Paste material and generate a 3–5 question formative quiz.
2. Enter a student's answer to receive a specific misconception diagnosis, teacher explanation, and one Socratic next question.
3. Diagnose several sample students and build a class-wide reteach plan.
4. Select a student to produce a warm, parent-friendly progress note.

The loaded Grade 6 photosynthesis material and four sample responses form the intended demo path.

## Architecture

- `src/app/page.tsx` — one coherent, interactive teacher workflow.
- `src/app/api/*` — four focused routes: quiz generation, diagnosis, lesson follow-up, and parent note.
- `src/lib/schemas.ts` — shared Zod schemas for structured model outputs.
- `src/lib/openai.ts` — one shared OpenAI Responses API wrapper.
- `src/lib/demo-data.ts` — the deliberate golden-path dataset.

## AI collaboration

Codex accelerated the implementation by scaffolding the Next.js application, building the schema-driven routes, and wiring the end-to-end interface. The product decisions—the four-stage AI split, teacher-first framing, definition of a useful misconception diagnosis, and the photosynthesis demo dataset—come from the project plan.

GPT-5.6 (or the configured approved model) powers the product itself: it produces each structured quiz, diagnosis, class-level reteach synthesis, and parent-note translation. Structured output is validated with Zod rather than parsed from free text.
