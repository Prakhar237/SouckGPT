const GEMINI_BASE = "https://generativelanguage.googleapis.com/v1beta/models";
const IMAGE_MODEL = "gemini-3.1-flash-image-preview";

export interface GeneratedImage {
  base64: string;
  mimeType: string;
}

export async function generateImage(prompt: string, clientApiKey?: string | null): Promise<GeneratedImage> {
  const apiKey = clientApiKey || process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("GEMINI_API_KEY not set");

  const response = await fetch(
    `${GEMINI_BASE}/${IMAGE_MODEL}:generateContent`,
    {
      method: "POST",
      headers: {
        "x-goog-api-key": apiKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
      }),
    }
  );

  if (!response.ok) {
    const errText = await response.text().catch(() => "");
    throw new Error(`Nano Banana API error ${response.status}: ${errText}`);
  }

  const data = await response.json();
  return extractImage(data);
}

export async function modifyImage(
  prompt: string,
  base64Image: string,
  mimeType: string = "image/jpeg",
  clientApiKey?: string | null
): Promise<GeneratedImage> {
  const apiKey = clientApiKey || process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("GEMINI_API_KEY not set");

  const response = await fetch(
    `${GEMINI_BASE}/${IMAGE_MODEL}:generateContent`,
    {
      method: "POST",
      headers: {
        "x-goog-api-key": apiKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              { text: prompt },
              {
                inline_data: {
                  mime_type: mimeType,
                  data: base64Image,
                },
              },
            ],
          },
        ],
      }),
    }
  );

  if (!response.ok) {
    const errText = await response.text().catch(() => "");
    throw new Error(`Nano Banana API error ${response.status}: ${errText}`);
  }

  const data = await response.json();
  return extractImage(data);
}

function extractImage(data: unknown): GeneratedImage {
  const candidates = (data as { candidates?: Array<{ content?: { parts?: Array<{ inline_data?: { data: string; mime_type: string }; inlineData?: { data: string; mimeType: string } }> } }> })
    ?.candidates ?? [];
  for (const candidate of candidates) {
    for (const part of candidate?.content?.parts ?? []) {
      const inline = part.inline_data || part.inlineData;
      if (inline?.data) {
        const mime =
          (part.inline_data?.mime_type as string | undefined) ||
          (part.inlineData?.mimeType as string | undefined) ||
          "image/png";
        return { base64: inline.data, mimeType: mime };
      }
    }
  }
  throw new Error("No image returned from Nano Banana");
}

export async function uploadGeneratedImage(
  base64Data: string,
  mimeType: string,
  projectId: string,
  assetType: string
): Promise<string> {
  const { supabaseAdmin } = await import("./supabase");
  const buffer = Buffer.from(base64Data, "base64");
  const ext = mimeType.includes("png") ? "png" : "jpg";
  const fileName = `${projectId}/${assetType}-${Date.now()}.${ext}`;

  const { error } = await supabaseAdmin.storage
    .from("brand-assets")
    .upload(fileName, buffer, { contentType: mimeType, upsert: false });

  if (error) throw error;

  const { data: urlData } = supabaseAdmin.storage
    .from("brand-assets")
    .getPublicUrl(fileName);

  return urlData.publicUrl;
}

export async function fetchImageAsBase64(url: string): Promise<{ base64: string; mimeType: string }> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Failed to fetch image: ${res.status}`);
  const mimeType = res.headers.get("content-type") || "image/jpeg";
  const arrayBuffer = await res.arrayBuffer();
  const base64 = Buffer.from(arrayBuffer).toString("base64");
  return { base64, mimeType };
}
