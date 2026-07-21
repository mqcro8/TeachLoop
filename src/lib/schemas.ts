import { z } from "zod";

export const QuizQuestionSchema = z.object({
  id: z.string(),
  skillTag: z.string(),
  prompt: z.string(),
  type: z.enum(["multiple_choice", "short_answer"]),
  choices: z.array(z.string()).optional(),
  correctAnswer: z.string(),
  keyConcept: z.string(),
});

export const QuizSchema = z.object({
  title: z.string(),
  gradeLevel: z.string(),
  questions: z.array(QuizQuestionSchema).min(3).max(6),
});

export const MisconceptionDiagnosisSchema = z.object({
  misconceptionDetected: z.boolean(),
  misconceptionLabel: z.string().nullable(),
  teacherExplanation: z.string(),
  socraticFollowUp: z.string(),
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
  fullNote: z.string(),
});

export type Quiz = z.infer<typeof QuizSchema>;
export type QuizQuestion = z.infer<typeof QuizQuestionSchema>;
export type Diagnosis = z.infer<typeof MisconceptionDiagnosisSchema>;
export type LessonFollowUp = z.infer<typeof LessonFollowUpSchema>;
export type ParentNote = z.infer<typeof ParentNoteSchema>;
