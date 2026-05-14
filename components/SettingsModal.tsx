import { useState, useEffect } from "react";
import { X } from "lucide-react";

export default function SettingsModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [key, setKey] = useState("");

  useEffect(() => {
    if (open) {
      setKey(localStorage.getItem("gemini_api_key") || "");
    }
  }, [open]);

  const save = () => {
    if (key.trim()) {
      localStorage.setItem("gemini_api_key", key.trim());
    } else {
      localStorage.removeItem("gemini_api_key");
    }
    onClose();
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="relative w-full max-w-md rounded-2xl border border-line bg-panel p-6 shadow-2xl">
        <button onClick={onClose} className="absolute right-4 top-4 text-ink-subtle hover:text-ink">
          <X size={20} />
        </button>
        <h2 className="mb-4 font-display text-[18px] font-bold text-ink">Settings</h2>
        <div className="space-y-4">
          <div>
            <label className="mb-1 block font-sans text-[13px] font-medium text-ink">Gemini API Key</label>
            <p className="mb-2 font-sans text-[12px] text-ink-mute">
              Enter your own Gemini API key to use the app. This is stored locally in your browser.
            </p>
            <input
              type="password"
              value={key}
              onChange={(e) => setKey(e.target.value)}
              placeholder="AIzaSy..."
              className="w-full rounded-lg border border-line bg-white/[0.03] px-3 py-2 font-sans text-[13px] text-ink outline-none transition-colors focus:border-line-strong"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button onClick={onClose} className="rounded-lg px-4 py-2 font-sans text-[13px] font-semibold text-ink transition-colors hover:bg-white/[0.05]">Cancel</button>
            <button onClick={save} className="rounded-lg bg-ink px-4 py-2 font-sans text-[13px] font-semibold text-panel transition-colors hover:opacity-90">Save</button>
          </div>
        </div>
      </div>
    </div>
  );
}
