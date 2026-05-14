"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { ChevronDown, MoreHorizontal } from "lucide-react";
import Sidebar from "@/components/Sidebar";
import ChatBox from "@/components/ChatBox";
import MessageBubble, { ChatMessage } from "@/components/MessageBubble";
import AnimationOverlay from "@/components/AnimationOverlay";
import ImageGenerationLoader from "@/components/ImageGenerationLoader";
import EditImageModal from "@/components/EditImageModal";
import EmptyState from "@/components/EmptyState";
import QuickActions from "@/components/QuickActions";
import ApiKeyGate from "@/components/ApiKeyGate";
import type { Project, ChatIntent } from "@/types";

function timeBasedGreeting() {
  const h = new Date().getHours();
  if (h < 5) return "Good Night";
  if (h < 12) return "Good Morning";
  if (h < 17) return "Good Afternoon";
  return "Good Evening";
}

type Stage =
  | "idle"
  | "scraping"
  | "awaitingFiles"
  | "regenerating"
  | "readyForLogo"
  | "readyForBoard"
  | "generatingLogo"
  | "generatingBoard"
  | "generatingKit"
  | "generatingImage"
  | "chatting";

export default function Home() {
  const [apiKeyReady, setApiKeyReady] = useState(false);
  const [projects, setProjects] = useState<Project[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [stage, setStage] = useState<Stage>("idle");
  const [busy, setBusy] = useState(false);
  const [editTarget, setEditTarget] = useState<{ assetId: string; url: string } | null>(null);
  const [modifying, setModifying] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const handleKeyVerified = useCallback(() => setApiKeyReady(true), []);

  // Show the gate until a valid key is confirmed
  if (!apiKeyReady) {
    return <ApiKeyGate onKeyVerified={handleKeyVerified} />;
  }

  useEffect(() => {
    apiFetch("/api/projects")
      .then((r) => r.json())
      .then((d) => setProjects(d.projects ?? []));
  }, []);

  useEffect(() => {
    if (!activeId) { setMessages([]); setStage("idle"); return; }
    apiFetch(`/api/messages?projectId=${activeId}`)
      .then((r) => r.json())
      .then((d) => {
        const list: ChatMessage[] = (d.messages ?? []).map(
          (m: ChatMessage & { metadata: Record<string, unknown> | null }) => ({
            id: m.id, role: m.role, content: m.content || "",
            message_type: m.message_type, metadata: m.metadata,
          })
        );
        setMessages(list);
        const hasReport = list.some((m) => m.role === "assistant" && m.message_type === "text");
        setStage(hasReport ? "awaitingFiles" : "idle");
      });
  }, [activeId]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, busy, stage]);

  
  const apiFetch = async (input: RequestInfo | URL, init?: RequestInit) => {
    const headers = new Headers(init?.headers || {});
    const key = localStorage.getItem("gemini_api_key");
    if (key) {
      headers.set("x-gemini-api-key", key);
    }
    return fetch(input, { ...init, headers });
  };

  const activeProject = projects.find((p) => p.id === activeId) || null;

  const createProject = async () => {
    const name = prompt("Project name (client name):", "New Client");
    if (!name) return;
    const res = await apiFetch("/api/projects", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name }),
    });
    const data = await res.json();
    if (data.project) { setProjects((prev) => [data.project, ...prev]); setActiveId(data.project.id); }
  };

  const deleteProject = async (id: string) => {
    await apiFetch("/api/projects", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id }) });
    setProjects((prev) => prev.filter((p) => p.id !== id));
    if (activeId === id) setActiveId(null);
  };

  const updateProjectMeta = async (id: string, name: string, websiteUrl?: string) => {
    await apiFetch("/api/projects", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, name, websiteUrl }) });
    setProjects((prev) => prev.map((p) => p.id === id ? { ...p, name, website_url: websiteUrl ?? p.website_url } : p));
  };

  const persistUserMessage = async (content: string, metadata?: Record<string, unknown>) => {
    await apiFetch("/api/messages", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ projectId: activeId, role: "user", content, messageType: "text", metadata: metadata || null }) });
  };

  const persistAssistantMessage = async (content: string, messageType: string = "text") => {
    await apiFetch("/api/messages", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ projectId: activeId, role: "assistant", content, messageType }) });
  };

  const streamFromEndpoint = async (endpoint: string, body: Record<string, unknown>, placeholderId: string) => {
    const response = await apiFetch(endpoint, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    if (!response.body) throw new Error("No response body");
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    let inserted = false;

    const insertOnce = () => {
      if (inserted) return;
      inserted = true;
      setMessages((prev) => [...prev, { id: placeholderId, role: "assistant", content: "", isStreaming: true }]);
    };

    const append = (t: string) => {
      insertOnce();
      setMessages((prev) => {
        const exists = prev.some((m) => m.id === placeholderId);
        if (!exists) return [...prev, { id: placeholderId, role: "assistant", content: t, isStreaming: true }];
        return prev.map((m) => m.id === placeholderId ? { ...m, content: (m.content || "") + t } : m);
      });
    };

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const parts = buffer.split("\n\n");
      buffer = parts.pop() || "";
      for (const chunk of parts) {
        const line = chunk.split("\n").find((l) => l.startsWith("data:"));
        if (!line) continue;
        try {
          const json = JSON.parse(line.slice(5).trim());
          if (typeof json.token === "string" && json.token.length > 0) append(json.token);
          if (json.error) { insertOnce(); setMessages((prev) => prev.map((m) => m.id === placeholderId ? { ...m, content: `❌ Error: ${json.error}`, isStreaming: false } : m)); }
        } catch { /* ignore */ }
      }
    }
    insertOnce();
    setMessages((prev) => prev.map((m) => m.id === placeholderId ? { ...m, isStreaming: false } : m));
  };

  const streamBrandKit = async (projectId: string, placeholderId: string) => {
    const response = await apiFetch("/api/generate-brand-kit", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ projectId }) });
    if (!response.body) throw new Error("No response body");
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    setMessages((prev) => [...prev, { id: placeholderId, role: "assistant", content: "⏳ Starting brand kit generation…", isStreaming: true }]);

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const parts = buffer.split("\n\n");
      buffer = parts.pop() || "";
      for (const chunk of parts) {
        const line = chunk.split("\n").find((l) => l.startsWith("data:"));
        if (!line) continue;
        try {
          const json = JSON.parse(line.slice(5).trim());
          if (json.status && json.msg) setMessages((prev) => prev.map((m) => m.id === placeholderId ? { ...m, content: `⏳ ${json.msg}` } : m));
          if (json.done) setMessages((prev) => prev.map((m) => m.id === placeholderId ? { ...m, content: `✅ Brand kit ready! **${json.archetype}** · **${json.personality}**\n\n[📦 Download ZIP](${json.zipUrl})`, isStreaming: false } : m));
          if (json.error) setMessages((prev) => prev.map((m) => m.id === placeholderId ? { ...m, content: `❌ Error: ${json.error}`, isStreaming: false } : m));
        } catch { /* ignore */ }
      }
    }
  };

  /* ── Generic image generation (handles any visual asset) ────────────── */

  const handleGenerateImage = async (description: string, assetLabel: string = "brand-asset") => {
    if (!activeId) return;
    const prev = stage; setBusy(true); setStage("generatingImage");
    const humanLabel = assetLabel.replace(/-/g, " ");
    try {
      const res = await apiFetch("/api/generate-image", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ projectId: activeId, description, assetLabel }),
      });
      const data = await res.json();
      if (data.imageUrl) {
        setMessages((p) => [...p, { id: `a-img-${Date.now()}`, role: "assistant", content: `Here's your ${humanLabel}.`, message_type: "image", metadata: { asset_id: data.assetId, image_url: data.imageUrl, asset_type: data.assetType || assetLabel } }]);
        setStage("readyForBoard");
      } else { setMessages((p) => [...p, { id: `a-err-${Date.now()}`, role: "assistant", content: `❌ ${data.error || "Unknown error"}` }]); setStage(prev); }
    } catch (err) { const m = err instanceof Error ? err.message : "Unknown"; setMessages((p) => [...p, { id: `a-err-${Date.now()}`, role: "assistant", content: `❌ ${m}` }]); setStage(prev); }
    setBusy(false);
  };

  const handleGenerateLogo = async () => {
    if (!activeId) return;
    const prev = stage; setBusy(true); setStage("generatingLogo");
    try {
      const res = await apiFetch("/api/generate-logo", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ projectId: activeId }) });
      const data = await res.json();
      if (data.imageUrl) {
        setMessages((p) => [...p, { id: `a-img-${Date.now()}`, role: "assistant", content: "Here's your monogram logo.", message_type: "image", metadata: { asset_id: data.assetId, image_url: data.imageUrl, asset_type: "monogram" } }]);
        setStage("readyForBoard");
      } else { setMessages((p) => [...p, { id: `a-err-${Date.now()}`, role: "assistant", content: `❌ ${data.error || "Unknown error"}` }]); setStage(prev); }
    } catch (err) { const m = err instanceof Error ? err.message : "Unknown"; setMessages((p) => [...p, { id: `a-err-${Date.now()}`, role: "assistant", content: `❌ ${m}` }]); setStage(prev); }
    setBusy(false);
  };

  const handleGenerateBoard = async () => {
    if (!activeId) return;
    const prev = stage; setBusy(true); setStage("generatingBoard");
    try {
      const res = await apiFetch("/api/generate-brand-board", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ projectId: activeId }) });
      const data = await res.json();
      if (data.imageUrl) {
        setMessages((p) => [...p, { id: `a-img-${Date.now()}`, role: "assistant", content: "Here's your brand board.", message_type: "image", metadata: { asset_id: data.assetId, image_url: data.imageUrl, asset_type: "brand_board" } }]);
        setStage("readyForBoard");
      } else { setMessages((p) => [...p, { id: `a-err-${Date.now()}`, role: "assistant", content: `❌ ${data.error || "Unknown error"}` }]); setStage(prev); }
    } catch (err) { const m = err instanceof Error ? err.message : "Unknown"; setMessages((p) => [...p, { id: `a-err-${Date.now()}`, role: "assistant", content: `❌ ${m}` }]); setStage(prev); }
    setBusy(false);
  };

  const handleGenerateBrandKit = async () => {
    if (!activeId) return;
    setBusy(true); setStage("generatingKit");

    // Collect all image assets from the chat
    const imageMessages = messages.filter((m) => m.message_type === "image" && m.metadata?.image_url);

    if (imageMessages.length === 0) {
      setMessages((p) => [...p, { id: `a-err-${Date.now()}`, role: "assistant", content: "No assets generated yet. Generate some visuals first, then download the brand kit." }]);
      setBusy(false); setStage("readyForBoard");
      return;
    }

    try {
      // Dynamically import JSZip on client
      const JSZip = (await import("jszip")).default;
      const zip = new JSZip();

      // Fetch each image and add to ZIP
      for (let i = 0; i < imageMessages.length; i++) {
        const msg = imageMessages[i];
        const assetType = (msg.metadata?.asset_type as string) || "asset";
        const label = String(assetType).replace(/[-_]/g, "-");
        const fileName = `${String(i + 1).padStart(2, "0")}-${label}.png`;
        try {
          const res = await fetch(msg.metadata!.image_url as string);
          const blob = await res.blob();
          zip.file(fileName, blob);
        } catch {
          // Skip failed downloads
        }
      }

      // Generate ZIP and trigger download
      const blob = await zip.generateAsync({ type: "blob" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `brand-kit-${Date.now()}.zip`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);

      setMessages((p) => [...p, {
        id: `a-kit-${Date.now()}`, role: "assistant",
        content: `✅ Brand kit downloaded! Includes **${imageMessages.length} asset${imageMessages.length > 1 ? "s" : ""}** from this session.`,
      }]);
      setStage("readyForBoard");
    } catch (err) {
      const m = err instanceof Error ? err.message : "Unknown";
      setMessages((p) => [...p, { id: `a-err-${Date.now()}`, role: "assistant", content: `❌ Failed to create brand kit: ${m}` }]);
      setStage("readyForBoard");
    }
    setBusy(false);
  };

  /* ── Main send handler ──────────────────────────────────────────────── */

  const handleSend = async (text: string, files: File[]) => {
    if (!activeId || busy) return;
    const trimmed = text.trim();
    const protocolUrl = trimmed.match(/https?:\/\/\S+/i);
    const bareDomain = !protocolUrl && /^([\w-]+\.)+[a-z]{2,}(\/\S*)?$/i.test(trimmed);
    const resolvedUrl = protocolUrl ? protocolUrl[0] : bareDomain ? `https://${trimmed}` : null;
    const isUrlOnly = !!resolvedUrl && stage === "idle";

    if (text) {
      setMessages((prev) => [...prev, { id: `u-${Date.now()}`, role: "user", content: text }]);
      await persistUserMessage(text);
    }

    let fileSummaries = "";
    if (files.length > 0) {
      const names: string[] = []; const texts: string[] = [];
      for (const file of files) {
        const fd = new FormData(); fd.append("file", file); fd.append("projectId", activeId);
        const res = await apiFetch("/api/upload-file", { method: "POST", body: fd });
        const data = await res.json();
        if (data.file) { names.push(data.file.file_name); if (data.file.extracted_text) texts.push(`[${data.file.file_name}]\n${data.file.extracted_text.slice(0, 6000)}`); }
      }
      if (names.length) {
        fileSummaries = `Uploaded: ${names.join(", ")}.\n\n${texts.join("\n\n")}`;
        const fm: ChatMessage = { id: `u-files-${Date.now()}`, role: "user", content: `📎 Uploaded ${names.length} file(s): ${names.join(", ")}` };
        setMessages((prev) => [...prev, fm]);
        await persistUserMessage(fm.content);
      }
    }

    setBusy(true);

    /* ── Path 1: Initial URL scrape (unchanged) ─────────────────────── */
    if (isUrlOnly && resolvedUrl) {
      if (activeProject) {
        let hostname = resolvedUrl;
        try { hostname = new URL(resolvedUrl).hostname.replace(/^www\./, ""); } catch {}
        await updateProjectMeta(activeId, activeProject.name === "New Client" ? hostname : activeProject.name, resolvedUrl);
      }
      setStage("scraping");
      const pid = `a-${Date.now()}`;
      try {
        await streamFromEndpoint("/api/scrape", { url: resolvedUrl, projectId: activeId }, pid);
        const f: ChatMessage = { id: `a-f-${Date.now()}`, role: "assistant", content: "Report ready! You can now chat or use the buttons below. 🎨" };
        setMessages((prev) => [...prev, f]);
        await persistAssistantMessage(f.content);
        setStage("awaitingFiles");
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Unknown error";
        setMessages((prev) => prev.map((m) => m.id === pid ? { ...m, content: `❌ ${msg}`, isStreaming: false } : m));
      }
      setBusy(false); return;
    }

    /* ── Path 2: File uploads with additional context → regenerate report */
    if (files.length > 0 && (stage === "awaitingFiles" || stage === "readyForBoard" || stage === "readyForLogo")) {
      setStage("regenerating");
      const pid = `a-${Date.now()}`;
      try {
        await streamFromEndpoint("/api/report", { projectId: activeId, additionalContext: [text, fileSummaries].filter(Boolean).join("\n\n") }, pid);
        const f: ChatMessage = { id: `a-f2-${Date.now()}`, role: "assistant", content: "Updated. You can now chat or use the buttons below. 🎨" };
        setMessages((prev) => [...prev, f]);
        await persistAssistantMessage(f.content);
        setStage("readyForBoard");
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Unknown error";
        setMessages((prev) => prev.map((m) => m.id === pid ? { ...m, content: `❌ ${msg}`, isStreaming: false } : m));
      }
      setBusy(false); return;
    }

    /* ── Path 3: No report yet → nudge for URL ──────────────────────── */
    if (stage === "idle" && text) {
      const h: ChatMessage = { id: `a-h-${Date.now()}`, role: "assistant", content: "Paste a website link to begin (e.g. `https://acme.com`)." };
      setMessages((prev) => [...prev, h]);
      await persistAssistantMessage(h.content);
      setBusy(false); return;
    }

    /* ── Path 4: INTENT ROUTER — post-scrape text messages ──────────── */
    if (text && stage !== "idle") {
      setStage("chatting");
      try {
        // Build conversation history for context
        const conversationHistory = messages.slice(-6).map((m) => ({
          role: m.role,
          content: m.content || "",
        }));

        const res = await apiFetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ projectId: activeId, message: text, conversationHistory }),
        });

        const contentType = res.headers.get("content-type") || "";

        if (contentType.includes("text/event-stream") && res.body) {
          // Streaming CHAT response
          const pid = `a-chat-${Date.now()}`;
          const reader = res.body.getReader();
          const decoder = new TextDecoder();
          let buffer = "";
          let inserted = false;

          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            buffer += decoder.decode(value, { stream: true });
            const parts = buffer.split("\n\n");
            buffer = parts.pop() || "";
            for (const chunk of parts) {
              const line = chunk.split("\n").find((l) => l.startsWith("data:"));
              if (!line) continue;
              try {
                const json = JSON.parse(line.slice(5).trim());
                if (typeof json.token === "string" && json.token.length > 0) {
                  if (!inserted) {
                    inserted = true;
                    setMessages((prev) => [...prev, { id: pid, role: "assistant", content: json.token, isStreaming: true }]);
                  } else {
                    setMessages((prev) => prev.map((m) => m.id === pid ? { ...m, content: (m.content || "") + json.token } : m));
                  }
                }
              } catch { /* ignore */ }
            }
          }
          if (!inserted) {
            setMessages((prev) => [...prev, { id: pid, role: "assistant", content: "I couldn't generate a response. Please try again.", isStreaming: false }]);
          } else {
            setMessages((prev) => prev.map((m) => m.id === pid ? { ...m, isStreaming: false } : m));
          }
          setStage("readyForBoard");
        } else {
          // JSON response with action intent
          const data = await res.json();
          const intent = data.intent as ChatIntent;

          // Show the acknowledgment message
          if (data.response) {
            const ack: ChatMessage = { id: `a-ack-${Date.now()}`, role: "assistant", content: data.response };
            setMessages((prev) => [...prev, ack]);
          }

          // Trigger the corresponding action
          const actionMap: Record<string, (() => Promise<void>) | undefined> = {
            GENERATE_LOGO: handleGenerateLogo,
            GENERATE_BOARD: handleGenerateBoard,
            GENERATE_BRAND_KIT: handleGenerateBrandKit,
          };
          const actionFn = actionMap[intent];
          if (intent === "GENERATE_IMAGE" && data.params) {
            // Don't reset busy/stage — handleGenerateImage sets them
            await handleGenerateImage(
              (data.params as Record<string, string>).description || "brand visual asset",
              (data.params as Record<string, string>).asset_label || "brand-asset"
            );
            return;
          } else if (actionFn) {
            // Don't reset busy/stage — handler sets them
            await actionFn();
            return;
          } else if (intent === "UPDATE_CONTEXT") {
            // Context was updated server-side, refresh stage
            setStage("readyForBoard");
          } else {
            setStage("readyForBoard");
          }
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Unknown error";
        setMessages((prev) => [...prev, { id: `a-err-${Date.now()}`, role: "assistant", content: `❌ ${msg}` }]);
        setStage("readyForBoard");
      }
    }

    setBusy(false);
  };

  const handleModify = (assetId: string, url: string) => setEditTarget({ assetId, url });

  const submitModification = async (changes: string) => {
    if (!editTarget) return;
    setModifying(true);
    try {
      const res = await apiFetch("/api/modify-image", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ assetId: editTarget.assetId, userChanges: changes }) });
      const data = await res.json();
      if (data.imageUrl) {
        setMessages((p) => [...p,
          { id: `u-${Date.now()}`, role: "user", content: `Modify: ${changes}` },
          { id: `a-mod-${Date.now()}`, role: "assistant", content: `Updated: "${changes}"`, message_type: "image", metadata: { asset_id: data.assetId, image_url: data.imageUrl, asset_type: messages.find((m) => m.metadata?.asset_id === editTarget.assetId)?.metadata?.asset_type || "monogram" } },
        ]);
        await persistUserMessage(`Modify: ${changes}`);
        setEditTarget(null);
      } else alert(`Failed: ${data.error || "Unknown"}`);
    } catch (err) { alert(`Failed: ${err instanceof Error ? err.message : "Unknown"}`); }
    setModifying(false);
  };

  const stageLabel = stage === "scraping" ? "Scraping website" : stage === "regenerating" ? "Synthesizing" : stage === "generatingLogo" ? "Generating logo" : stage === "generatingBoard" ? "Generating board" : stage === "generatingKit" ? "Generating brand kit" : stage === "generatingImage" ? "Generating asset" : stage === "chatting" ? "Thinking" : stage === "awaitingFiles" ? "Awaiting context" : stage === "readyForBoard" ? "Ready" : "Ready";
  const greeting = `${timeBasedGreeting()}.`;
  const hasMessages = messages.length > 0;
  const showHero = !!activeId && !hasMessages && stage === "idle";

  return (
    <div className="relative flex h-screen w-full overflow-hidden canvas-bg">
      <Sidebar projects={projects} activeProjectId={activeId} onSelect={setActiveId} onCreate={createProject} onDelete={deleteProject} onOpenSettings={() => { localStorage.removeItem("gemini_api_key"); setApiKeyReady(false); }} />

      <main className="relative z-10 flex flex-1 flex-col">
        <header className="relative z-10 flex items-center justify-between px-6 pt-5 pb-3">
          <div className="flex items-center gap-2 rounded-full border border-line bg-white/[0.03] px-3.5 py-1.5 font-sans text-[12.5px] font-bold tracking-tight text-ink">
            <span>{activeProject?.name || "AI Assistant"}</span>
            <ChevronDown size={13} className="text-ink-mute" />
          </div>
          <div className="flex items-center gap-2">
            {activeId && hasMessages && (
              <div className="flex items-center gap-2 rounded-full border border-line bg-white/[0.03] px-3 py-1.5 font-ui text-[10.5px] font-bold uppercase tracking-[0.12em] text-ink-mute">
                <span className={`h-1.5 w-1.5 rounded-full ${stage === "idle" ? "bg-emerald-400" : "bg-iris-peach animate-pulse-soft"}`} />
                {stageLabel}
              </div>
            )}
            <button className="icon-btn" aria-label="More"><MoreHorizontal size={16} /></button>
          </div>
        </header>

        {!activeId ? (
          <EmptyState hasProject={false} greeting={greeting} onCreateProject={createProject} onSend={handleSend} busy={busy} />
        ) : showHero ? (
          <EmptyState hasProject={true} greeting={greeting} onCreateProject={createProject} onSend={handleSend} busy={busy} />
        ) : (
          <>
            <div ref={scrollRef} className="relative z-10 flex-1 overflow-y-auto scrollbar-thin">
              <div className="mx-auto w-full max-w-3xl px-6 py-6">
                <div className="space-y-6">
                  {messages.map((m) => (<MessageBubble key={m.id} message={m} onModify={handleModify} />))}

                  <AnimationOverlay visible={(stage === "scraping" || stage === "regenerating") && !messages.some((m) => m.isStreaming && (m.content || "").length > 0)} />
                  <ImageGenerationLoader visible={stage === "generatingLogo"} variant="logo" />
                  <ImageGenerationLoader visible={stage === "generatingBoard" || stage === "generatingKit"} variant="brand_board" />
                  <ImageGenerationLoader visible={stage === "generatingImage"} variant="logo" />

                  {(stage === "awaitingFiles" || stage === "readyForLogo" || stage === "readyForBoard") && (
                    <QuickActions
                      onGenerateLogo={handleGenerateLogo}
                      onGenerateBrandBoard={handleGenerateBoard}
                      onGenerateBrandKit={handleGenerateBrandKit}
                      disabled={busy}
                      showLogo showBoard showKit
                    />
                  )}
                </div>
              </div>
            </div>

            <div className="relative z-10 px-6 pb-4 pt-1">
              <div className="mx-auto w-full max-w-3xl">
                <ChatBox onSend={handleSend} disabled={busy} showChips={false}
                  placeholder={stage === "idle" ? "Paste a website URL to begin..." : stage === "awaitingFiles" ? "Add a note or attach files..." : "Message AI Chat..."} />
              </div>
            </div>
          </>
        )}
      </main>

      <EditImageModal open={!!editTarget} onClose={() => !modifying && setEditTarget(null)} onSubmit={submitModification} currentImageUrl={editTarget?.url || ""} loading={modifying} />
    </div>
  );
}
