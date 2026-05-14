import { NextRequest, NextResponse } from "next/server";
import { modifyImage, uploadGeneratedImage, fetchImageAsBase64 } from "@/lib/nanoBanana";
import { buildModifyPrompt } from "@/lib/prompts";
import { supabaseAdmin } from "@/lib/supabase";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  const clientApiKey = req.headers.get("x-gemini-api-key");

  try {
    const { assetId, userChanges } = await req.json();
    if (!assetId || !userChanges) {
      return NextResponse.json({ error: "Missing assetId or userChanges" }, { status: 400 });
    }

    const { data: asset } = await supabaseAdmin
      .from("brand_assets")
      .select("*")
      .eq("id", assetId)
      .single();

    if (!asset) return NextResponse.json({ error: "Asset not found" }, { status: 404 });

    const { base64, mimeType } = await fetchImageAsBase64(asset.image_url);
    const prompt = buildModifyPrompt(userChanges);
    const image = await modifyImage(prompt, base64, mimeType, clientApiKey);
    const url = await uploadGeneratedImage(
      image.base64,
      image.mimeType,
      asset.project_id,
      asset.asset_type
    );

    const { data: newAsset } = await supabaseAdmin
      .from("brand_assets")
      .insert({
        project_id: asset.project_id,
        asset_type: asset.asset_type,
        image_url: url,
        prompt_used: prompt,
        iteration: (asset.iteration || 1) + 1,
      })
      .select()
      .single();

    await supabaseAdmin.from("messages").insert({
      project_id: asset.project_id,
      role: "assistant",
      content: `Updated based on: "${userChanges}"`,
      message_type: "image",
      metadata: {
        asset_id: newAsset?.id,
        image_url: url,
        asset_type: asset.asset_type,
        previous_asset_id: asset.id,
      },
    });

    return NextResponse.json({ assetId: newAsset?.id, imageUrl: url });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
