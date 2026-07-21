import { NextResponse } from "next/server";
import { generateStructured } from "@/lib/openai";
import { LessonFollowUpSchema } from "@/lib/schemas";

export async function POST(request: Request) {
  const body = await request.json();
  if (!Array.isArray(body.diagnoses) || body.diagnoses.length === 0) return NextResponse.json({ error: "At least one diagnosis is required." }, { status: 400 });
  const plan = await generateStructured({
    schema: LessonFollowUpSchema, schemaName: "lesson_followup",
    instructions: "You are an instructional coach. Aggregate these student misconception diagnoses into 1 to 3 high-leverage reteach priorities. Group equivalent labels, accurately count the students in each group, and give a concrete, brief reteach move for each. Write a warm whole-class note that a teacher can use to frame tomorrow's lesson.",
    input: JSON.stringify(body.diagnoses),
  });
  return NextResponse.json(plan);
}
