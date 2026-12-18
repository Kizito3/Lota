import "server-only";
import { AppError } from "@/library/db/errors";

const API_URL = "https://generativelanguage.googleapis.com/v1beta/models";
/** Model names change often. Set GEMINI_MODEL to move to another without a code change. */
const DEFAULT_MODEL = "gemini-3.5-flash-lite";

export interface GeminiPart {
  text?: string;
  functionCall?: { id?: string; name: string; args?: Record<string, unknown> };
  functionResponse?: { id?: string; name: string; response: Record<string, unknown> };
  /** Other fields (such as thought signatures) must be sent back untouched, so they are kept. */
  [key: string]: unknown;
}

export interface GeminiContent {
  role: "user" | "model";
  parts: GeminiPart[];
}

export interface GeminiFunction {
  name: string;
  description: string;
  parameters: { type: "object"; properties: Record<string, unknown>; required?: string[] };
}

interface GeminiResponse {
  candidates?: { content?: GeminiContent }[];
}

function apiKey(): string {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new AppError("Lota AI is not set up yet.");
  return key;
}

/** One call to Gemini. Returns the model's reply turn, which may hold text, function calls or both. */
export async function generateContent(input: {
  system: string;
  contents: GeminiContent[];
  functions: GeminiFunction[];
}): Promise<GeminiContent> {
  const model = process.env.GEMINI_MODEL || DEFAULT_MODEL;

  let response: Response;
  try {
    response = await fetch(`${API_URL}/${encodeURIComponent(model)}:generateContent`, {
      method: "POST",
      headers: { "x-goog-api-key": apiKey(), "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: input.system }] },
        contents: input.contents,
        tools: [{ functionDeclarations: input.functions }],
        toolConfig: { functionCallingConfig: { mode: "AUTO" } },
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(30_000),
    });
  } catch {
    throw new AppError("We could not reach Lota AI. Please try again.");
  }

  if (response.status === 429) throw new AppError("Lota AI is busy right now. Please try again in a minute.");
  if (!response.ok) throw new AppError("Lota AI could not answer that. Please try again.");

  const json = (await response.json().catch(() => null)) as GeminiResponse | null;
  const content = json?.candidates?.[0]?.content;
  if (!content) throw new AppError("Lota AI had no answer for that. Try saying it another way.");
  return { role: "model", parts: content.parts ?? [] };
}
