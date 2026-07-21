# PLAN.md — TeachLoop
### Teacher Copilot + Misconception Coach, merged into one closed-loop system
**Track:** Education · **Deadline:** Submission closes **July 21, 5:00pm PT** — check your local offset against that, not against "tomorrow."

---

## 0. Assumptions (flag if wrong, everything downstream adapts easily)
- Stack: **Next.js (App Router) + TypeScript**, single deployable app, no separate frontend/backend repos. Chosen because it lets TS catch structural errors at build time instead of writing runtime guards for them.
- No auth, no real database. One demo "teacher" session, in-memory + a single JSON seed file. This is a hackathon demo, not a product — persistence is not a judged criterion, working end-to-end is.
- OpenAI Node SDK calling **GPT-5.6** per the hackathon rules, using structured/JSON-schema outputs — not free-text parsing.
- **Codex** (CLI or IDE agent) does the actual implementation. This doc is the spec you hand it.

---

## 1. The Merged Concept

**Name:** TeachLoop *(placeholder — rename freely, doesn't affect the build)*

**One-liner:** Turn a teacher's class material into a quiz, diagnose *why* each wrong answer is wrong, generate the next question to ask that student, roll every misconception up into a reteach plan, and translate it all into a parent-friendly note — automatically.

**Why merge beats either idea alone:**
- "Teacher Copilot" alone risks reading as a generic content generator (quizzes, notes) — competent but not novel.
- "Misconception Coach" alone risks reading as a tutoring tool — which the rules explicitly say is *not* what they want from Education submissions.
- Merged: the misconception engine is the differentiator *inside* a teacher-facing tool. It's not tutoring the student directly — it's making the teacher's feedback loop faster and sharper. That's the "push forward AI for education" framing, literally.

**Target user / problem (Potential Impact):** A teacher with 30 students and no time to give each one specific, diagnostic feedback — so feedback defaults to generic rubric comments ("review chapter 4") instead of "you're treating rate and total amount as the same thing." That specificity gap is the real problem. Name it explicitly in your demo.

**What makes it novel (Quality of Idea):** Most "AI grading" tools score correct/incorrect. This one explains *the shape of the error*, generates the next diagnostic question (not the answer), aggregates that across a class into a reteach plan, and re-renders the same insight in a tone a parent can read without jargon. Three audiences (student's next question, teacher's reteach plan, parent's note), one diagnosis, no redundant work.

---

## 2. Scope Contract — read this before writing any code

**Ship exactly these five things. Nothing else until all five work end-to-end on real data.**

1. Paste/type class material → generate a quiz (structured, tagged by concept)
2. Enter a student's answer → get a misconception diagnosis + one Socratic follow-up question + one teacher-facing explanation
3. Do step 2 for 3-4 sample students → aggregate into a class-wide "top misconceptions + reteach suggestion" view
4. One-click: turn a student's diagnosis history into a parent-friendly progress note
5. A single coherent screen flow connecting 1→2→3→4 — a judge should be able to follow the whole loop without narration

**Explicitly not in scope (cut list — see §7 for what to drop first if behind):**
- No file/PDF/image upload parsing — paste text only
- No multi-teacher accounts, no login
- No database — recompute per session
- No grading rubric editor UI — hardcode one good rubric per demo question
- No real student roster — 3-4 named sample students is enough

This is preference, not laziness: one working path beats three half-working ones. Every hour spent on something outside this list is an hour not spent making the five things above actually good.

---

## 3. Architecture

```
/app
  /page.tsx                    single-page flow: Upload → Quiz → Diagnose → Class View → Parent Note
  /api/generate-quiz/route.ts
  /api/diagnose/route.ts
  /api/lesson-followup/route.ts
  /api/parent-note/route.ts
/lib
  /openai.ts                   ONE client instance, ONE call wrapper — every route uses it, no per-route variants
  /schemas.ts                  zod schemas below, shared between prompt construction and response validation
  /demo-data.ts                the one golden-path dataset (see §6)
```

**Rules for this codebase, matching how you like to work:**
- One call wrapper in `lib/openai.ts`. Every route imports it. If you need a second way to call the model, that's a sign something else is wrong — fix that instead.
- No `try/catch` that swallows an error and returns fallback content. If the model call or schema validation fails, throw and let it surface. You want to see it break *now*, not discover it silently degraded during the recorded demo.
- Each `/api/*` route does exactly one job (matches your separation-of-concerns rule) — no route should both generate and diagnose.
- Golden-path demo data (§6) is not a "fallback." It's the one dataset you deliberately chose for the video. Don't build a mechanism that silently swaps to it if the live call fails — that's exactly the kind of hidden alternate path you want to avoid. Test the golden path live, repeatedly, until it's boring.

---

## 4. The AI Pipeline — hand this straight to Codex

```typescript
// lib/schemas.ts
import { z } from "zod";

export const QuizQuestionSchema = z.object({
  id: z.string(),
  skillTag: z.string(),              // e.g. "photosynthesis:light-reactions"
  prompt: z.string(),
  type: z.enum(["multiple_choice", "short_answer"]),
  choices: z.array(z.string()).optional(),
  correctAnswer: z.string(),
  keyConcept: z.string(),            // what a correct answer demonstrates
});

export const QuizSchema = z.object({
  title: z.string(),
  gradeLevel: z.string(),
  questions: z.array(QuizQuestionSchema),
});

export const MisconceptionDiagnosisSchema = z.object({
  misconceptionDetected: z.boolean(),
  misconceptionLabel: z.string().nullable(),
  teacherExplanation: z.string(),    // specific, actionable, no jargon
  socraticFollowUp: z.string(),      // ONE question. Never gives the answer.
  confidence: z.enum(["low", "medium", "high"]),
});

export const LessonFollowUpSchema = z.object({
  topMisconceptions: z.array(z.object({
    label: z.string(),
    studentCount: z.number(),
    reteachSuggestion: z.string(),
  })),
  wholeClassNote: z.string(),
});

export const ParentNoteSchema = z.object({
  strengthHighlight: z.string(),
  growthArea: z.string(),
  suggestedHomeSupport: z.string(),
  fullNote: z.string(),              // assembled paragraph, ready to send
});
```

**Four calls, four jobs — don't blend them into one mega-prompt:**

| Route | Input | Output | Judged criterion it serves |
|---|---|---|---|
| `generate-quiz` | pasted material, grade level | `QuizSchema` | Design (concrete artifact fast) |
| `diagnose` | question, correct answer, key concept, student's actual answer | `MisconceptionDiagnosisSchema` | Quality of Idea (this is the core insight) |
| `lesson-followup` | array of diagnoses for one quiz | `LessonFollowUpSchema` | Potential Impact (individual → systemic) |
| `parent-note` | one student's diagnosis history | `ParentNoteSchema` | Design (same insight, new audience) |

Use structured/JSON-schema output mode for all four, not free-text-then-regex. That's a genuine "thorough use of the model" signal for Technological Implementation, and it also means Codex catches malformed responses at the type level instead of you debugging string parsing at 2am.

---

## 5. Build Timeline (relative hours — fit these against your actual deadline)

| Block | Task | Definition of done |
|---|---|---|
| 0–1h | Scaffold Next.js + TS, wire `lib/openai.ts`, one health-check call to GPT-5.6 | You get a real structured response back, not a mock |
| 1–4h | `generate-quiz` + `diagnose` routes, minimal UI to trigger both | Paste real material → real quiz → paste a wrong answer → real diagnosis, live, no seed data |
| 4–6h | `lesson-followup` + `parent-note` routes | 3-4 diagnoses aggregate into a reteach plan; one diagnosis produces a readable parent note |
| 6–8h | Wire the single-page flow end to end, basic layout | A judge can go top to bottom through all 5 scope items with no dead ends |
| 8–9h | Load the golden-path dataset (§6), run the *exact* demo sequence 3+ times | Zero surprises — same inputs, good outputs, every time |
| 9–10h | Deploy (Vercel or similar), confirm the public link works with no login | Someone on a different network can open it and use it |
| 10–11h | Record the video (script in §7), write README + text description | Video ≤3 min, uploaded to YouTube, public |
| 11–12h | Submit, with buffer for upload/processing delays | Submitted before the deadline, not at it |

---

## 6. The Golden-Path Demo Dataset

Pick **one real lesson topic** (something you can explain in one sentence — e.g. photosynthesis, or fractions, or the water cycle) and write:
- 4-5 quiz-worthy source paragraphs
- 4 sample students, each with one intentionally *specific* wrong answer representing a distinct, plausible misconception (not just "wrong") — this is what makes the diagnosis step look smart on camera
- 1 correct answer, for contrast

Write this dataset by hand before you build the UI around it. The demo is only as good as this data — a vague or unrealistic wrong answer makes the diagnosis look generic no matter how good the prompt is.

---

## 7. Demo Video Script (≤3 min, must include audio, must mention Codex/GPT-5.6 use)

- **0:00–0:15** — Name the real problem: teachers can't give 30 students specific feedback, so feedback defaults to generic. State your audience plainly.
- **0:15–0:45** — Paste real class material → generate quiz live on screen.
- **0:45–1:30** — Enter 2-3 sample student answers → show the misconception diagnosis, the Socratic follow-up, and the teacher explanation for each. This is the core "wow" — give it the most screen time.
- **1:30–2:00** — Class-wide view: misconceptions aggregated across students, reteach suggestion.
- **2:00–2:30** — Parent note, shown side-by-side with the technical diagnosis, to make the "same insight, translated" point explicit.
- **2:30–2:55** — Close: name the impact ("X minutes → seconds, and more specific than a rubric comment could be"), and explicitly say how Codex/GPT-5.6 built it — mention what Codex generated vs. what you decided (this is a scored part of the README too, say it out loud).
- **2:55–3:00** — buffer.

---

## 8. Working With Codex — what the submission actually requires

- Log the **Codex Session ID** for the thread where the majority of core functionality (the four pipeline routes) was built. You need this ID for the submission form — capture it as you go, don't try to reconstruct it later.
- README must describe, specifically:
  - Where Codex accelerated the build (e.g. schema-driven route scaffolding, boilerplate)
  - Where *you* made the product/design calls (e.g. the four-schema split in §4, what a "good" misconception explanation looks like, the demo dataset)
  - How GPT-5.6 contributes to the *product itself* (the diagnosis quality), separate from how Codex contributed to *building* it — these are two different things judges are told to weigh.
- If any of this codebase pre-dates today, the rules require you to clearly document what's new vs. prior work, with timestamped evidence (commit history, session logs). If everything here is new, ignore this — just don't accidentally undercut yourself by not mentioning it if it applies.

---

## 9. When Something Breaks

Symptom isn't cause. Before changing code: form one specific theory of what's actually happening, add the smallest possible log/print to confirm or kill that theory against real output (not "seems like the prompt" — check what the model actually returned, check if the schema validation actually failed, check what the request actually contained), then make the one change the evidence points to. Re-run the golden path after every fix, not just the one function you touched — a fix to `diagnose` that quietly breaks `lesson-followup`'s input shape is the kind of thing that only shows up if you check the whole loop.

---

## 10. Submission Checklist (from the official rules)

- [ ] Category selected: **Education**
- [ ] Text description written (judges may score on this + video alone — write it well)
- [ ] Demo video: ≤3 min, audio, covers what you built and how Codex/GPT-5.6 was used, uploaded publicly to YouTube
- [ ] Public repo (or private + shared with `testing@devpost.com` and `build-week-event@openai.com`)
- [ ] README: Codex collaboration described per §8
- [ ] Codex Session ID for the core-functionality thread, included in the submission form
- [ ] Live, testable link — free, no login, works until judging ends (~Aug 5)
- [ ] If any prior work exists: documentation distinguishing old vs. new, with timestamped evidence

---

## 11. If You're Behind — cut in this order

1. Drop the class-wide `lesson-followup` view first (hardcode the aggregation instead of a 4th LLM call, or cut the screen entirely and mention it as "next" in the video)
2. Drop UI polish before you drop pipeline correctness — an ugly screen with correct, specific diagnoses beats a pretty screen with generic ones
3. Never cut §6 (the golden-path dataset) or §7 (the demo script) — those are what judges actually see if they don't test the live link
