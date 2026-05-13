"use client";

import { Paperclip, ImagePlus, Globe, Mic, AudioLines, X, FileText, ArrowUp } from "lucide-react";
import { useRef, useState } from "react";

interface Props {
  onSend: (text: string, files: File[]) => void;
  disabled: boolean;
  placeholder?: string;
  allowFiles?: boolean;
  /** When false, the action chip row hides (used inside compact contexts) */
  showChips?: boolean;
}

export default function ChatBox({
  onSend,
  disabled,
  placeholder,
  allowFiles = true,
  showChips = true,
}: Props) {
  const [text, setText] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const submit = () => {
    if (disabled) return;
    if (!text.trim() && files.length === 0) return;
    onSend(text.trim(), files);
    setText("");
    setFiles([]);
  };

  const hasContent = text.trim().length > 0 || files.length > 0;

  return (
    <div className="w-full">
      {files.length > 0 && (
        <div className="mb-3 flex flex-wrap gap-2 px-1">
          {files.map((f, i) => (
            <div
              key={i}
              className="flex items-center gap-2 rounded-full border border-line bg-white/[0.04] px-3 py-1.5 text-[12px] text-ink"
            >
              <FileText size={12} className="text-ink-mute" />
              <span className="max-w-[180px] truncate">{f.name}</span>
              <button
                type="button"
                onClick={() => setFiles((prev) => prev.filter((_, idx) => idx !== i))}
                className="rounded-full p-0.5 hover:bg-white/10"
                aria-label="Remove file"
              >
                <X size={11} />
              </button>
            </div>
          ))}
        </div>
      )}

      <div className="composer">
        {/* Top: text area */}
        <div className="px-5 pt-4">
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                submit();
              }
            }}
            placeholder={placeholder || "Message AI Chat..."}
            rows={2}
            disabled={disabled}
            className="w-full resize-none border-0 bg-transparent font-sans text-[15px] font-medium leading-7 tracking-tight text-ink placeholder-ink-subtle outline-none disabled:opacity-50"
            style={{ minHeight: "60px" }}
          />
        </div>

        {/* Bottom: action row */}
        <div className="flex items-center justify-between gap-2 px-3 pb-3 pt-1">
          <div className="flex items-center gap-2">
            {allowFiles && (
              <>
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept=".pdf,.docx,.doc,.txt,.md,image/*"
                  onChange={(e) => {
                    const list = Array.from(e.target.files ?? []);
                    setFiles((prev) => [...prev, ...list]);
                    if (fileInputRef.current) fileInputRef.current.value = "";
                  }}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={disabled}
                  className="icon-btn"
                  aria-label="Attach"
                >
                  <Paperclip size={15} />
                </button>
              </>
            )}

            {showChips && (
              <>
                <button
                  type="button"
                  className="btn-pill"
                  onClick={() =>
                    setText((t) => (t ? t : "Generate a logo for "))
                  }
                  disabled={disabled}
                >
                  <ImagePlus size={13} />
                  Create an image
                </button>
                <button
                  type="button"
                  className="btn-pill"
                  onClick={() =>
                    setText((t) => (t ? t : "Research this brand: "))
                  }
                  disabled={disabled}
                >
                  <Globe size={13} />
                  Search the web
                </button>
              </>
            )}
          </div>

          <div className="flex items-center gap-2">
            {!hasContent ? (
              <>
                <button type="button" className="icon-btn" aria-label="Voice">
                  <Mic size={15} />
                </button>
                <button type="button" className="icon-btn" aria-label="Audio">
                  <AudioLines size={15} />
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={submit}
                disabled={disabled || !hasContent}
                className="btn-primary !p-2"
                aria-label="Send"
              >
                <ArrowUp size={15} strokeWidth={2.5} />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
