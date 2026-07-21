import { NextResponse } from "next/server";
import { generateStructured } from "@/lib/openai";
import { ParentNoteSchema } from "@/lib/schemas";

export async function POST(request: Request) {
  const body = await request.json();
  if (!String(body.studentName ?? "").trim() || !Array.isArray(body.history) || body.history.length === 0) return NextResponse.json({ error: "Student name and diagnosis history are required." }, { status: 400 });
  const note = await generateStructured({
    schema: ParentNoteSchema, schemaName: "parent_note",
    instructions: "Write a warm, specific, parent-friendly progress note from a teacher. Avoid assessment jargon and labels such as misconception. Identify a genuine strength, one growth area, and a small practical home-support idea. The fullNote should be a polished 3-4 sentence note ready to send, and should never sound alarming or blame the student.",
    input: JSON.stringify(body),
  });
  return NextResponse.json(note);
}
