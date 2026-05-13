"use client";

import { Download, Wand2 } from "lucide-react";

interface Props {
  imageUrl: string;
  assetId: string;
  assetType: string;
  onModify?: (assetId: string, currentUrl: string) => void;
}

export default function BrandOutputCard({ imageUrl, assetId, assetType, onModify }: Props) {
  // Derive a human-readable label from any asset type string
  const knownLabels: Record<string, string> = {
    logo: "Logo",
    monogram: "Monogram",
    brand_board: "Brand Identity Board",
  };
  const label = knownLabels[assetType] || assetType.replace(/[-_]/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

  const handleDownload = async () => {
    try {
      const res = await fetch(imageUrl);
      const blob = await res.blob();
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `${assetType}-${Date.now()}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
    } catch {
      window.open(imageUrl, "_blank");
    }
  };

  return (
    <div className="glass overflow-hidden">
      <div className="bg-black/40">
        <img src={imageUrl} alt={label} className="block h-auto w-full object-contain animate-fade-in" />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-4 py-2.5">
        <div className="font-ui text-[10.5px] font-bold uppercase tracking-[0.18em] text-ink-mute">{label}</div>
        <div className="flex gap-2">
          <button type="button" onClick={handleDownload} className="btn-pill !py-1.5 !text-[11.5px]">
            <Download size={12} />
            Download
          </button>
          {onModify && assetId && (
            <button
              type="button"
              onClick={() => onModify(assetId, imageUrl)}
              className="btn-primary !py-1.5 !px-3 !text-[11px]"
            >
              <Wand2 size={12} />
              Modify
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
