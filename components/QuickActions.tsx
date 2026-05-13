"use client";

import { Palette, Layout, Download } from "lucide-react";

interface Props {
  onGenerateLogo: () => void;
  onGenerateBrandBoard: () => void;
  onGenerateBrandKit?: () => void;
  disabled: boolean;
  showLogo?: boolean;
  showBoard?: boolean;
  showKit?: boolean;
}

export default function QuickActions({
  onGenerateLogo,
  onGenerateBrandBoard,
  onGenerateBrandKit,
  disabled,
  showLogo = true,
  showBoard = true,
  showKit = false,
}: Props) {
  if (!showLogo && !showBoard && !showKit) return null;
  return (
    <div className="flex flex-wrap items-center gap-2 animate-fade-in-up">
      {showLogo && (
        <button type="button" onClick={onGenerateLogo} disabled={disabled} className="btn-pill">
          <Palette size={13} className="text-iris-violet" />
          Generate Logo / Monogram
        </button>
      )}
      {showBoard && (
        <button type="button" onClick={onGenerateBrandBoard} disabled={disabled} className="btn-pill">
          <Layout size={13} className="text-iris-pink" />
          Generate Brand Board
        </button>
      )}
      {showKit && onGenerateBrandKit && (
        <button type="button" onClick={onGenerateBrandKit} disabled={disabled} className="btn-pill">
          <Download size={13} className="text-emerald-400" />
          Download Brand Kit (ZIP)
        </button>
      )}
    </div>
  );
}
