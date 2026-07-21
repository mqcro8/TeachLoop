import "server-only";
import OpenAI from "openai";
import { zodTextFormat } from "openai/helpers/zod";
import type { ZodType } from "zod";

export async function generateStructured<T>(options: {
  schema: ZodType<T>;
  schemaName: string;
  instructions: string;
  input: string;
}): Promise<T> {
  if (!process.env.OPENAI_API_KEY) {
    throw new Error("OPENAI_API_KEY is not configured. Add it to .env.local before using TeachLoop.");
  }

  const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  const response = await client.responses.parse({
    model: process.env.OPENAI_MODEL ?? "gpt-5.6",
    instructions: options.instructions,
    input: options.input,
    text: { format: zodTextFormat(options.schema, options.schemaName) },
  });

  return options.schema.parse(response.output_parsed);
}
