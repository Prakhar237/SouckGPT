// Demo presentation constants - all pre-loaded, zero API calls

export const DEMO_PROJECT_NAME = "Demo-Presentation";
export const DEMO_PROJECT_ID = "demo-presentation-001";

export const DEMO_LOGO_URL = "/demo/logo.png";
export const DEMO_LOGO_V2_URL = "/demo/logo.png"; // reuses same logo as "modified" version

export const DEMO_BRAND_ASSETS = [
  { label: "Color Palette", url: "/demo/colour-palette.png" },
  { label: "Typography System", url: "/demo/typography.png" },
  { label: "Social Media Kit", url: "/demo/social-media.png" },
  { label: "Website Mockup", url: "/demo/web-mockup.png" },
];

export const DEMO_MOCKUP_URL = "/demo/mockup.png";

export const SCRAPE_DELAY_MS = 8000;
export const LOGO_DELAY_MS = 5000;
export const MODIFY_DELAY_MS = 5000;
export const BRAND_ASSETS_FIRST_DELAY_MS = 14000;
export const BRAND_ASSETS_STAGGER_MS = 2500; // each subsequent image after first

export function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}
