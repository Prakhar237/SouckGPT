import { NextRequest } from "next/server";
import { generateGeminiText } from "@/lib/gemini";
import { buildSignalsExtractionPrompt, buildBrandCopyPrompt, buildMonogramPrompt } from "@/lib/prompts";
import { determineArchetype, determinePersonality, getDesignRules } from "@/lib/brand-logic";
import { generateImage, uploadGeneratedImage } from "@/lib/nanoBanana";
import { renderBusinessCard, renderInstagramPost, renderLinkedInBanner } from "@/lib/asset-renderer";
import { supabaseAdmin } from "@/lib/supabase";
import JSZip from "jszip";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const clientApiKey = req.headers.get("x-gemini-api-key");

  const { projectId } = await req.json();
  if (!projectId) {
    return new Response("Missing projectId", { status: 400 });
  }

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const emit = (payload: Record<string, unknown>) => {
        controller.enqueue(
          encoder.encode(`data: ${JSON.stringify(payload)}\n\n`)
        );
      };

      try {
        /* ── Step 1: Read the existing scrape report from the DB ────────── */
        emit({ status: "signals", msg: "Extracting brand signals from report…" });

        const { data: report } = await supabaseAdmin
          .from("scrape_reports")
          .select("*")
          .eq("project_id", projectId)
          .order("created_at", { ascending: false })
          .limit(1)
          .single();

        if (!report?.raw_scrape_report) {
          throw new Error("No scrape report found. Please scrape a website first.");
        }

        const fullReport: string = report.raw_scrape_report;

        /* ── Step 2: Extract structured signals via Gemini ──────────────── */
        const signalsRaw = await generateGeminiText(
          buildSignalsExtractionPrompt(fullReport)
        , { clientApiKey });
        const signalsClean = signalsRaw.replace(/```json|```/g, "").trim();

        let signals;
        try {
          signals = JSON.parse(signalsClean);
        } catch {
          throw new Error("Failed to parse brand signals from the report. Try scraping again.");
        }

        /* ── Step 3 & 4: Classify archetype + personality ──────────────── */
        emit({ status: "classify", msg: "Classifying brand archetype & personality…" });
        const archetype = determineArchetype(signals);
        const personality = determinePersonality(signals);

        /* ── Step 5: Load design rules ─────────────────────────────────── */
        emit({
          status: "rules",
          msg: `Loaded design rules: ${archetype} × ${personality}`,
        });
        const rules = getDesignRules(archetype, personality);

        /* ── Step 6: Generate copy ─────────────────────────────────────── */
        emit({ status: "copy", msg: "Writing conversion-optimized brand copy…" });
        const copyRaw = await generateGeminiText(
          buildBrandCopyPrompt(signals, rules)
        );
        const copyClean = copyRaw.replace(/```json|```/g, "").trim();

        let copy;
        try {
          copy = JSON.parse(copyClean);
        } catch {
          throw new Error("Failed to parse generated copy. Please retry.");
        }

        /* ── Step 7: Generate logo ─────────────────────────────────────── */
        emit({ status: "logo", msg: "Designing monogram logo…" });

        const initials =
          (signals.business_name || "Brand").substring(0, 2).toUpperCase();

        const logoPrompt = buildMonogramPrompt({
          website_name: signals.business_name || "Brand",
          initials,
          industry: Array.isArray(signals.services)
            ? signals.services.join(", ")
            : "general",
          tone: rules.personality,
          audience: signals.target_audience || "general",
          primary_color: rules.colors.primary,
          secondary_color: rules.colors.accent,
          style_descriptor: rules.typography.heading_font,
          industry_keywords: "",
        });

        let logoUrl: string | null = null;
        let logoBase64: string | null = null;
        let logoMime: string | null = null;

        try {
          const image = await generateImage(logoPrompt, clientApiKey);
          logoUrl = await uploadGeneratedImage(
            image.base64,
            image.mimeType,
            projectId,
            "monogram"
          );
          logoBase64 = image.base64;
          logoMime = image.mimeType;
        } catch (e) {
          console.error("Logo generation failed:", e);
          emit({ status: "logo_warn", msg: "⚠️ Logo generation failed — continuing without logo." });
        }

        /* ── Step 8: Render PNG assets ─────────────────────────────────── */
        emit({ status: "render", msg: "Rendering brand assets…" });

        const businessCard = await renderBusinessCard(copy, rules, logoUrl);
        const instaPost = await renderInstagramPost(copy, rules, logoUrl);
        const linkedinBanner = await renderLinkedInBanner(copy, rules, logoUrl);

        /* ── Step 9: Zip & upload ──────────────────────────────────────── */
        emit({ status: "zip", msg: "Bundling brand kit…" });

        const zip = new JSZip();

        // logos
        const logoFolder = zip.folder("logo")!;
        if (logoBase64) {
          const ext = logoMime?.includes("png") ? "png" : "jpg";
          logoFolder.file(`logo-v1.${ext}`, Buffer.from(logoBase64, "base64"));
        }

        // rendered assets
        const assetsFolder = zip.folder("assets")!;
        assetsFolder.file("business-card.png", businessCard);

        const socialFolder = zip.folder("social")!;
        socialFolder.file("instagram-post.png", instaPost);
        socialFolder.file("linkedin-banner.png", linkedinBanner);

        // guidelines JSON
        const guidelinesFolder = zip.folder("guidelines")!;
        guidelinesFolder.file(
          "brand-guidelines.json",
          JSON.stringify({ signals, rules, copy }, null, 2)
        );

        const zipBuffer = await zip.generateAsync({ type: "nodebuffer" });
        const zipFileName = `${projectId}/brand-kit-${Date.now()}.zip`;

        const { error } = await supabaseAdmin.storage
          .from("brand-assets")
          .upload(zipFileName, zipBuffer, {
            contentType: "application/zip",
            upsert: false,
          });

        if (error) throw error;

        const { data: urlData } = supabaseAdmin.storage
          .from("brand-assets")
          .getPublicUrl(zipFileName);

        const finalUrl = urlData.publicUrl;

        // persist the result as a chat message
        await supabaseAdmin.from("messages").insert({
          project_id: projectId,
          role: "assistant",
          content: `Your full brand kit is ready!\n\nArchetype: **${archetype}** · Personality: **${personality}**\n\n[Download Brand Kit ZIP](${finalUrl})`,
          message_type: "text",
        });

        emit({
          done: true,
          zipUrl: finalUrl,
          archetype,
          personality,
        });
        controller.close();
      } catch (err) {
        console.error("Brand kit pipeline error:", err);
        const message = err instanceof Error ? err.message : "Unknown error";
        emit({ error: message });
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
