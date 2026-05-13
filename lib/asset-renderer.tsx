import { ImageResponse } from "next/og";

/* ────────────────────────────────────────────────────────────────────────────
 * IMPORTANT — Satori rules:
 *   • Every <div> with >1 child MUST have display:"flex" or display:"none".
 *   • No shorthand "border" — use borderWidth + borderColor + borderStyle.
 *   • No "gap" — use margin on children instead.
 *   • Only absolute/relative positioning, no "transform".
 * ────────────────────────────────────────────────────────────────────────── */

export async function renderBusinessCard(
  copy: Record<string, string>,
  rules: ReturnType<any>,
  logoUrl: string | null
): Promise<ArrayBuffer> {
  const bg = rules.colors.background;
  const primary = rules.colors.primary;
  const text = rules.colors.text;
  const accent = rules.colors.accent;

  const res = new ImageResponse(
    (
      <div
        style={{
          width: "1050px",
          height: "600px",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: bg,
          color: text,
          fontFamily: "Inter, sans-serif",
          padding: "60px",
        }}
      >
        {/* logo area */}
        <div style={{ display: "flex", alignItems: "center" }}>
          {logoUrl ? (
            <img
              src={logoUrl}
              width="100"
              height="100"
              style={{ objectFit: "contain" }}
            />
          ) : (
            <div
              style={{
                display: "flex",
                fontSize: "36px",
                fontWeight: "bold",
                color: primary,
              }}
            >
              {String(copy.brand_promise ?? "").substring(0, 2) || "BR"}
            </div>
          )}
        </div>

        {/* name + title */}
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", fontSize: "34px", fontWeight: "bold" }}>
            Jane Doe
          </div>
          <div
            style={{ display: "flex", fontSize: "22px", color: accent, marginTop: "8px" }}
          >
            Founder &amp; CEO
          </div>
        </div>

        {/* contact */}
        <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end" }}>
          <div style={{ display: "flex", fontSize: "18px" }}>hello@brand.com</div>
          <div
            style={{ display: "flex", fontSize: "18px", color: primary, marginTop: "6px" }}
          >
            www.brand.com
          </div>
        </div>
      </div>
    ),
    { width: 1050, height: 600 }
  );
  return await res.arrayBuffer();
}

export async function renderInstagramPost(
  copy: Record<string, string>,
  rules: ReturnType<any>,
  logoUrl: string | null
): Promise<ArrayBuffer> {
  const bg = rules.colors.background;
  const primary = rules.colors.primary;
  const text = rules.colors.text;

  const res = new ImageResponse(
    (
      <div
        style={{
          width: "1080px",
          height: "1080px",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          alignItems: "center",
          backgroundColor: bg,
          color: text,
          fontFamily: "Inter, sans-serif",
          padding: "100px",
        }}
      >
        <div
          style={{
            display: "flex",
            fontSize: "64px",
            fontWeight: "bold",
            lineHeight: 1.2,
            textAlign: "center",
            marginBottom: "30px",
          }}
        >
          {String(copy.headline ?? "Your Brand Headline")}
        </div>
        <div
          style={{
            display: "flex",
            fontSize: "32px",
            color: primary,
            textAlign: "center",
          }}
        >
          {String(copy.subheadline ?? "")}
        </div>
        {logoUrl ? (
          <img
            src={logoUrl}
            width="60"
            height="60"
            style={{ objectFit: "contain", marginTop: "60px" }}
          />
        ) : (
          <div style={{ display: "flex", marginTop: "60px" }} />
        )}
      </div>
    ),
    { width: 1080, height: 1080 }
  );
  return await res.arrayBuffer();
}

export async function renderLinkedInBanner(
  copy: Record<string, string>,
  rules: ReturnType<any>,
  logoUrl: string | null
): Promise<ArrayBuffer> {
  const bg = rules.colors.background;
  const primary = rules.colors.primary;
  const text = rules.colors.text;

  const res = new ImageResponse(
    (
      <div
        style={{
          width: "1584px",
          height: "396px",
          display: "flex",
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          backgroundColor: bg,
          color: text,
          fontFamily: "Inter, sans-serif",
          padding: "60px",
        }}
      >
        <div
          style={{
            display: "flex",
            fontSize: "48px",
            fontWeight: "bold",
            maxWidth: "70%",
          }}
        >
          {String(copy.tagline ?? "Your Brand Tagline")}
        </div>
        {logoUrl ? (
          <img
            src={logoUrl}
            width="140"
            height="140"
            style={{ objectFit: "contain" }}
          />
        ) : (
          <div
            style={{
              display: "flex",
              width: "140px",
              height: "140px",
              backgroundColor: primary,
              borderRadius: "20px",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "48px",
              fontWeight: "bold",
            }}
          >
            {String(copy.brand_promise ?? "").substring(0, 2) || "BR"}
          </div>
        )}
      </div>
    ),
    { width: 1584, height: 396 }
  );
  return await res.arrayBuffer();
}
