"use client";

import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import BrandOutputCard from "./BrandOutputCard";

export interface ChatMessage {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
  message_type?: "text" | "image" | "file" | "system";
  metadata?: {
    asset_id?: string;
    image_url?: string;
    asset_type?: string;
  } | null;
  isStreaming?: boolean;
}

interface Props {
  message: ChatMessage;
  onModify?: (assetId: string, currentUrl: string) => void;
}

export default function MessageBubble({ message, onModify }: Props) {
  if (message.role === "user") {
    return (
      <div className="flex justify-end animate-fade-in-up">
        <div className="max-w-[80%] rounded-2xl rounded-tr-md border border-line bg-white/[0.04] px-4 py-2.5 font-sans text-[14px] font-medium leading-7 tracking-tight text-ink backdrop-blur-md">
          {message.content}
        </div>
      </div>
    );
  }

  if (message.message_type === "image" && message.metadata?.image_url) {
    return (
      <div className="flex animate-fade-in-up">
        <AssistantAvatar />
        <div className="min-w-0 flex-1">
          {message.content && (
            <p className="mb-2 text-[13px] text-ink-mute">{message.content}</p>
          )}
          <BrandOutputCard
            imageUrl={message.metadata.image_url}
            assetId={message.metadata.asset_id || ""}
            assetType={message.metadata.asset_type || "logo"}
            onModify={onModify}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="flex animate-fade-in-up">
      <AssistantAvatar />
      <div className="min-w-0 flex-1">
        <div className={`markdown-body ${message.isStreaming ? "streaming-cursor" : ""}`}>
          <ReactMarkdown remarkPlugins={[remarkGfm]}>{message.content || ""}</ReactMarkdown>
        </div>
      </div>
    </div>
  );
}

function AssistantAvatar() {
  return <div className="souck-mono-pill mr-3 mt-1 shrink-0">SG</div>;
}
