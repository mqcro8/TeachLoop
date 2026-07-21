import { NextResponse } from "next/server";
import { generateStructured } from "@/lib/openai";
import { QuizSchema } from "@/lib/schemas";

export async function POST(request: Request) {
  const body = await request.json();
  const material = String(body.material ?? "").trim();
  const gradeLevel = String(body.gradeLevel ?? "").trim();
  if (!material || !gradeLevel) return NextResponse.json({ error: "Material and grade level are required." }, { status: 400 });

  const quiz = await generateStructured({
    schema: QuizSchema, schemaName: "teachloop_quiz",
    instructions: "You are an expert teacher designing a short formative quiz. Create 3 to 5 questions grounded only in the supplied class material. Include a mix of multiple choice and short answer. Make distractors plausible. Give every question a concise skillTag and keyConcept. Return only the requested structured data.",
    input: `Grade level: ${gradeLevel}\n\nClass material:\n${material}`,
  });
  return NextResponse.json(quiz);
}
