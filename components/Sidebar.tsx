"use client";

import {
  Search,
  Home,
  LayoutTemplate,
  Compass,
  History,
  Wallet,
  Plus,
  ChevronDown,
  Trash2,
} from "lucide-react";
import type { Project } from "@/types";
import { useMemo, useState } from "react";

interface SidebarProps {
  projects: Project[];
  activeProjectId: string | null;
  onSelect: (id: string) => void;
  onCreate: () => void;
  onDelete: (id: string) => void;
  onOpenSettings?: () => void;
}

export default function Sidebar({
  projects,
  activeProjectId,
  onSelect,
  onCreate,
  onDelete,
  onOpenSettings,
}: SidebarProps) {
  const [query, setQuery] = useState("");

  const { recent, older } = useMemo(() => {
    const filter = (p: Project) => p.name.toLowerCase().includes(query.toLowerCase());
    const sorted = [...projects].filter(filter).sort(
      (a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime()
    );
    const cutoff = Date.now() - 1000 * 60 * 60 * 24 * 2;
    return {
      recent: sorted.filter((p) => new Date(p.updated_at).getTime() >= cutoff),
      older: sorted.filter((p) => new Date(p.updated_at).getTime() < cutoff),
    };
  }, [projects, query]);

  return (
    <aside className="relative z-20 flex h-screen w-[260px] shrink-0 flex-col border-r border-line bg-panel">
      {/* Brand */}
      <div className="flex items-center gap-2.5 px-5 pt-5 pb-4">
        <div className="souck-mono-pill">SG</div>
        <span className="font-display text-[20px] font-bold leading-none tracking-tight text-ink">
          Souck<em className="italic font-medium text-ink-mute">GPT</em>
        </span>
      </div>

      {/* Search */}
      <div className="px-3 pb-2">
        <div className="relative flex items-center">
          <Search size={14} className="absolute left-3 text-ink-subtle" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search chats"
            className="w-full rounded-lg border border-line bg-white/[0.02] py-2 pl-9 pr-12 font-sans text-[13px] font-medium text-ink placeholder-ink-subtle outline-none transition-colors focus:border-line-strong focus:bg-white/[0.04]"
          />
          <kbd className="absolute right-2.5 flex h-5 items-center gap-0.5 rounded-md border border-line bg-white/[0.03] px-1.5 font-ui text-[10px] font-bold text-ink-subtle">
            ⌘
          </kbd>
        </div>
      </div>

      {/* Nav */}
      <nav className="px-2 pt-2">
        <NavItem icon={<Home size={15} />} label="Home" active />
        <NavItem icon={<LayoutTemplate size={15} />} label="Templates" />
        <NavItem icon={<Compass size={15} />} label="Explore" />
        <NavItem icon={<History size={15} />} label="History" />
        <NavItem icon={<Wallet size={15} />} label="Wallet" />
      </nav>

      {/* New Project */}
      <div className="px-5 pb-1 pt-6">
        <button
          onClick={onCreate}
          className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-line bg-white/[0.03] py-2 font-ui text-[11px] font-bold uppercase tracking-[0.12em] text-ink-mute transition-colors hover:bg-white/[0.06] hover:text-ink"
        >
          <Plus size={13} />
          New Project
        </button>
      </div>

      {/* History sections */}
      <div className="flex-1 overflow-y-auto px-2 pt-4 pb-2 scrollbar-thin">
        {recent.length > 0 && (
          <Section label="Recent">
            {recent.map((p) => (
              <ChatRow key={p.id} project={p} active={activeProjectId === p.id} onSelect={onSelect} onDelete={onDelete} />
            ))}
          </Section>
        )}
        {older.length > 0 && (
          <Section label="Older">
            {older.map((p) => (
              <ChatRow key={p.id} project={p} active={activeProjectId === p.id} onSelect={onSelect} onDelete={onDelete} />
            ))}
          </Section>
        )}
        {projects.length === 0 && (
          <div className="px-4 pt-8 text-center text-[12px] text-ink-subtle">
            No chats yet. Hit <span className="text-ink">+ New Project</span> to begin.
          </div>
        )}
      </div>

      {/* User pill */}
      <div role="button" onClick={onOpenSettings} className="cursor-pointer m-3 flex items-center gap-3 rounded-xl border border-line bg-white/[0.03] px-2.5 py-2 transition-colors hover:bg-white/[0.06]">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-iris-violet to-iris-pink font-ui text-[12px] font-bold text-white">
          S
        </div>
        <div className="min-w-0 flex-1 leading-tight">
          <div className="truncate font-sans text-[13px] font-bold tracking-tight text-ink">SouckGPT User</div>
          <div className="font-ui text-[10.5px] font-semibold uppercase tracking-wider text-ink-subtle">Free Plan</div>
        </div>
        <button className="btn-ghost !p-1">
          <ChevronDown size={14} />
        </button>
      </div>
    </aside>
  );
}

function NavItem({ icon, label, active = false }: { icon: React.ReactNode; label: string; active?: boolean }) {
  return (
    <div className={`nav-item font-sans text-[13.5px] font-semibold ${active ? "active" : ""}`}>
      <span className="text-ink-mute">{icon}</span>
      <span>{label}</span>
    </div>
  );
}

function Section({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="mb-4">
      <div className="mb-1.5 px-3 font-ui text-[10px] font-bold uppercase tracking-[0.18em] text-ink-subtle">{label}</div>
      <div className="space-y-0.5">{children}</div>
    </div>
  );
}

function ChatRow({ project, active, onSelect, onDelete }: { project: Project; active: boolean; onSelect: (id: string) => void; onDelete: (id: string) => void }) {
  return (
    <div
      role="button" tabIndex={0}
      onClick={() => onSelect(project.id)}
      onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onSelect(project.id); } }}
      className={`group relative flex cursor-pointer items-center justify-between rounded-md px-3 py-1.5 font-sans text-[12.5px] font-medium transition-colors ${active ? "bg-white/[0.05] text-ink" : "text-ink-mute hover:bg-white/[0.03] hover:text-ink"}`}
    >
      <span className="truncate pr-6">{project.name}</span>
      <button
        type="button"
        onClick={(e) => { e.stopPropagation(); if (confirm(`Delete "${project.name}"?`)) onDelete(project.id); }}
        className="absolute right-1.5 rounded p-1 text-ink-dim opacity-0 transition-all hover:bg-white/10 hover:text-red-400 group-hover:opacity-100"
        aria-label="Delete chat"
      >
        <Trash2 size={11} />
      </button>
    </div>
  );
}
