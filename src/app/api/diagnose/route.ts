import { NextResponse } from "next/server";
import { generateStructured } from "@/lib/openai";
import { MisconceptionDiagnosisSchema } from "@/lib/schemas";

export async function POST(request: Request) {
  const body = await request.json();
  const required = ["question", "correctAnswer", "keyConcept", "studentAnswer"] as const;
  if (required.some((key) => !String(body[key] ?? "").trim())) return NextResponse.json({ error: "Question context and student answer are required." }, { status: 400 });
  const diagnosis = await generateStructured({
    schema: MisconceptionDiagnosisSchema, schemaName: "misconception_diagnosis",
    instructions: "You are a teacher's misconception coach, not a tutor speaking to a student. Diagnose the conceptual shape of the student's answer. Be precise and compassionate. The teacher explanation must be actionable and jargon-free. Write exactly one Socratic follow-up question that probes the misunderstanding without revealing the answer. If correct, set misconceptionDetected false and misconceptionLabel null.",
    input: `Question: ${body.question}\nCorrect answer: ${body.correctAnswer}\nKey concept: ${body.keyConcept}\nStudent answer: ${body.studentAnswer}`,
  });
  return NextResponse.json(diagnosis);
}
