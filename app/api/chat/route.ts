import { NextRequest } from "next/server";
import { generateGeminiChat, streamGeminiChat, parseSSEChunk } from "@/lib/gemini";
import { buildRouterSystemPrompt } from "@/lib/prompts";
import { getBrandContext, invalidateBrandContext } from "@/lib/brand-context";
import { supabaseAdmin } from "@/lib/supabase";
import type { ChatIntent, ChatResponse } from "@/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ACTION_INTENTS: ChatIntent[] = [
  "GENERATE_LOGO",
  "GENERATE_BOARD",
  "GENERATE_IMAGE",
  "GENERATE_BRAND_KIT",
  "MODIFY_ASSET",
];

export async function POST(req: NextRequest) {
  const clientApiKey = req.headers.get("x-gemini-api-key");

  const { projectId, message, conversationHistory } = await req.json();
  if (!projectId || !message) {
    return new Response("Missing projectId or message", { status: 400 });
  }

  const brandContext = await getBrandContext(projectId);
  if (!brandContext) {
    return new Response(
      JSON.stringify({
        intent: "CHAT" as ChatIntent,
        response: "No brand data found. Please scrape a website first.",
        stream: false,
      }),
      { headers: { "Content-Type": "application/json" } }
    );
  }

  // Build the system prompt with brand context
  const systemPrompt = buildRouterSystemPrompt(
    JSON.stringify({
      brandName: brandContext.brandName,
      industry: brandContext.industry,
      targetAudience: brandContext.targetAudience,
      tone: brandContext.tone,
      primaryColor: brandContext.primaryColor,
      secondaryColor: brandContext.secondaryColor,
      archetype: brandContext.archetype,
      personality: brandContext.personality,
      industryKeywords: brandContext.industryKeywords,
    }, null, 2),
    brandContext.generatedAssets
  );

  // Build conversation history (last 6 messages + current)
  const history: { role: "user" | "model"; text: string }[] = [];
  const recentHistory = (conversationHistory || []).slice(-6);
  for (const msg of recentHistory) {
    history.push({
      role: msg.role === "assistant" ? "model" : "user",
      text: msg.content || "",
    });
  }
  history.push({ role: "user", text: message });

  try {
    // Step 1: Classify intent
    const classificationRaw = await generateGeminiChat(history, systemPrompt, clientApiKey);
    const cleaned = classificationRaw.replace(/```json|```/g, "").trim();

    let classification: ChatResponse;
    try {
      classification = JSON.parse(cleaned);
    } catch {
      // If parsing fails, treat as CHAT with the raw text
      classification = {
        intent: "CHAT",
        response: classificationRaw,
      };
    }

    const intent = classification.intent as ChatIntent;

    // Step 2: Handle UPDATE_CONTEXT — invalidate cache
    if (intent === "UPDATE_CONTEXT") {
      invalidateBrandContext(projectId);

      // Persist the user's update as additional context for the report
      await supabaseAdmin.from("messages").insert({
        project_id: projectId,
        role: "assistant",
        content: classification.response,
        message_type: "text",
      });

      return new Response(
        JSON.stringify({
          intent,
          response: classification.response,
          stream: false,
        }),
        { headers: { "Content-Type": "application/json" } }
      );
    }

    // Step 3: Handle action intents — return immediately so frontend can trigger
    if (ACTION_INTENTS.includes(intent)) {
      // Persist the acknowledgment
      await supabaseAdmin.from("messages").insert({
        project_id: projectId,
        role: "assistant",
        content: classification.response,
        message_type: "text",
      });

      return new Response(
        JSON.stringify({
          intent,
          response: classification.response,
          params: classification.params || {},
          stream: false,
        }),
        { headers: { "Content-Type": "application/json" } }
      );
    }

    // Step 4: Handle CHAT intent — stream a full conversational response
    // We already have the response from classification, but for CHAT we want a richer answer.
    // Use the classification response directly (it already has the full answer from the system prompt).
    const chatResponse = classification.response;

    // Persist the assistant message
    await supabaseAdmin.from("messages").insert({
      project_id: projectId,
      role: "assistant",
      content: chatResponse,
      message_type: "text",
    });

    // Stream the CHAT response word-by-word for a smooth UX
    const encoder = new TextEncoder();
    const stream = new ReadableStream<Uint8Array>({
      async start(controller) {
        const words = chatResponse.match(/\S+\s*|\s+/g) ?? [chatResponse];
        for (const word of words) {
          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify({ token: word })}\n\n`)
          );
          await new Promise((r) => setTimeout(r, 15));
        }
        controller.enqueue(
          encoder.encode(`data: ${JSON.stringify({ done: true })}\n\n`)
        );
        controller.close();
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
  } catch (err) {
    console.error("Chat router error:", err);
    const message = err instanceof Error ? err.message : "Unknown error";
    return new Response(
      JSON.stringify({ intent: "CHAT", response: `Error: ${message}`, stream: false }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }
}
