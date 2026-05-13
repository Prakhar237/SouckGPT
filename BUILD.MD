# SouckGPT — AI-Powered Brand Intelligence Platform

> An intelligent brand research and identity generation platform powered by Gemini web scraping, Gemini Flash reasoning, and Nano Banana Pro 2 image generation — wrapped in a clean, Claude-inspired UI.

---

## Table of Contents

- [Overview](#overview)
- [Tech Stack](#tech-stack)
- [Architecture](#architecture)
- [Project Structure](#project-structure)
- [Environment Variables](#environment-variables)
- [Database Schema (Supabase)](#database-schema-supabase)
- [API Integrations](#api-integrations)
- [Feature Flows](#feature-flows)
- [UI/UX Specifications](#uiux-specifications)
- [Prompting Strategy](#prompting-strategy)
- [Backend Instructions](#backend-instructions)
- [Getting Started](#getting-started)
- [Known Constraints](#known-constraints)

---

## Overview

SouckGPT is a brand intelligence tool that takes a client's website URL, scrapes and analyzes it using Gemini, generates structured business insights, and then produces AI-powered brand identity assets — including logos, monograms, and full brand boards — using Nano Banana Pro 2 image generation.

Each client is organized as an individual **Project** in the sidebar. The experience is conversational, streaming, and animated — closely mirroring the UX of Claude and ChatGPT.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React + Tailwind CSS (bright/light theme) |
| Backend | Node.js / Next.js API Routes |
| Database | Supabase (PostgreSQL + Storage) |
| Web Scraping & Reasoning | Gemini 3.1 Pro Preview via Google Generative Language API |
| Image Generation | Nano Banana Pro 2 via `gemini-3.1-flash-image-preview` |
| Auth | Supabase Auth |
| File Storage | Supabase Storage Buckets |
| Streaming | Server-Sent Events (SSE) or `ReadableStream` |

---

## Architecture

```
User
 │
 ▼
SouckGPT Frontend (React)
 │
 ├── Sidebar: Projects per client
 ├── Chatbox: URL input / file upload / conversation
 └── Brand Output Panel: Logos, Brand Board, Edit options
         │
         ▼
   Next.js API Routes (Backend)
         │
         ├── /api/scrape        → Gemini 3.1 Pro Preview (web scrape + analyze)
         ├── /api/report        → Gemini 3.1 Pro Preview (updated report after user uploads)
         ├── /api/generate-logo → Nano Banana Pro 2 (text-to-image)
         ├── /api/generate-brand-board → Nano Banana Pro 2 (text-to-image)
         └── /api/modify-image  → Nano Banana Pro 2 (image-to-image)
         │
         ▼
   Supabase
         ├── projects table
         ├── scrape_reports table
         ├── brand_assets table
         └── Storage (uploaded files, generated images)
```

---

## Project Structure

```
souckgpt/
├── app/
│   ├── page.tsx                    # Main chat UI
│   ├── layout.tsx
│   └── api/
│       ├── scrape/route.ts         # Gemini scrape endpoint (streaming)
│       ├── report/route.ts         # Updated report after user uploads
│       ├── generate-logo/route.ts  # Nano Banana logo generation
│       ├── generate-brand-board/route.ts
│       └── modify-image/route.ts   # Image-to-image editing
│
├── components/
│   ├── Sidebar.tsx                 # Project list per client
│   ├── ChatBox.tsx                 # URL input + conversation thread
│   ├── MessageBubble.tsx           # Streamed message renderer
│   ├── AnimationOverlay.tsx        # "Scraping..." loading animations
│   ├── ImageGenerationLoader.tsx   # ChatGPT-style image generation animation
│   ├── BrandOutputCard.tsx         # Logo + Brand Board display
│   ├── FileUploadPrompt.tsx        # Post-scrape upload nudge
│   └── EditImageModal.tsx          # "Didn't like it? Modify" UI
│
├── lib/
│   ├── gemini.ts                   # Gemini API client (scrape + reason)
│   ├── nanoBanana.ts               # Nano Banana Pro 2 API client
│   ├── supabase.ts                 # Supabase client
│   ├── prompts.ts                  # All prompt templates (centralized)
│   └── streamUtils.ts              # SSE / ReadableStream helpers
│
├── types/
│   └── index.ts                    # TypeScript interfaces
│
├── .env.local
└── README.md
```

---

## Environment Variables

Create a `.env.local` file in the project root:

```env
# Gemini API (used for both scraping and image generation)
GEMINI_API_KEY=your_gemini_api_key_here

# Supabase
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key

# App
NEXT_PUBLIC_APP_NAME=SouckGPT
```

---

## Database Schema (Supabase)

Run the following SQL in your Supabase SQL editor to set up the backend:

### `projects` table

```sql
create table projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  name text not null,
  website_url text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

alter table projects enable row level security;

create policy "Users can manage their own projects"
  on projects for all
  using (auth.uid() = user_id);
```

### `scrape_reports` table

```sql
create table scrape_reports (
  id uuid primary key default gen_random_uuid(),
  project_id uuid references projects(id) on delete cascade,
  raw_scrape_report text,           -- Initial Gemini scrape output
  updated_report text,              -- Report after user uploads additional info
  website_name text,
  industry text,
  target_audience text,
  brand_tone text,
  initials text,
  primary_color text,
  secondary_color text,
  industry_keywords text,
  created_at timestamptz default now()
);

alter table scrape_reports enable row level security;

create policy "Users can manage their project reports"
  on scrape_reports for all
  using (
    exists (
      select 1 from projects
      where projects.id = scrape_reports.project_id
        and projects.user_id = auth.uid()
    )
  );
```

### `brand_assets` table

```sql
create table brand_assets (
  id uuid primary key default gen_random_uuid(),
  project_id uuid references projects(id) on delete cascade,
  asset_type text check (asset_type in ('logo', 'monogram', 'brand_board')),
  image_url text,                   -- Supabase Storage public URL
  prompt_used text,                 -- Full prompt sent to Nano Banana
  iteration integer default 1,      -- Tracks edit iterations
  created_at timestamptz default now()
);

alter table brand_assets enable row level security;

create policy "Users can manage their brand assets"
  on brand_assets for all
  using (
    exists (
      select 1 from projects
      where projects.id = brand_assets.project_id
        and projects.user_id = auth.uid()
    )
  );
```

### `uploaded_files` table

```sql
create table uploaded_files (
  id uuid primary key default gen_random_uuid(),
  project_id uuid references projects(id) on delete cascade,
  file_name text,
  file_type text,
  storage_path text,                -- Path in Supabase Storage bucket
  created_at timestamptz default now()
);

alter table uploaded_files enable row level security;

create policy "Users can manage their uploaded files"
  on uploaded_files for all
  using (
    exists (
      select 1 from projects
      where projects.id = uploaded_files.project_id
        and projects.user_id = auth.uid()
    )
  );
```

### Supabase Storage Buckets

Create two buckets in Supabase Storage:

```sql
-- Run via Supabase dashboard or API
insert into storage.buckets (id, name, public) values ('brand-assets', 'brand-assets', true);
insert into storage.buckets (id, name, public) values ('user-uploads', 'user-uploads', false);
```

Storage RLS policies for `brand-assets` (public read, authenticated write):

```sql
create policy "Public read for brand assets"
  on storage.objects for select
  using (bucket_id = 'brand-assets');

create policy "Authenticated users can upload brand assets"
  on storage.objects for insert
  with check (bucket_id = 'brand-assets' and auth.role() = 'authenticated');
```

---

## API Integrations

### 1. Gemini 3.1 Pro Preview — Web Scraping & Reasoning

Used for scraping website content and generating structured business intelligence reports.

**Endpoint:**
```
POST https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-pro-preview:generateContent
Header: x-goog-api-key: $GEMINI_API_KEY
```

**Streaming:** Use `streamGenerateContent` variant of the endpoint for token-by-token streaming. Pipe the response through SSE to the frontend.

**Example API call (lib/gemini.ts):**
```typescript
const response = await fetch(
  `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-pro-preview:streamGenerateContent?alt=sse`,
  {
    method: "POST",
    headers: {
      "x-goog-api-key": process.env.GEMINI_API_KEY!,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
    }),
  }
);
```

---

### 2. Nano Banana Pro 2 — Image Generation

Used for logo, monogram, and brand board generation via text-to-image and image-to-image.

**Model:** `gemini-3.1-flash-image-preview`

**Endpoint:**
```
POST https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-flash-image-preview:generateContent
Header: x-goog-api-key: $GEMINI_API_KEY
```

**Text-to-Image (lib/nanoBanana.ts):**
```typescript
const response = await fetch(
  `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-flash-image-preview:generateContent`,
  {
    method: "POST",
    headers: {
      "x-goog-api-key": process.env.GEMINI_API_KEY!,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      contents: [{
        parts: [{ text: imagePrompt }]
      }]
    }),
  }
);
```

**Image-to-Image (for "Modify" flow):**
```typescript
body: JSON.stringify({
  contents: [{
    parts: [
      { text: modificationPrompt },
      {
        inline_data: {
          mime_type: "image/jpeg",
          data: base64ImageData,     // base64 of existing generated image
        }
      }
    ]
  }]
})
```

After receiving the image response, extract the base64 image data, upload it to Supabase Storage, and return the public URL to the frontend.

---

## Feature Flows

### Flow 1: Website Scraping

1. User pastes a URL into the chat input and hits enter.
2. Frontend triggers animated overlay with rotating messages:
   - `"Scraping website..."`
   - `"Cooking Something 🍳"`
   - `"Researching your brand..."`
   - `"Connecting the dots..."`
   - `"Almost there..."`
3. Backend calls Gemini 3.1 Pro Preview with the scraping prompt (see Prompting Strategy).
4. Response is streamed token-by-token to the frontend via SSE.
5. Message renders progressively — new tokens appear as they arrive, just like Claude/ChatGPT.
6. At the end of the streamed response, append the disclaimer:

   > ⚠️ *Please Note: Scraped data performance depends on website SEO, meta tags, and page structure.*

7. Save the full report to `scrape_reports` table in Supabase.
8. After a short pause, the assistant sends a follow-up message:

   > *"Hey! Why don't you add some more info for better context? You can upload images, PDFs, or any documents about this business 📎"*

---

### Flow 2: User Uploads Additional Context

1. User uploads files (images, PDFs, docs) via the file upload button.
2. Files are uploaded to Supabase Storage (`user-uploads` bucket).
3. File metadata is saved to `uploaded_files` table.
4. Backend calls Gemini with the updated context prompt (see Prompting Strategy).
5. Response streams as before.
6. Updated report is saved to `scrape_reports.updated_report` column.

---

### Flow 3: Logo / Monogram Generation

1. After the updated report, the assistant prompts:

   > *"Want me to generate a logo or monogram for this brand? I'll use everything I've learned about them 🎨"*

2. User confirms (or provides additional input).
3. Backend fills the monogram prompt template with values extracted from the scrape report.
4. Image generation loading animation plays (spinner + pulsing gradient, similar to ChatGPT's DALL-E UX).
5. Nano Banana Pro 2 generates the image.
6. Generated image base64 is uploaded to Supabase Storage (`brand-assets` bucket).
7. Image URL and prompt are saved to `brand_assets` table.
8. Frontend displays the image with two buttons:
   - **Download**
   - **Didn't like it? Modify →** (opens the edit modal)

---

### Flow 4: Brand Board Generation

1. After logo generation, the assistant prompts:

   > *"Should I put together a full brand identity board? I can include logo, typography, color palette, and visual examples — all in one image."*

2. User can optionally add their own creative direction input.
3. Backend merges website data + user input into the brand board prompt template.
4. Same animation and streaming pattern as logo generation.
5. Image displayed with Download + Modify options.

---

### Flow 5: Image Modification (Image-to-Image)

1. User clicks **"Didn't like it? Modify →"**
2. A modal opens with a text input: *"What would you like to change?"*
3. User describes changes (e.g., "Make the colors darker", "Use a serif font instead").
4. Backend sends the existing image (as base64) + modification instructions to Nano Banana Pro 2 image-to-image endpoint.
5. New image is generated, uploaded to Supabase Storage, and saved with `iteration + 1`.
6. Updated image replaces the previous one in the UI (with smooth fade transition).

---

## UI/UX Specifications

### Theme

- **Bright/light theme** — white background, subtle grays, clean typography
- Primary accent color: `#6C47FF` (deep violet — inspired by SaaS tools)
- Font: `Inter` or `Geist`
- Rounded corners throughout (`rounded-2xl`)
- Subtle box shadows on cards and panels

### Sidebar

- Lists all Projects (one per client)
- Each project shows: client name, website URL (truncated), last updated timestamp
- "New Project" button at the top
- Active project highlighted with accent color
- Project data persisted in Supabase `projects` table

### Chat Interface

- Full-width message thread
- User messages: right-aligned, filled bubble
- Assistant messages: left-aligned, plain text with streaming cursor (`▌`)
- Smooth scroll to bottom on new tokens
- Loading states use animated skeleton or typing indicator
- File upload via paperclip icon in the input bar (supports: PNG, JPG, PDF, DOCX)

### Image Output Cards

- Generated images displayed in a rounded card
- Two action buttons below each image: **Download** | **Didn't like it? Modify →**
- Modify button opens a slide-up modal
- Image generation loading: pulsing gradient overlay with spinner + status text ("Generating your brand identity...")

### Scraping Animation

Cycle through these messages with a fade-in/fade-out animation (~1.5s per message):

```
"Scraping website..."
"Cooking Something 🍳"
"Researching your brand..."
"Studying the competition..."
"Connecting the dots..."
"Building your report..."
"Almost there..."
```

---

## Prompting Strategy

All prompts live in `lib/prompts.ts` for easy editing and version control.

### Scraping Prompt

```typescript
export const buildScrapePrompt = (websiteUrl: string) => `
You are a senior brand strategist and business analyst. Please study and scrape this website in detail: ${websiteUrl}

Provide a comprehensive structured report covering:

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

Format the report in clean markdown with clear sections and bullet points.
`;
```

### Updated Report Prompt (after user uploads)

```typescript
export const buildUpdatedReportPrompt = (
  previousReport: string,
  additionalContext: string
) => `
You are a senior brand strategist. You previously analyzed a brand and produced the following report:

---
${previousReport}
---

The client has now provided additional context and materials:

${additionalContext}

Please produce an updated, enriched brand intelligence report. Begin your response with:
"Thanks for the updated info! From what I understand..."

Then provide a refined version of the full report incorporating the new information. Highlight any changes or new insights from the additional materials. Format in clean markdown.
`;
```

### Monogram / Logo Prompt (Nano Banana Pro 2)

```typescript
export const buildMonogramPrompt = (data: BrandData) => `
Design a clean, professional monogram logo based on the brand identity derived from the website data.

Brand Name: ${data.website_name}
Monogram Letters: ${data.initials}
Industry: ${data.industry}
Brand Personality: ${data.tone} (e.g., modern, luxury, minimal, bold, futuristic)
Target Audience: ${data.audience}

Design Style:
- Create a distinctive monogram using the letters "${data.initials}"
- Style should reflect ${data.tone} and align with ${data.industry}
- Use a ${data.style_descriptor} aesthetic (e.g., geometric, serif elegance, tech-inspired, calligraphic)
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
A polished, modern monogram logo suitable for branding, app icons, and website headers.
`;
```

### Brand Board Prompt (Nano Banana Pro 2)

```typescript
export const buildBrandBoardPrompt = (data: BrandData, userInput: string) => `
Create a cohesive brand identity board in a single image based on the following inputs.

Brand Name: ${data.website_name}
Industry: ${data.industry}
Brand Personality: ${data.tone} + ${userInput}
Target Audience: ${data.audience}

Creative Direction:
- Merge insights from the website data and user intent to define a strong visual identity
- Style should feel ${data.final_style_direction} (e.g., modern luxury, playful tech, minimalist premium, bold startup)

Include in the Brand Board (well-organized layout):

1. Logo / Monogram:
   - A clean monogram using "${data.initials}"
   - Styled according to the brand personality

2. Typography System:
   - Primary Font: ${data.font_style_primary} (e.g., modern sans-serif, elegant serif, futuristic display)
   - Secondary Font: complementary font for body text
   - Show sample text (brand name + tagline)

3. Color Palette:
   - Primary color: ${data.primary_color}
   - Secondary colors: ${data.secondary_colors}
   - Accent color: ${data.accent_color}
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
A polished, modern brand identity board showing logo, typography, color palette, and visual direction in a single cohesive image.
`;
```

### Image Modification Prompt (Image-to-Image)

```typescript
export const buildModifyPrompt = (userChanges: string) =>
  `In this image please make these changes: ${userChanges}. Maintain the overall brand identity, quality, and style of the original. Keep all other elements intact and only modify what has been requested. Ensure the output remains a high-quality, professional branding asset.`;
```

---

## Backend Instructions

### Supabase MCP Integration

Since you have the Supabase MCP connected, Claude Code can directly interact with your Supabase project. Use the MCP for:

- Creating and running migrations (tables, RLS policies, storage buckets)
- Querying data for debugging
- Uploading test assets to Storage buckets
- Inspecting table schemas

When using Supabase MCP in Claude Code, reference your project by its connection string or project ref. All schema changes should be applied as SQL migrations (not via the dashboard) so they are reproducible.

### Streaming Architecture

The scraping response must stream token-by-token. Use this pattern in your Next.js API route:

```typescript
// app/api/scrape/route.ts
export async function POST(req: Request) {
  const { url, projectId } = await req.json();
  const prompt = buildScrapePrompt(url);

  const geminiStream = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-pro-preview:streamGenerateContent?alt=sse`,
    {
      method: "POST",
      headers: {
        "x-goog-api-key": process.env.GEMINI_API_KEY!,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
    }
  );

  // Pipe Gemini SSE stream directly to client
  return new Response(geminiStream.body, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    },
  });
}
```

### Image Upload to Supabase Storage

After Nano Banana Pro 2 returns a base64 image:

```typescript
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

const uploadGeneratedImage = async (
  base64Data: string,
  projectId: string,
  assetType: "logo" | "brand_board"
) => {
  const buffer = Buffer.from(base64Data, "base64");
  const fileName = `${projectId}/${assetType}-${Date.now()}.jpg`;

  const { data, error } = await supabase.storage
    .from("brand-assets")
    .upload(fileName, buffer, { contentType: "image/jpeg", upsert: false });

  if (error) throw error;

  const { data: urlData } = supabase.storage
    .from("brand-assets")
    .getPublicUrl(fileName);

  return urlData.publicUrl;
};
```

### Extracted Brand Data Parsing

After the scrape report is generated, run a second, lightweight Gemini call to extract structured fields:

```typescript
const extractionPrompt = `
From the following brand report, extract these fields as a JSON object only (no markdown, no explanation):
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

Brand Report:
${fullReport}
`;
```

Save these extracted fields to the `scrape_reports` table for use in image generation prompts.

---

## Getting Started

```bash
# 1. Clone the repo
git clone https://github.com/your-org/souckgpt.git
cd souckgpt

# 2. Install dependencies
npm install

# 3. Set up environment variables
cp .env.example .env.local
# Fill in GEMINI_API_KEY, Supabase credentials

# 4. Run Supabase migrations
# Using Supabase MCP in Claude Code — run each SQL block from the Database Schema section above
# Or use Supabase CLI:
supabase db push

# 5. Start the dev server
npm run dev
```

---

## Known Constraints

- **Scrape quality depends on website structure.** Sites with heavy JavaScript rendering, paywalls, or poor SEO metadata will produce lower-quality reports. The disclaimer at the end of every scrape response addresses this.
- **Image generation is not streamed.** The Nano Banana Pro 2 endpoint returns a complete response. Use a loading animation (pulsing gradient + spinner) while waiting.
- **File parsing for uploaded PDFs and DOCX** should be done server-side before sending to Gemini. Extract text content and pass it as plain text in the prompt. Use `pdf-parse` for PDFs and `mammoth` for DOCX files.
- **Base64 image size limits.** Large images sent for image-to-image modification should be resized to a maximum of 1024×1024 before encoding to avoid API payload limits.
- **Supabase RLS** is enabled on all tables. Ensure your API routes use the `service_role` key (server-side only, never exposed to the client) when performing write operations.

---

*Built with Claude Code · Powered by Gemini & Nano Banana Pro 2 · Backend by Supabase*