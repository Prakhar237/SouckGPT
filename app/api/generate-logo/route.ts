import { NextRequest, NextResponse } from "next/server";
import { generateImage, uploadGeneratedImage } from "@/lib/nanoBanana";
import { buildMonogramPrompt } from "@/lib/prompts";
import { getBrandContext, contextToBrandData } from "@/lib/brand-context";
import { supabaseAdmin } from "@/lib/supabase";
import type { BrandData } from "@/types";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  const clientApiKey = req.headers.get("x-gemini-api-key");

  try {
    const { projectId, userInput } = await req.json();
    if (!projectId) {
      return NextResponse.json({ error: "Missing projectId" }, { status: 400 });
    }

    const ctx = await getBrandContext(projectId);
    if (!ctx) {
      return NextResponse.json({ error: "No brand data found. Scrape a website first." }, { status: 400 });
    }

    const data: BrandData = {
      ...contextToBrandData(ctx),
      tone: `${ctx.tone}${userInput ? `, ${userInput}` : ""}`,
    };

    const prompt = buildMonogramPrompt(data);
    const image = await generateImage(prompt, clientApiKey);
    const url = await uploadGeneratedImage(image.base64, image.mimeType, projectId, "monogram");

    const { data: asset } = await supabaseAdmin
      .from("brand_assets")
      .insert({
        project_id: projectId,
        asset_type: "monogram",
        image_url: url,
        prompt_used: prompt,
        iteration: 1,
      })
      .select()
      .single();

    await supabaseAdmin.from("messages").insert({
      project_id: projectId,
      role: "assistant",
      content: "Here's your monogram logo.",
      message_type: "image",
      metadata: { asset_id: asset?.id, image_url: url, asset_type: "monogram" },
    });

    return NextResponse.json({ assetId: asset?.id, imageUrl: url });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
