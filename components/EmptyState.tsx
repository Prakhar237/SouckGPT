"use client";

import ChatBox from "./ChatBox";

interface Props {
  hasProject: boolean;
  greeting: string;
  onCreateProject: () => void;
  onSend: (text: string, files: File[]) => void;
  busy: boolean;
}

export default function EmptyState({ hasProject, greeting, onCreateProject, onSend, busy }: Props) {
  if (!hasProject) {
    return (
      <div className="flex h-full items-center justify-center px-6 py-12">
        <div className="max-w-md text-center">
          <div className="mx-auto mb-6 flex justify-center">
            <div className="orb" />
          </div>
          <h2 className="font-display text-[34px] font-bold tracking-tight text-ink">
            Welcome to <em className="italic font-medium">SouckGPT</em>
          </h2>
          <p className="mx-auto mt-3 max-w-sm font-sans text-[13.5px] font-medium leading-relaxed text-ink-mute">
            Create a new project to begin researching and generating brand identities for your clients.
          </p>
          <button onClick={onCreateProject} className="btn-primary mt-7 font-sans font-bold uppercase tracking-wider !text-[12px]">
            Create your first project
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col items-center justify-center px-6 py-10">
      <div className="w-full max-w-2xl">
        <div className="mb-6 flex justify-center">
          <div className="orb" />
        </div>
        <h1 className="text-center font-display text-[44px] font-bold leading-[1.1] tracking-tight text-ink sm:text-[52px]">
          {greeting}
          <br />
          <span className="italic font-medium text-ink-mute">Can I help you with anything?</span>
        </h1>

        <div className="mt-10">
          <ChatBox onSend={onSend} disabled={busy} placeholder="Message AI Chat..." />
        </div>

        <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <InfoCard
            title="Brand Report"
            body="Drop a website link to scrape, then get a structured intelligence brief in seconds."
          />
          <InfoCard
            title="Logo & Monogram"
            body="Generate vector-style monograms tuned to the brand's tone and palette."
          />
          <InfoCard
            title="Brand Board"
            body="A full identity board with logo, type, and colors — generated and editable."
          />
        </div>
      </div>
    </div>
  );
}

function InfoCard({ title, body }: { title: string; body: string }) {
  return (
    <div className="glass p-4 transition-all hover:border-line-strong hover:bg-white/[0.04]">
      <div className="font-display text-[20px] font-bold tracking-tight text-ink">{title}</div>
      <div className="mt-2 font-sans text-[12.5px] font-medium leading-relaxed text-ink-mute">{body}</div>
    </div>
  );
}
