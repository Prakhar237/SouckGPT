# SouckGPT

AI-powered brand intelligence platform — Claude-style chat UI in a bright theme, with Gemini web scraping, Gemini Flash reasoning, and Nano Banana Pro 2 image generation.

## Quick start

```bash
npm install
npm run dev
```

Open http://localhost:3000

## Required env

Edit `.env.local` (already scaffolded with Supabase URL + anon key):

```
GEMINI_API_KEY=...                 # required for scraping + image gen
SUPABASE_SERVICE_ROLE_KEY=...      # required for server-side writes (bypasses RLS for prototype)
```

The Supabase project (`thxfkhleqsvpttdehfec`) already has all tables and storage buckets applied via migration. Pull the service role key from the Supabase dashboard → Settings → API.

## Flow

1. Create a new project (client) from the sidebar.
2. Paste any website URL into the chat → streaming brand intelligence report appears, ending with the SEO disclaimer.
3. Assistant prompts for additional files (PDF/DOCX/images supported) — extracted text is fed back into Gemini for an updated report.
4. Generate logo / monogram (Nano Banana Pro 2 text-to-image).
5. Generate full brand identity board.
6. "Didn't like it? Modify" runs image-to-image with the original asset + user changes.

## Stack

- Next.js 14 (App Router) + Tailwind CSS bright theme (`#6C47FF` accent, Inter)
- Supabase (Postgres + Storage `brand-assets`, `user-uploads`)
- Gemini 3.1 Pro Preview via `streamGenerateContent?alt=sse`
- Nano Banana Pro 2 via `gemini-3.1-flash-image-preview`
- `pdf-parse` + `mammoth` for file text extraction

## Notes

- RLS policies were skipped for the prototype since there's no auth yet; service role key is used for all writes. Add Supabase Auth before shipping.
- Image generation isn't streamed — a pulsing gradient loader plays while Nano Banana renders.
