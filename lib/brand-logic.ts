export type Archetype = "CAPABILITY" | "PROCESS" | "PROBLEM_SOLUTION" | "AUTHORITY" | "OUTCOME";
export type Personality = "PROFESSIONAL" | "PREMIUM" | "FRIENDLY" | "MODERN";

export interface Signals {
  business_name: string;
  services: string[];
  tone: string;
  has_process_language: boolean;
  has_pain_points: boolean;
  has_credentials: boolean;
  has_outcome_language: boolean;
  pricing_language: string;
  target_audience: string;
  brand_colors: string[];
}

export function determineArchetype(signals: Signals): Archetype {
  if (signals.has_process_language) return "PROCESS";
  if (signals.has_pain_points) return "PROBLEM_SOLUTION";
  if (signals.has_outcome_language) return "OUTCOME";
  if (signals.has_credentials) return "AUTHORITY";
  return "CAPABILITY";
}

export function determinePersonality(signals: Signals): Personality {
  const t = signals.tone.toLowerCase();
  const p = signals.pricing_language.toLowerCase();
  
  if (p.includes("premium") || p.includes("exclusive") || p.includes("luxury")) {
    return "PREMIUM";
  }
  if (t.includes("casual") || t.includes("friendly") || t.includes("warm") || t.includes("approachable") || t.includes("fun")) {
    return "FRIENDLY";
  }
  if (t.includes("modern") || t.includes("tech") || t.includes("startup") || t.includes("bold") || t.includes("direct") || t.includes("punchy")) {
    return "MODERN";
  }
  return "PROFESSIONAL";
}

export function getDesignRules(archetype: Archetype, personality: Personality) {
  // Base rules per archetype
  const archetypeRules = {
    CAPABILITY: {
      layout: { structure: "grid", whitespace: "balanced", sections: ["hero", "services", "about", "cta"] },
      copy_rules: { headline_style: "descriptive", max_headline_words: 10, tone: "informative" }
    },
    PROCESS: {
      layout: { structure: "linear", whitespace: "generous", sections: ["hero", "how_it_works", "features", "cta"] },
      copy_rules: { headline_style: "bold claim", max_headline_words: 8, tone: "clear and structured" }
    },
    PROBLEM_SOLUTION: {
      layout: { structure: "split", whitespace: "high contrast", sections: ["hero", "pain_points", "solution", "cta"] },
      copy_rules: { headline_style: "empathetic", max_headline_words: 12, tone: "understanding and reassuring" }
    },
    AUTHORITY: {
      layout: { structure: "traditional", whitespace: "structured", sections: ["hero", "credentials", "services", "cta"] },
      copy_rules: { headline_style: "confident", max_headline_words: 9, tone: "expert and authoritative" }
    },
    OUTCOME: {
      layout: { structure: "hero-centric", whitespace: "minimal", sections: ["hero", "results", "testimonials", "cta"] },
      copy_rules: { headline_style: "result-focused", max_headline_words: 7, tone: "motivational" }
    }
  };

  // Base rules per personality
  const personalityRules = {
    PROFESSIONAL: {
      colors: { background: "#FFFFFF", primary: "#0F4C81", text: "#333333", accent: "#E5E7EB", max_colors: 3 },
      typography: { heading_font: "Georgia", body_font: "Inter", heading_size: "40px", avoid: ["comic sans", "neon"] },
      components: { buttons: "rounded rectangular", cards: "light with drop shadow", icons: "solid, classic" },
      imagery: { style: "clean corporate, diverse teams", avoid: ["abstract shapes", "dark aesthetic"] }
    },
    PREMIUM: {
      colors: { background: "#050505", primary: "#D4AF37", text: "#F9F9F9", accent: "#222222", max_colors: 3 },
      typography: { heading_font: "Playfair Display", body_font: "Lato", heading_size: "44px", avoid: ["chunky", "playful"] },
      components: { buttons: "sharp, thin border", cards: "dark, borderless", icons: "minimalist, thin stroke" },
      imagery: { style: "high-contrast, editorial, lots of negative space", avoid: ["busy backgrounds", "stocky clip art"] }
    },
    FRIENDLY: {
      colors: { background: "#FFFBF0", primary: "#FF6B6B", text: "#2B2B2B", accent: "#4ECDC4", max_colors: 4 },
      typography: { heading_font: "Quicksand", body_font: "Nunito", heading_size: "46px", avoid: ["serif", "rigid"] },
      components: { buttons: "pill-shaped", cards: "soft shadows, rounded corners", icons: "colorful, illustrated" },
      imagery: { style: "warm, approachable, candid lifestyle", avoid: ["stiff corporate", "dark tech"] }
    },
    MODERN: {
      colors: { background: "#0A0A0F", primary: "#6C63FF", text: "#F0F0FF", accent: "#43E97B", max_colors: 3 },
      typography: { heading_font: "Inter Bold", body_font: "Inter Regular", heading_size: "48px", avoid: ["decorative", "serif", "handwriting"] },
      components: { buttons: "sharp rectangular", cards: "dark with subtle border", icons: "line icons, minimal" },
      imagery: { style: "abstract tech, dark aesthetic", avoid: ["stock photos of people shaking hands", "generic office photos"] }
    }
  };

  return {
    archetype,
    personality,
    ...personalityRules[personality],
    layout: archetypeRules[archetype].layout,
    copy_rules: {
      ...archetypeRules[archetype].copy_rules,
      avoid: ["corporate speak", "buzzwords", "passive voice"]
    }
  };
}
