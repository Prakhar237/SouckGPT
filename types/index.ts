export interface Project {
  id: string;
  user_id: string | null;
  name: string;
  website_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface ScrapeReport {
  id: string;
  project_id: string;
  raw_scrape_report: string | null;
  updated_report: string | null;
  website_name: string | null;
  industry: string | null;
  target_audience: string | null;
  brand_tone: string | null;
  initials: string | null;
  primary_color: string | null;
  secondary_color: string | null;
  industry_keywords: string | null;
  created_at: string;
}

export interface BrandAsset {
  id: string;
  project_id: string;
  asset_type: string;
  image_url: string;
  prompt_used: string;
  iteration: number;
  created_at: string;
}

export interface UploadedFile {
  id: string;
  project_id: string;
  file_name: string;
  file_type: string;
  storage_path: string;
  extracted_text: string | null;
  created_at: string;
}

export interface Message {
  id: string;
  project_id: string;
  role: "user" | "assistant" | "system";
  content: string;
  message_type: "text" | "image" | "file" | "system";
  metadata: Record<string, unknown> | null;
  created_at: string;
}

export interface BrandData {
  website_name: string;
  initials: string;
  industry: string;
  tone: string;
  audience: string;
  style_descriptor: string;
  industry_keywords: string;
  primary_color: string;
  secondary_color: string;
  accent_color?: string;
  font_style_primary?: string;
  final_style_direction?: string;
  secondary_colors?: string;
}

/* ── Brand Context Cache ──────────────────────────────────────────────── */

export interface BrandContext {
  projectId: string;
  brandName: string;
  industry: string;
  targetAudience: string;
  tone: string;
  initials: string;
  primaryColor: string;
  secondaryColor: string;
  industryKeywords: string;
  archetype: string;
  personality: string;
  designRules: Record<string, unknown>;
  rawReportExcerpt: string;
  generatedAssets: string[];
  lastUpdated: number;
}

/* ── Chat Intent Router ───────────────────────────────────────────────── */

export type ChatIntent =
  | "CHAT"
  | "GENERATE_LOGO"
  | "GENERATE_BOARD"
  | "GENERATE_IMAGE"
  | "GENERATE_BRAND_KIT"
  | "MODIFY_ASSET"
  | "UPDATE_CONTEXT";

export interface ChatResponse {
  intent: ChatIntent;
  response: string;
  params?: Record<string, unknown>;
}
