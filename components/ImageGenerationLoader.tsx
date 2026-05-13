"use client";

import { useEffect, useState } from "react";

const MESSAGES = [
  "Sketching your visual identity...",
  "Mixing the perfect color palette...",
  "Refining typography balance...",
  "Polishing every pixel...",
  "Almost there...",
];

interface Props {
  visible: boolean;
  variant?: "logo" | "brand_board";
}

export default function ImageGenerationLoader({ visible, variant = "logo" }: Props) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (!visible) return;
    setIndex(0);
    const id = setInterval(() => setIndex((i) => (i + 1) % MESSAGES.length), 1500);
    return () => clearInterval(id);
  }, [visible]);

  if (!visible) return null;

  const aspect = variant === "brand_board" ? "aspect-[4/3]" : "aspect-square max-w-sm";

  return (
    <div className="my-2 animate-fade-in-up">
      <div className={`relative ${aspect} w-full overflow-hidden rounded-2xl border border-line shadow-card`}>
        <div className="absolute inset-0 shimmer" />
        <div className="absolute inset-0 backdrop-blur-2xl" />
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-5">
          <div className="orb" style={{ width: 64, height: 64 }} />
          <div key={index} className="px-6 text-center font-display text-[16px] font-medium italic tracking-tight text-ink animate-fade-in">
            {MESSAGES[index]}
          </div>
        </div>
      </div>
    </div>
  );
}
