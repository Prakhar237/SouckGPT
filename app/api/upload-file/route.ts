import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";

export const runtime = "nodejs";

async function extractText(buffer: Buffer, fileName: string, fileType: string): Promise<string> {
  const lower = fileName.toLowerCase();
  try {
    if (fileType === "application/pdf" || lower.endsWith(".pdf")) {
      const pdfParse = (await import("pdf-parse")).default;
      const result = await pdfParse(buffer);
      return result.text || "";
    }
    if (
      fileType.includes("officedocument.wordprocessingml") ||
      lower.endsWith(".docx")
    ) {
      const mammoth = await import("mammoth");
      const result = await mammoth.extractRawText({ buffer });
      return result.value || "";
    }
    if (fileType.startsWith("text/") || lower.endsWith(".txt") || lower.endsWith(".md")) {
      return buffer.toString("utf-8");
    }
  } catch (e) {
    console.error("File extraction failed:", e);
  }
  return "";
}

export async function POST(req: NextRequest) {
  const clientApiKey = req.headers.get("x-gemini-api-key");

  try {
    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    const projectId = formData.get("projectId") as string | null;
    if (!file || !projectId) {
      return NextResponse.json({ error: "Missing file or projectId" }, { status: 400 });
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const path = `${projectId}/${Date.now()}-${file.name}`;

    const { error: uploadError } = await supabaseAdmin.storage
      .from("user-uploads")
      .upload(path, buffer, { contentType: file.type, upsert: false });

    if (uploadError) {
      return NextResponse.json({ error: uploadError.message }, { status: 500 });
    }

    const extractedText = await extractText(buffer, file.name, file.type);

    const { data, error } = await supabaseAdmin
      .from("uploaded_files")
      .insert({
        project_id: projectId,
        file_name: file.name,
        file_type: file.type,
        storage_path: path,
        extracted_text: extractedText || null,
      })
      .select()
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    return NextResponse.json({ file: data, hasText: !!extractedText });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  const projectId = req.nextUrl.searchParams.get("projectId");
  if (!projectId) return NextResponse.json({ files: [] });
  const { data, error } = await supabaseAdmin
    .from("uploaded_files")
    .select("*")
    .eq("project_id", projectId)
    .order("created_at", { ascending: true });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ files: data ?? [] });
}
