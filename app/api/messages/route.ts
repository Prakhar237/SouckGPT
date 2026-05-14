import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const projectId = req.nextUrl.searchParams.get("projectId");
  if (!projectId) return NextResponse.json({ messages: [] });
  const { data, error } = await supabaseAdmin
    .from("messages")
    .select("*")
    .eq("project_id", projectId)
    .order("created_at", { ascending: true });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ messages: data ?? [] });
}

export async function POST(req: NextRequest) {
  const clientApiKey = req.headers.get("x-gemini-api-key");

  const { projectId, role, content, messageType, metadata } = await req.json();
  const { data, error } = await supabaseAdmin
    .from("messages")
    .insert({
      project_id: projectId,
      role,
      content,
      message_type: messageType || "text",
      metadata: metadata || null,
    })
    .select()
    .single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ message: data });
}
