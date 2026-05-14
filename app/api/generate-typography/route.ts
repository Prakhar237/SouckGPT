import { NextRequest, NextResponse } from "next/server";
import { generateImage, uploadGeneratedImage } from "@/lib/nanoBanana";
import { buildTypographyPrompt } from "@/lib/prompts";
import { getBrandContext } from "@/lib/brand-context";
import { supabaseAdmin } from "@/lib/supabase";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  const clientApiKey = req.headers.get("x-gemini-api-key");

  try {
    const { projectId } = await req.json();
    if (!projectId) {
      return NextResponse.json({ error: "Missing projectId" }, { status: 400 });
    }

    const ctx = await getBrandContext(projectId);
    if (!ctx) {
      return NextResponse.json({ error: "No brand data found. Scrape a website first." }, { status: 400 });
    }

    const prompt = buildTypographyPrompt(ctx);
    const image = await generateImage(prompt, clientApiKey);
    const url = await uploadGeneratedImage(image.base64, image.mimeType, projectId, "typography");

    const { data: asset } = await supabaseAdmin
      .from("brand_assets")
      .insert({
        project_id: projectId,
        asset_type: "typography",
        image_url: url,
        prompt_used: prompt,
        iteration: 1,
      })
      .select()
      .single();

    await supabaseAdmin.from("messages").insert({
      project_id: projectId,
      role: "assistant",
      content: "Here's your typography specimen sheet.",
      message_type: "image",
      metadata: { asset_id: asset?.id, image_url: url, asset_type: "typography" },
    });

    return NextResponse.json({ assetId: asset?.id, imageUrl: url });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
