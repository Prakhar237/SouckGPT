"use client";

import { useEffect, useState } from "react";

const MESSAGES = [
  "Scraping website...",
  "Cooking something",
  "Researching your brand...",
  "Studying the competition...",
  "Connecting the dots...",
  "Building your report...",
  "Almost there...",
];

interface Props {
  visible: boolean;
  /** When true, the row shows its own avatar; when false it aligns with a message that already has one */
  withAvatar?: boolean;
}

export default function AnimationOverlay({ visible, withAvatar = false }: Props) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (!visible) return;
    setIndex(0);
    const id = setInterval(() => setIndex((i) => (i + 1) % MESSAGES.length), 1600);
    return () => clearInterval(id);
  }, [visible]);

  if (!visible) return null;

  return (
    <div className="flex animate-fade-in-up">
      {withAvatar ? (
        <div className="mr-3 mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-md">
          <span className="souck-mono text-ink">SG</span>
        </div>
      ) : (
        <div className="mr-3 w-7 shrink-0" />
      )}
      <div className="glass flex flex-1 items-center gap-3 px-4 py-3">
        <div className="relative h-5 w-5">
          <span className="absolute inset-0 animate-spin-slow rounded-full border-[1.5px] border-transparent border-t-iris-violet border-r-iris-pink" />
        </div>
        <div key={index} className="font-ui text-[12.5px] font-bold uppercase tracking-[0.10em] text-ink animate-fade-in">
          {MESSAGES[index]}
        </div>
        <div className="ml-auto flex gap-1">
          <span className="h-1.5 w-1.5 animate-pulse-soft rounded-full bg-iris-violet" />
          <span
            className="h-1.5 w-1.5 animate-pulse-soft rounded-full bg-iris-pink"
            style={{ animationDelay: "200ms" }}
          />
          <span
            className="h-1.5 w-1.5 animate-pulse-soft rounded-full bg-iris-peach"
            style={{ animationDelay: "400ms" }}
          />
        </div>
      </div>
    </div>
  );
}
