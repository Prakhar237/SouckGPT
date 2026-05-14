const GEMINI_BASE = "https://generativelanguage.googleapis.com/v1beta/models";
const TEXT_MODEL = "gemini-3.1-pro-preview";

export type GeminiTool =
  | { url_context: Record<string, never> }
  | { google_search: Record<string, never> };

interface GeminiOptions {
  tools?: GeminiTool[];
  clientApiKey?: string | null;
}

export async function streamGeminiText(
  prompt: string,
  opts: GeminiOptions = {}
): Promise<ReadableStream<Uint8Array>> {
  const apiKey = opts.clientApiKey || process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("GEMINI_API_KEY not set");

  const body: Record<string, unknown> = {
    contents: [{ parts: [{ text: prompt }] }],
  };
  if (opts.tools?.length) body.tools = opts.tools;

  const response = await fetch(
    `${GEMINI_BASE}/${TEXT_MODEL}:streamGenerateContent?alt=sse`,
    {
      method: "POST",
      headers: {
        "x-goog-api-key": apiKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    }
  );

  if (!response.ok || !response.body) {
    const errText = await response.text().catch(() => "");
    throw new Error(`Gemini API error ${response.status}: ${errText}`);
  }

  return response.body;
}

export async function generateGeminiText(
  prompt: string,
  opts: GeminiOptions = {}
): Promise<string> {
  const apiKey = opts.clientApiKey || process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("GEMINI_API_KEY not set");

  const body: Record<string, unknown> = {
    contents: [{ parts: [{ text: prompt }] }],
  };
  if (opts.tools?.length) body.tools = opts.tools;

  const response = await fetch(
    `${GEMINI_BASE}/${TEXT_MODEL}:generateContent`,
    {
      method: "POST",
      headers: {
        "x-goog-api-key": apiKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    }
  );

  if (!response.ok) {
    const errText = await response.text().catch(() => "");
    throw new Error(`Gemini API error ${response.status}: ${errText}`);
  }

  const data = await response.json();
  const text =
    data?.candidates?.[0]?.content?.parts
      ?.map((p: { text?: string }) => p.text || "")
      .join("") ?? "";
  return text;
}

export function parseSSEChunk(chunk: string): string[] {
  const tokens: string[] = [];
  const lines = chunk.split("\n");
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed.startsWith("data:")) continue;
    const jsonStr = trimmed.slice(5).trim();
    if (!jsonStr || jsonStr === "[DONE]") continue;
    try {
      const data = JSON.parse(jsonStr);
      const parts = data?.candidates?.[0]?.content?.parts ?? [];
      for (const part of parts) {
        if (typeof part?.text === "string") tokens.push(part.text);
      }
    } catch {
      /* ignore malformed chunks */
    }
  }
  return tokens;
}

/**
 * Multi-turn chat with Gemini — sends conversation history + system instruction.
 * Used by the intent router to maintain conversational context.
 */
export async function generateGeminiChat(
  messages: { role: "user" | "model"; text: string }[],
  systemInstruction?: string,
  clientApiKey?: string | null
): Promise<string> {
  const apiKey = clientApiKey || process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("GEMINI_API_KEY not set");

  const contents = messages.map((m) => ({
    role: m.role,
    parts: [{ text: m.text }],
  }));

  const body: Record<string, unknown> = { contents };

  if (systemInstruction) {
    body.system_instruction = { parts: [{ text: systemInstruction }] };
  }

  const response = await fetch(
    `${GEMINI_BASE}/${TEXT_MODEL}:generateContent`,
    {
      method: "POST",
      headers: {
        "x-goog-api-key": apiKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    }
  );

  if (!response.ok) {
    const errText = await response.text().catch(() => "");
    throw new Error(`Gemini API error ${response.status}: ${errText}`);
  }

  const data = await response.json();
  const text =
    data?.candidates?.[0]?.content?.parts
      ?.map((p: { text?: string }) => p.text || "")
      .join("") ?? "";
  return text;
}

/**
 * Streaming multi-turn chat with Gemini — streams the response as SSE.
 */
export async function streamGeminiChat(
  messages: { role: "user" | "model"; text: string }[],
  systemInstruction?: string,
  clientApiKey?: string | null
): Promise<ReadableStream<Uint8Array>> {
  const apiKey = clientApiKey || process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("GEMINI_API_KEY not set");

  const contents = messages.map((m) => ({
    role: m.role,
    parts: [{ text: m.text }],
  }));

  const body: Record<string, unknown> = { contents };

  if (systemInstruction) {
    body.system_instruction = { parts: [{ text: systemInstruction }] };
  }

  const response = await fetch(
    `${GEMINI_BASE}/${TEXT_MODEL}:streamGenerateContent?alt=sse`,
    {
      method: "POST",
      headers: {
        "x-goog-api-key": apiKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    }
  );

  if (!response.ok || !response.body) {
    const errText = await response.text().catch(() => "");
    throw new Error(`Gemini API error ${response.status}: ${errText}`);
  }

  return response.body;
}

