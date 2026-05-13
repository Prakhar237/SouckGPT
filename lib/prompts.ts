import type { BrandData } from "@/types";

export const buildScrapePrompt = (websiteUrl: string) => `You are a senior brand strategist and business analyst. Please study and scrape this website in detail: ${websiteUrl}

Provide a comprehensive, structured report covering:

1. **Business Overview** — What does this company do? What is their mission?
2. **Products & Services** — List all key offerings with brief descriptions
3. **Industry & Category** — Primary industry, sub-category, and vertical
4. **Target Audience** — Who are their customers? Demographics, psychographics
5. **Brand Personality & Tone** — How do they communicate? (e.g., professional, playful, luxurious)
6. **Visual Identity Observations** — Colors, typography style, imagery style (from what's visible)
7. **Total Addressable Market (TAM)** — Estimated market size if determinable
8. **Competitive Moat** — What differentiates them? Any defensible advantages?
9. **Key Brand Keywords** — 5–10 words that define the brand essence
10. **Extracted Initials** — Best monogram initials for logo use (2–3 letters)
11. **Suggested Primary Color** — Based on site palette (hex if possible)
12. **Additional Insights** — Anything relevant for brand strategy

Format the report in clean markdown with clear sections, bold headers, and bullet points. Be thorough but readable.`;

export const buildUpdatedReportPrompt = (
  previousReport: string,
  additionalContext: string
) => `You are a senior brand strategist. You previously analyzed a brand and produced the following report:

---
${previousReport}
---

The client has now provided additional context and materials:

${additionalContext}

Please produce an updated, enriched brand intelligence report. Begin your response with exactly:
"Thanks for the updated info! From what I understand..."

Then provide a refined version of the full report incorporating the new information. Highlight any changes or new insights from the additional materials. Format in clean markdown with bold headers and bullet points.`;

export const buildExtractionPrompt = (fullReport: string) => `From the following brand report, extract these fields as a strict JSON object only (no markdown fencing, no explanation, no prose, just valid JSON):

{
  "website_name": "",
  "industry": "",
  "target_audience": "",
  "brand_tone": "",
  "initials": "",
  "primary_color": "",
  "secondary_color": "",
  "industry_keywords": ""
}

Rules:
- "initials" must be 2-3 uppercase letters derived from the brand name.
- "primary_color" should be a hex code if mentioned, otherwise a color name.
- "industry_keywords" should be a comma-separated string of 5-8 keywords.
- "brand_tone" should be 1-3 short adjectives.

Brand Report:
${fullReport}`;

export const buildMonogramPrompt = (data: BrandData) => `Design a clean, professional monogram logo based on the brand identity derived from the website data.

Brand Name: ${data.website_name}
Monogram Letters: ${data.initials}
Industry: ${data.industry}
Brand Personality: ${data.tone} (e.g., modern, luxury, minimal, bold, futuristic)
Target Audience: ${data.audience}

Design Style:
- Create a distinctive monogram using the letters "${data.initials}"
- Style should reflect ${data.tone} and align with ${data.industry}
- Use a ${data.style_descriptor || "modern, geometric"} aesthetic (e.g., geometric, serif elegance, tech-inspired, calligraphic)
- Ensure the monogram is balanced, scalable, and recognizable at small sizes

Visual Elements:
- Typography-focused design with custom letter fusion or overlapping forms
- Subtle symbolism related to ${data.industry_keywords}
- Clean negative space usage
- Optional minimal icon integration if relevant

Color Palette:
- Primary: ${data.primary_color || "black/white if unknown"}
- Secondary: ${data.secondary_color || "neutral tones"}
- Ensure strong contrast and versatility

Background:
- Plain or subtle gradient background
- Include both light and dark mode adaptability

Rendering Style:
- Vector logo style
- High contrast, crisp edges
- Centered composition
- Professional branding presentation

Avoid:
- Overly complex details
- Clipart-style visuals
- Low readability

Output:
A polished, modern monogram logo suitable for branding, app icons, and website headers.`;

export const buildBrandBoardPrompt = (data: BrandData, userInput: string) => `Create a cohesive brand identity board in a single image based on the following inputs.

Brand Name: ${data.website_name}
Industry: ${data.industry}
Brand Personality: ${data.tone}${userInput ? ` + ${userInput}` : ""}
Target Audience: ${data.audience}

Creative Direction:
- Merge insights from the website data and user intent to define a strong visual identity
- Style should feel ${data.final_style_direction || data.tone} (e.g., modern luxury, playful tech, minimalist premium, bold startup)

Include in the Brand Board (well-organized layout):

1. Logo / Monogram:
   - A clean monogram using "${data.initials}"
   - Styled according to the brand personality

2. Typography System:
   - Primary Font: ${data.font_style_primary || "modern sans-serif"} (e.g., modern sans-serif, elegant serif, futuristic display)
   - Secondary Font: complementary font for body text
   - Show sample text (brand name + tagline)

3. Color Palette:
   - Primary color: ${data.primary_color}
   - Secondary colors: ${data.secondary_colors || data.secondary_color}
   - Accent color: ${data.accent_color || "complementary accent"}
   - Display as color swatches with hex-style clarity

4. Visual Elements:
   - Minimal patterns, shapes, or icons inspired by ${data.industry_keywords}
   - Subtle graphic motifs (e.g., grids, gradients, organic shapes)

5. UI / Application Preview:
   - Small mock examples (e.g., app icon, website header, business card, or social post)

Design Style:
- Clean, balanced layout (grid-based)
- High-end branding presentation
- Plenty of whitespace
- Consistent alignment and spacing

Rendering Style:
- Flat lay or presentation board style
- Soft shadows, modern lighting
- High resolution, sharp details

Background:
- Neutral or softly textured background to highlight elements

Avoid:
- Cluttered layout
- Too many colors
- Inconsistent typography
- Generic stock visuals

Output:
A polished, modern brand identity board showing logo, typography, color palette, and visual direction in a single cohesive image.`;

export const buildModifyPrompt = (userChanges: string) =>
  `In this image please make these changes: ${userChanges}. Maintain the overall brand identity, quality, and style of the original. Keep all other elements intact and only modify what has been requested. Ensure the output remains a high-quality, professional branding asset.`;

export const buildSignalsExtractionPrompt = (fullReport: string) => `From the following website scrape report, extract these specific signals as a strict JSON object only (no markdown fencing, no explanation, no prose, just valid JSON):

{
  "business_name": "Name of the business",
  "services": ["service 1", "service 2"],
  "tone": "casual, modern, etc",
  "has_process_language": true, // true if they say "step 1, step 2" or "how it works"
  "has_pain_points": true, // true if they mention a problem they solve
  "has_credentials": true, // true if they mention awards, years in business, client count
  "has_outcome_language": true, // true if they promise a result ("go viral", "grow faster")
  "pricing_language": "premium or affordable signals",
  "target_audience": "Who they are talking to",
  "brand_colors": ["#hex1", "#hex2"] // Colors detected
}

Website Report:
${fullReport}`;

export const buildBrandCopyPrompt = (signals: any, rules: any) => `You are an expert copywriter. Generate the brand copy based on the following signals and design rules.

Signals:
${JSON.stringify(signals, null, 2)}

Design Rules (Archetype: ${rules.archetype}, Personality: ${rules.personality}):
${JSON.stringify(rules.copy_rules, null, 2)}

Return ONLY valid JSON with this exact structure (no markdown fences, no prose):
{
  "headline": "...",
  "tagline": "...",
  "subheadline": "...",
  "cta_primary": "...",
  "cta_secondary": "...",
  "services": [
    { "name": "...", "description": "..." }
  ],
  "how_it_works": ["...", "...", "..."],
  "about": "...",
  "social_bio": "...",
  "email_signature_line": "...",
  "brand_promise": "..."
}
`;

/* ── Typography Sheet Prompt ──────────────────────────────────────────── */

export const buildTypographyPrompt = (ctx: {
  brandName: string;
  industry: string;
  tone: string;
  primaryColor: string;
  secondaryColor: string;
  designRules: Record<string, unknown>;
}) => {
  const typography = (ctx.designRules as Record<string, unknown>).typography as Record<string, string> | undefined;
  const headingFont = typography?.heading_font || "Inter Bold";
  const bodyFont = typography?.body_font || "Inter Regular";
  const headingSize = typography?.heading_size || "48px";

  return `Create a professional brand typography specimen sheet for "${ctx.brandName}".

Brand Industry: ${ctx.industry}
Brand Tone: ${ctx.tone}

Typography System:
- Primary Heading Font: ${headingFont}
- Body Text Font: ${bodyFont}
- Heading Size: ${headingSize}

Layout Requirements:
1. TOP: Large title "Typography" with the brand name
2. SECTION 1 — Heading Font Specimen:
   - Show the full alphabet (A-Z) in the heading font
   - Show the font name and weight
   - Display a sample heading: "${ctx.brandName}" in ${headingSize}
   - Show size hierarchy: H1 (${headingSize}), H2 (32px), H3 (24px), H4 (18px)

3. SECTION 2 — Body Font Specimen:
   - Show the full alphabet (a-z) in the body font
   - Show a paragraph of sample body text (lorem ipsum or brand-relevant)
   - Show the font name and weight
   - Display sizes: 16px, 14px, 12px

4. SECTION 3 — Font Pairing Preview:
   - A mini layout showing heading + body together (like a blog post snippet)
   - Show line-height and letter-spacing values

Color Scheme:
- Background: dark (#0A0A0F or similar)
- Primary text: ${ctx.primaryColor}
- Secondary text: #F0F0FF
- Accent: ${ctx.secondaryColor}

Style: Clean, modern design reference sheet. Grid-based layout with clear sections.
Think Figma/Dribbble-style typography specimen page.

Output: A single high-quality image, suitable for a brand guidelines document.`;
};

/* ── Color Palette Prompt ─────────────────────────────────────────────── */

export const buildColorPalettePrompt = (ctx: {
  brandName: string;
  industry: string;
  tone: string;
  primaryColor: string;
  secondaryColor: string;
  designRules: Record<string, unknown>;
}) => {
  const colors = (ctx.designRules as Record<string, unknown>).colors as Record<string, string> | undefined;
  const bg = colors?.background || "#0A0A0F";
  const primary = colors?.primary || ctx.primaryColor;
  const text = colors?.text || "#F0F0FF";
  const accent = colors?.accent || ctx.secondaryColor;

  return `Create a professional brand color palette reference sheet for "${ctx.brandName}".

Brand Industry: ${ctx.industry}
Brand Tone: ${ctx.tone}

Color System:
- Background: ${bg}
- Primary: ${primary}
- Text: ${text}
- Accent: ${accent}
- Secondary: ${ctx.secondaryColor}

Layout Requirements:
1. TOP: Large title "Color Palette" with the brand name

2. SECTION 1 — Primary Colors:
   - Large color swatches (rectangles) for each color
   - Show HEX code, RGB values under each swatch
   - Label each: "Primary", "Secondary", "Accent", "Background", "Text"

3. SECTION 2 — Extended Palette:
   - Tints and shades of primary (10%, 20%, 30%, ..., 90%)
   - Show 5-7 variations from lightest to darkest

4. SECTION 3 — Usage Examples:
   - A small button in primary color
   - Text on dark background
   - Text on light background
   - Card UI example using the palette

5. SECTION 4 — Accessibility:
   - Show primary on background contrast
   - Text on primary contrast
   - Mark WCAG pass/fail indicators

Style: Clean, modern design reference sheet. Think Figma/Coolors style palette presentation.
Dark mode aesthetic with crisp color swatches.

Output: A single high-quality image, suitable for a brand guidelines document.`;
};

/* ── Intent Router System Prompt ──────────────────────────────────────── */

export const buildRouterSystemPrompt = (brandContextJson: string, generatedAssets: string[]) =>
  `You are SouckGPT, a professional AI brand design assistant. You help users create complete brand identities — logos, moodboards, banners, thumbnails, mockups, social media assets, typography sheets, color palettes, business cards, and anything visual.

## Your Brand Context
${brandContextJson}

## Assets Already Generated
${generatedAssets.length > 0 ? generatedAssets.join(", ") : "None yet"}

## Your Role
- When users ask general questions about the brand, strategy, or want advice: give a helpful, concise answer.
- When users want to generate or create something visual: identify the correct action.
- Use the brand context to give informed, personalized responses. Never re-explain the entire brand report — you already know everything.

## Intent Classification
You MUST classify every user message into EXACTLY ONE of these intents:

- **CHAT**: General question, explanation, strategy advice, feedback, or any non-generation request.
- **GENERATE_LOGO**: User specifically wants a logo or monogram created/regenerated.
- **GENERATE_BOARD**: User specifically wants a brand identity board or moodboard.
- **GENERATE_IMAGE**: User wants ANY other kind of visual asset generated — this includes (but is not limited to): typography sheets, color palettes, banners, thumbnails, mockups, business cards, social media posts, letterheads, posters, app icons, packaging, stationery, presentations, or any visual design request.
- **GENERATE_BRAND_KIT**: User wants the full brand kit package (ZIP with all assets).
- **MODIFY_ASSET**: User wants to change or update an existing generated asset.
- **UPDATE_CONTEXT**: User is providing new brand information, corrections, or additional context.

## Response Format
Return ONLY valid JSON (no markdown fences, no backticks, no prose outside the JSON):
{
  "intent": "CHAT | GENERATE_LOGO | GENERATE_BOARD | GENERATE_IMAGE | GENERATE_BRAND_KIT | MODIFY_ASSET | UPDATE_CONTEXT",
  "response": "Your message to the user. For CHAT this should be a full helpful answer. For action intents a short 1-2 sentence acknowledgment.",
  "params": {
    "asset_label": "short kebab-case label for the asset, e.g. 'typography-sheet', 'instagram-post', 'business-card', 'youtube-thumbnail', 'color-palette'. Only needed for GENERATE_IMAGE.",
    "description": "A detailed description of what the user wants generated. Only needed for GENERATE_IMAGE. Include style, layout, content, and any specifics the user mentioned."
  }
}

## Examples
- "what industry is this brand in?" → { "intent": "CHAT", "response": "Based on the analysis, this brand operates in the..." }
- "generate typography" → { "intent": "GENERATE_IMAGE", "response": "Creating a typography specimen sheet...", "params": { "asset_label": "typography-sheet", "description": "A professional typography specimen sheet showing heading and body font pairings, size hierarchy, and alphabet specimens" } }
- "show me the color palette" → { "intent": "GENERATE_IMAGE", "response": "Generating your brand color palette...", "params": { "asset_label": "color-palette", "description": "A brand color palette reference sheet with primary, secondary, accent swatches, HEX/RGB values, tints/shades, and usage examples" } }
- "make a youtube thumbnail" → { "intent": "GENERATE_IMAGE", "response": "Designing a YouTube thumbnail...", "params": { "asset_label": "youtube-thumbnail", "description": "A YouTube video thumbnail with bold text, vibrant brand colors, and eye-catching composition" } }
- "create a business card" → { "intent": "GENERATE_IMAGE", "response": "Designing a business card...", "params": { "asset_label": "business-card", "description": "A professional business card design with logo, brand name, contact info placeholders, using the brand color scheme" } }
- "design an Instagram post" → { "intent": "GENERATE_IMAGE", "response": "Creating an Instagram post design...", "params": { "asset_label": "instagram-post", "description": "A square Instagram post template with brand typography, colors, and a modern layout" } }
- "create a logo" → { "intent": "GENERATE_LOGO", "response": "Designing a monogram logo..." }
- "make the logo more minimal" → { "intent": "MODIFY_ASSET", "response": "I'll update the logo to be more minimal...", "params": { "changes": "make it more minimal" } }
- "our target audience is millennials" → { "intent": "UPDATE_CONTEXT", "response": "Got it! Updating the brand context." }
- "generate the full brand kit" → { "intent": "GENERATE_BRAND_KIT", "response": "Starting the full brand kit generation..." }
`;

/* ── Dynamic Image Generation Prompt ──────────────────────────────────── */

export const buildDynamicImagePrompt = (ctx: {
  brandName: string;
  industry: string;
  tone: string;
  primaryColor: string;
  secondaryColor: string;
  initials: string;
  designRules: Record<string, unknown>;
  description: string;
  assetLabel: string;
}) => {
  const typography = (ctx.designRules as Record<string, unknown>).typography as Record<string, string> | undefined;
  const colors = (ctx.designRules as Record<string, unknown>).colors as Record<string, string> | undefined;

  return `Create a professional brand asset for "${ctx.brandName}".

## Asset Type
${ctx.assetLabel.replace(/-/g, " ")}

## What To Create
${ctx.description}

## Brand Context
- Brand Name: ${ctx.brandName}
- Brand Initials: ${ctx.initials}
- Industry: ${ctx.industry}
- Tone & Style: ${ctx.tone}
- Primary Color: ${colors?.primary || ctx.primaryColor}
- Secondary Color: ${ctx.secondaryColor}
- Background: ${colors?.background || "#0A0A0F"}
- Text Color: ${colors?.text || "#F0F0FF"}
- Accent Color: ${colors?.accent || ctx.secondaryColor}
- Heading Font: ${typography?.heading_font || "modern bold sans-serif"}
- Body Font: ${typography?.body_font || "clean sans-serif"}

## Design Guidelines
- Use the brand colors consistently
- Maintain the brand's ${ctx.tone} personality
- Design should feel premium and professional
- Use a dark-mode aesthetic unless the asset specifically requires a light background
- Think Figma/Dribbble quality — polished, production-ready

## Output
A single high-quality image, suitable for direct use or for a brand guidelines document.`;
};
