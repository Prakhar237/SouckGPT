import { NextRequest } from "next/server";
import { streamGeminiText, parseSSEChunk, generateGeminiText } from "@/lib/gemini";
import { buildUpdatedReportPrompt, buildExtractionPrompt } from "@/lib/prompts";
import { supabaseAdmin } from "@/lib/supabase";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const clientApiKey = req.headers.get("x-gemini-api-key");

  const { projectId, additionalContext } = await req.json();
  if (!projectId) return new Response("Missing projectId", { status: 400 });

  const { data: report } = await supabaseAdmin
    .from("scrape_reports")
    .select("*")
    .eq("project_id", projectId)
    .order("created_at", { ascending: false })
    .limit(1)
    .single();

  const prev = report?.raw_scrape_report || "";
  const prompt = buildUpdatedReportPrompt(prev, additionalContext || "");

  let fullText = "";
  const encoder = new TextEncoder();
  const decoder = new TextDecoder();

  const emitWords = async (
    text: string,
    controller: ReadableStreamDefaultController<Uint8Array>
  ) => {
    if (!text) return;
    const pieces = text.match(/\S+\s*|\s+/g) ?? [text];
    for (const piece of pieces) {
      controller.enqueue(encoder.encode(`data: ${JSON.stringify({ token: piece })}\n\n`));
      await new Promise((r) => setImmediate(r));
    }
  };

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        const upstream = await streamGeminiText(prompt, {
          tools: [{ url_context: {} }, { google_search: {} }],
        });
        const reader = upstream.getReader();
        let buffer = "";
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lastBreak = buffer.lastIndexOf("\n\n");
          if (lastBreak === -1) continue;
          const ready = buffer.slice(0, lastBreak);
          buffer = buffer.slice(lastBreak + 2);
          const tokens = parseSSEChunk(ready);
          for (const t of tokens) {
            fullText += t;
            await emitWords(t, controller);
          }
        }
        if (buffer.trim()) {
          const tokens = parseSSEChunk(buffer);
          for (const t of tokens) {
            fullText += t;
            await emitWords(t, controller);
          }
        }

        if (report?.id) {
          await supabaseAdmin
            .from("scrape_reports")
            .update({ updated_report: fullText })
            .eq("id", report.id);
        }

        await supabaseAdmin.from("messages").insert({
          project_id: projectId,
          role: "assistant",
          content: fullText,
          message_type: "text",
        });

        try {
          const extractionRaw = await generateGeminiText(buildExtractionPrompt(fullText), { clientApiKey });
          const cleaned = extractionRaw.replace(/```json|```/g, "").trim();
          const parsed = JSON.parse(cleaned);
          if (report?.id) {
            await supabaseAdmin
              .from("scrape_reports")
              .update({
                website_name: parsed.website_name,
                industry: parsed.industry,
                target_audience: parsed.target_audience,
                brand_tone: parsed.brand_tone,
                initials: parsed.initials,
                primary_color: parsed.primary_color,
                secondary_color: parsed.secondary_color,
                industry_keywords: parsed.industry_keywords,
              })
              .eq("id", report.id);
          }
        } catch (e) {
          console.error("Re-extraction failed:", e);
        }

        controller.enqueue(encoder.encode(`data: ${JSON.stringify({ done: true })}\n\n`));
        controller.close();
      } catch (err) {
        const message = err instanceof Error ? err.message : "Unknown error";
        controller.enqueue(encoder.encode(`data: ${JSON.stringify({ error: message })}\n\n`));
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
