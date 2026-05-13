import { supabaseAdmin } from "./supabase";
import { determineArchetype, determinePersonality, getDesignRules } from "./brand-logic";
import type { BrandContext } from "@/types";

/* ── In-memory cache with 10-minute TTL ────────────────────────────────── */

const CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutes
const contextCache = new Map<string, BrandContext>();

/**
 * Builds a compact BrandContext from the latest scrape report + brand assets.
 * Uses an in-memory cache to avoid redundant Supabase roundtrips.
 */
export async function getBrandContext(projectId: string): Promise<BrandContext | null> {
  const cached = contextCache.get(projectId);
  if (cached && Date.now() - cached.lastUpdated < CACHE_TTL_MS) {
    return cached;
  }

  // Fetch the latest scrape report
  const { data: report } = await supabaseAdmin
    .from("scrape_reports")
    .select("*")
    .eq("project_id", projectId)
    .order("created_at", { ascending: false })
    .limit(1)
    .single();

  if (!report) return null;

  // Fetch list of already-generated asset types
  const { data: assets } = await supabaseAdmin
    .from("brand_assets")
    .select("asset_type")
    .eq("project_id", projectId);

  const generatedAssets = [...new Set((assets ?? []).map((a: { asset_type: string }) => a.asset_type))];

  // Build signals for archetype/personality classification
  const signals = {
    business_name: report.website_name || "Brand",
    services: [] as string[],
    tone: report.brand_tone || "modern",
    has_process_language: (report.raw_scrape_report || "").toLowerCase().includes("step"),
    has_pain_points: (report.raw_scrape_report || "").toLowerCase().includes("problem"),
    has_credentials: (report.raw_scrape_report || "").toLowerCase().includes("years"),
    has_outcome_language: (report.raw_scrape_report || "").toLowerCase().includes("result"),
    pricing_language: "",
    target_audience: report.target_audience || "general",
    brand_colors: [report.primary_color, report.secondary_color].filter(Boolean) as string[],
  };

  const archetype = determineArchetype(signals);
  const personality = determinePersonality(signals);
  const designRules = getDesignRules(archetype, personality);

  const context: BrandContext = {
    projectId,
    brandName: report.website_name || "Brand",
    industry: report.industry || "general",
    targetAudience: report.target_audience || "general audience",
    tone: report.brand_tone || "modern",
    initials: report.initials || "BR",
    primaryColor: report.primary_color || "#6C47FF",
    secondaryColor: report.secondary_color || "neutral tones",
    industryKeywords: report.industry_keywords || "",
    archetype,
    personality,
    designRules: designRules as unknown as Record<string, unknown>,
    rawReportExcerpt: (report.updated_report || report.raw_scrape_report || "").slice(0, 2000),
    generatedAssets,
    lastUpdated: Date.now(),
  };

  contextCache.set(projectId, context);
  return context;
}

/**
 * Invalidate the cache for a project (call after scrape/report updates).
 */
export function invalidateBrandContext(projectId: string): void {
  contextCache.delete(projectId);
}

/**
 * Build a BrandData object from BrandContext for prompt builders.
 */
export function contextToBrandData(ctx: BrandContext) {
  const rules = ctx.designRules as Record<string, unknown>;
  const typography = rules.typography as Record<string, string> | undefined;
  return {
    website_name: ctx.brandName,
    initials: ctx.initials,
    industry: ctx.industry,
    tone: ctx.tone,
    audience: ctx.targetAudience,
    style_descriptor: ctx.tone,
    industry_keywords: ctx.industryKeywords,
    primary_color: ctx.primaryColor,
    secondary_color: ctx.secondaryColor,
    secondary_colors: ctx.secondaryColor,
    accent_color: "complementary accent",
    font_style_primary: typography?.heading_font || "modern sans-serif",
    final_style_direction: ctx.tone,
  };
}
