import { NextRequest } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Lightweight endpoint that pings Gemini with a tiny prompt to verify the key.
 * Returns { valid: true } on success, { valid: false, error: "..." } on failure.
 */
export async function POST(req: NextRequest) {
  const { apiKey } = await req.json();

  if (!apiKey || typeof apiKey !== "string" || !apiKey.startsWith("AIza")) {
    return Response.json({ valid: false, error: "Invalid key format. Gemini keys start with AIza..." }, { status: 200 });
  }

  try {
    const res = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent",
      {
        method: "POST",
        headers: {
          "x-goog-api-key": apiKey,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          contents: [{ parts: [{ text: "Say OK" }] }],
        }),
      }
    );

    if (res.ok) {
      return Response.json({ valid: true });
    }

    const errBody = await res.text().catch(() => "");
    // Parse common error reasons
    if (res.status === 403) {
      return Response.json({ valid: false, error: "API key is suspended or doesn't have access. Please create a new key." });
    }
    if (res.status === 400) {
      return Response.json({ valid: false, error: "Invalid API key." });
    }
    return Response.json({ valid: false, error: `Gemini returned ${res.status}: ${errBody.slice(0, 200)}` });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Unknown error";
    return Response.json({ valid: false, error: msg });
  }
}
