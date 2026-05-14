"use client";

import { useState, useEffect, useCallback } from "react";
import { Key, Loader2, CheckCircle2, AlertCircle, ExternalLink } from "lucide-react";

interface ApiKeyGateProps {
  /** Called once a valid key is confirmed and stored */
  onKeyVerified: () => void;
}

/**
 * Full-screen gate that blocks the app until the user provides a valid Gemini API key.
 * On mount it checks localStorage — if a key exists it auto-verifies.
 * Otherwise it shows a clean modal asking for the key.
 */
export default function ApiKeyGate({ onKeyVerified }: ApiKeyGateProps) {
  const [key, setKey] = useState("");
  const [status, setStatus] = useState<"idle" | "verifying" | "success" | "error">("idle");
  const [errorMsg, setErrorMsg] = useState("");
  const [checkedStorage, setCheckedStorage] = useState(false);

  // On mount, check if we already have a stored key and auto-verify it
  useEffect(() => {
    const stored = localStorage.getItem("gemini_api_key");
    if (stored) {
      setKey(stored);
      verifyKey(stored);
    } else {
      setCheckedStorage(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const verifyKey = useCallback(async (apiKey: string) => {
    setStatus("verifying");
    setErrorMsg("");

    try {
      const res = await fetch("/api/verify-key", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ apiKey }),
      });
      const data = await res.json();

      if (data.valid) {
        localStorage.setItem("gemini_api_key", apiKey);
        setStatus("success");
        // Brief delay to show the success state, then let user through
        setTimeout(() => onKeyVerified(), 800);
      } else {
        // Key was bad — clear it from storage so we don't auto-retry a dead key
        localStorage.removeItem("gemini_api_key");
        setStatus("error");
        setErrorMsg(data.error || "Invalid API key");
        setCheckedStorage(true);
      }
    } catch {
      setStatus("error");
      setErrorMsg("Could not reach the server. Please try again.");
      setCheckedStorage(true);
    }
  }, [onKeyVerified]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = key.trim();
    if (!trimmed) return;
    verifyKey(trimmed);
  };

  // While we're checking a stored key, show a minimal loader (no flicker)
  if (!checkedStorage && status === "verifying") {
    return (
      <div className="fixed inset-0 z-[100] flex items-center justify-center canvas-bg">
        <div className="flex flex-col items-center gap-3">
          <Loader2 size={28} className="animate-spin text-ink-mute" />
          <span className="font-sans text-[13px] text-ink-mute">Verifying your API key…</span>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center canvas-bg">
      {/* Subtle background decoration */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -top-[40%] -left-[20%] h-[80vh] w-[80vh] rounded-full bg-iris-violet/[0.04] blur-[120px]" />
        <div className="absolute -bottom-[30%] -right-[10%] h-[60vh] w-[60vh] rounded-full bg-iris-pink/[0.04] blur-[100px]" />
      </div>

      <div className="relative w-full max-w-[420px] mx-4">
        {/* Logo */}
        <div className="mb-8 flex items-center justify-center gap-2.5">
          <div className="souck-mono-pill">SG</div>
          <span className="font-display text-[24px] font-bold leading-none tracking-tight text-ink">
            Souck<em className="italic font-medium text-ink-mute">GPT</em>
          </span>
        </div>

        {/* Card */}
        <div className="rounded-2xl border border-line bg-panel/80 backdrop-blur-xl p-6 shadow-2xl">
          <div className="mb-5 flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-iris-violet/20 to-iris-pink/20 border border-line">
              <Key size={16} className="text-ink" />
            </div>
            <div>
              <h2 className="font-display text-[16px] font-bold text-ink">Enter your API Key</h2>
              <p className="font-sans text-[12px] text-ink-subtle">Required to use SouckGPT</p>
            </div>
          </div>

          <p className="mb-4 font-sans text-[12.5px] leading-relaxed text-ink-mute">
            SouckGPT uses Google Gemini to generate designs. Paste your own API key below — 
            it&apos;s stored locally in your browser and never sent to our servers.
          </p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <input
                type="password"
                value={key}
                onChange={(e) => { setKey(e.target.value); if (status === "error") setStatus("idle"); }}
                placeholder="AIzaSy..."
                autoFocus
                className={`w-full rounded-lg border px-3 py-2.5 font-mono text-[13px] text-ink outline-none transition-all bg-white/[0.03] placeholder-ink-subtle ${
                  status === "error"
                    ? "border-red-500/50 focus:border-red-400"
                    : status === "success"
                    ? "border-emerald-500/50"
                    : "border-line focus:border-line-strong"
                }`}
              />
            </div>

            {/* Error message */}
            {status === "error" && errorMsg && (
              <div className="flex items-start gap-2 rounded-lg bg-red-500/[0.08] border border-red-500/20 px-3 py-2.5">
                <AlertCircle size={14} className="mt-0.5 shrink-0 text-red-400" />
                <span className="font-sans text-[12px] leading-relaxed text-red-300">{errorMsg}</span>
              </div>
            )}

            {/* Success message */}
            {status === "success" && (
              <div className="flex items-center gap-2 rounded-lg bg-emerald-500/[0.08] border border-emerald-500/20 px-3 py-2.5">
                <CheckCircle2 size={14} className="text-emerald-400" />
                <span className="font-sans text-[12px] text-emerald-300">Key verified! Loading app…</span>
              </div>
            )}

            <button
              type="submit"
              disabled={!key.trim() || status === "verifying" || status === "success"}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-ink py-2.5 font-sans text-[13px] font-semibold text-panel transition-all hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {status === "verifying" ? (
                <>
                  <Loader2 size={14} className="animate-spin" />
                  Verifying…
                </>
              ) : status === "success" ? (
                <>
                  <CheckCircle2 size={14} />
                  Verified
                </>
              ) : (
                "Verify & Continue"
              )}
            </button>
          </form>

          <div className="mt-4 pt-4 border-t border-line">
            <a
              href="https://aistudio.google.com/app/apikey"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 font-sans text-[12px] text-ink-subtle hover:text-ink transition-colors"
            >
              <ExternalLink size={12} />
              Get a free Gemini API key from Google AI Studio
            </a>
          </div>
        </div>

        <p className="mt-4 text-center font-sans text-[11px] text-ink-dim">
          Your key is stored in localStorage and never leaves your browser.
        </p>
      </div>
    </div>
  );
}
