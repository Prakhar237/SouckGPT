"use client";

import { X, Wand2 } from "lucide-react";
import { useEffect, useState } from "react";

interface Props {
  open: boolean;
  onClose: () => void;
  onSubmit: (changes: string) => void;
  currentImageUrl: string;
  loading: boolean;
}

export default function EditImageModal({ open, onClose, onSubmit, currentImageUrl, loading }: Props) {
  const [text, setText] = useState("");

  useEffect(() => {
    if (open) setText("");
  }, [open]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 backdrop-blur-md sm:items-center animate-fade-in"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="glass relative w-full max-w-2xl overflow-hidden animate-fade-in-up shadow-soft"
      >
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-iris-violet to-iris-pink">
              <Wand2 size={13} className="text-white" />
            </div>
            <div>
              <h3 className="font-display text-[20px] font-bold tracking-tight text-ink">Modify image</h3>
              <p className="font-sans text-[11.5px] font-medium text-ink-subtle">Describe what you'd like to change.</p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="btn-ghost !p-2" aria-label="Close">
            <X size={16} />
          </button>
        </div>

        <div className="grid gap-4 p-5 sm:grid-cols-2">
          <div className="overflow-hidden rounded-xl border border-line bg-black/40">
            <img src={currentImageUrl} alt="Current" className="h-full w-full object-contain" />
          </div>
          <div className="flex flex-col gap-3">
            <label className="font-ui text-[10.5px] font-bold uppercase tracking-[0.18em] text-ink-mute">
              Your changes
            </label>
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="e.g. Make the colors warmer, swap to a serif font, add a subtle gradient..."
              rows={6}
              className="w-full resize-none rounded-xl border border-line bg-white/[0.03] px-3 py-2.5 font-sans text-[13.5px] font-medium text-ink placeholder-ink-subtle outline-none transition-colors focus:border-line-strong focus:bg-white/[0.05]"
            />
            <div className="mt-auto flex justify-end gap-2">
              <button type="button" onClick={onClose} className="btn-pill">Cancel</button>
              <button
                type="button"
                onClick={() => text.trim() && onSubmit(text.trim())}
                disabled={loading || !text.trim()}
                className="btn-primary"
              >
                {loading ? "Modifying..." : "Apply changes"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
