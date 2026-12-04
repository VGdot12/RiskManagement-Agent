"use client";

import { useEffect, useRef, useState } from "react";
import {
  Activity, Bot, CalendarRange, ChevronDown, FlaskConical, GitBranch, LayoutGrid,
  Settings, ShieldAlert, Sparkles, Cpu, Code2, ClipboardList, Users,
} from "lucide-react";
import { PROJECT, REQUIREMENTS, SCENARIOS, STAGES } from "@/data/project";
import type { StageId } from "@/lib/types";
import { StoreProvider, useStore, type View } from "./store";
import { Avatar, Lozenge, Spinner, cx, STAGE_COLOR } from "./ui";
import { StageView } from "./StageView";
import { AnalysisView } from "./AnalysisView";
import { AnalysesList } from "./AnalysesList";
import { TraceabilityView } from "./TraceabilityView";
import { TimelineView } from "./TimelineView";
import { SettingsView } from "./SettingsView";

export function AppRoot() {
  return (
    <StoreProvider>
      <Shell />
    </StoreProvider>
  );
}

const STAGE_ICON: Record<StageId, React.ComponentType<{ size?: number; className?: string }>> = {
  CUS: Users,
  SYS: LayoutGrid,
  SAF: ShieldAlert,
  HW: Cpu,
  SW: Code2,
  TST: FlaskConical,
};

function Shell() {
  const { hydrated, view } = useStore();
  if (!hydrated) {
    return <div className="flex h-screen items-center justify-center text-ink-subtle"><Spinner /> <span className="ml-2">Loading workspace…</span></div>;
  }
  return (
    <div className="flex h-screen flex-col overflow-hidden">
      <TopBar />
      <div className="flex min-h-0 flex-1">
        <Sidebar />
        <main className="min-w-0 flex-1 overflow-hidden bg-white">
          {view.kind === "stage" && <StageView stage={view.stage} />}
          {view.kind === "analysis" && <AnalysisView id={view.id} />}
          {view.kind === "analyses" && <AnalysesList />}
          {view.kind === "trace" && <TraceabilityView />}
          {view.kind === "timeline" && <TimelineView />}
          {view.kind === "settings" && <SettingsView />}
        </main>
      </div>
    </div>
  );
}

function Logo() {
  return (
    <div className="flex items-center gap-2 pr-2">
      <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden>
        <rect width="24" height="24" rx="5" fill="#0c66e4" />
        <path d="M6 7h12M12 7v10M8 17h8" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" />
        <circle cx="18" cy="17" r="2" fill="#7ee2b8" />
      </svg>
      <span className="text-[15px] font-semibold tracking-tight text-ink">TraceFlow</span>
      <span className="rounded-[3px] bg-hover px-1 text-[10px] font-bold uppercase text-ink-subtle">ALM</span>
    </div>
  );
}

function TopBar() {
  const { status, engine, navigate, view, running } = useStore();
  const live = engine === "live" && status?.liveAvailable;
  return (
    <header className="z-20 flex h-14 shrink-0 items-center gap-2 border-b border-line bg-white px-3">
      <Logo />
      <nav className="ml-2 hidden items-center gap-0.5 md:flex">
        {[
          { label: "Projects", v: { kind: "stage", stage: "SYS" } as View, active: view.kind === "stage" || view.kind === "trace" || view.kind === "timeline" },
          { label: "Impact analyses", v: { kind: "analyses" } as View, active: view.kind === "analyses" || view.kind === "analysis" },
        ].map((n) => (
          <button
            key={n.label}
            onClick={() => navigate(n.v)}
            className={cx(
              "focus-ring relative flex h-14 items-center gap-1 whitespace-nowrap px-2.5 text-[14px] font-medium",
              n.active ? "text-brand" : "text-ink-subtle hover:text-ink",
            )}
          >
            {n.label}
            {n.active && <span className="absolute inset-x-2 bottom-0 h-[3px] rounded-t bg-brand" />}
          </button>
        ))}
        <ScenarioMenu />
      </nav>
      <div className="ml-auto flex items-center gap-2">
        {running?.status === "running" && (
          <button onClick={() => navigate({ kind: "analysis", id: "__running__" })} className="flex items-center gap-1.5 rounded-full bg-brand-soft px-2.5 py-1 text-[12px] font-medium text-brand-ink">
            <Spinner size={12} /> Agent running
          </button>
        )}
        <button
          onClick={() => navigate({ kind: "settings" })}
          className={cx(
            "flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-[12px] font-medium",
            live ? "border-[#4bce97] bg-ok-soft text-ok-ink" : "border-[#f5cd47] bg-yel-soft text-yel-ink",
          )}
          title={live ? `Live agent on your Claude plan${status?.email ? ` (${status.email})` : ""} · ${status?.model}` : "Agent engine — click to change or sign in"}
        >
          <Bot size={14} />
          {live ? "Your Claude plan" : status?.loggedIn === false && engine === "live" ? "Offline · sign in to Claude" : "Offline baseline"}
        </button>
        <button onClick={() => navigate({ kind: "settings" })} className="focus-ring rounded-full p-1.5 text-ink-subtle hover:bg-hover" aria-label="Settings"><Settings size={18} /></button>
        <Avatar name="Vaibhav Gurjar" size={28} />
      </div>
    </header>
  );
}

const KIND_STYLE = {
  cascading: { fg: "#ae2e24", bg: "#ffeceb", label: "Cascading" },
  limited: { fg: "#a54800", bg: "#fff3eb", label: "Limited" },
  editorial: { fg: "#216e4e", bg: "#dcfff1", label: "No impact" },
  generic: { fg: "#216e4e", bg: "#dcfff1", label: "No impact" },
};

function ScenarioMenu() {
  const { loadScenario } = useStore();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const h = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setOpen(false);
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);
  return (
    <div ref={ref} className="relative ml-2">
      <button
        onClick={() => setOpen((o) => !o)}
        className="focus-ring flex h-8 items-center gap-1.5 whitespace-nowrap rounded-[3px] bg-brand px-3 text-[14px] font-medium text-white hover:bg-brand-hover"
      >
        <Sparkles size={14} /> Demo scenarios <ChevronDown size={14} />
      </button>
      {open && (
        <div className="fade-in absolute left-0 top-10 z-30 w-[420px] rounded-[3px] border border-line bg-white py-2 shadow-[0_8px_12px_#091e4226,0_0_1px_#091e424f]">
          <div className="px-4 pb-2 text-[11px] font-bold uppercase tracking-wide text-ink-subtlest">Load a review comment into the composer</div>
          {SCENARIOS.map((s) => (
            <button
              key={s.id}
              onClick={() => { loadScenario(s); setOpen(false); }}
              className="flex w-full items-start gap-3 px-4 py-2 text-left hover:bg-hover"
            >
              <span className="mt-0.5 font-mono text-[12px] text-brand">{s.requirementId}</span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-2 text-[14px] font-medium text-ink">
                  {s.label}
                  <Lozenge fg={KIND_STYLE[s.kind].fg} bg={KIND_STYLE[s.kind].bg}>{KIND_STYLE[s.kind].label}</Lozenge>
                </span>
                <span className="block text-[12px] text-ink-subtle">{s.expect}</span>
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function Sidebar() {
  const { view, navigate, analyses } = useStore();
  const item = (active: boolean) =>
    cx(
      "focus-ring relative flex h-9 w-full items-center gap-2.5 rounded-[3px] px-2 text-left text-[14px]",
      active ? "bg-brand-soft font-medium text-brand-ink" : "text-ink-subtle hover:bg-hover",
    );
  return (
    <aside className="hidden w-[248px] shrink-0 flex-col overflow-y-auto border-r border-line bg-sunken px-2 py-4 md:flex">
      <div className="mb-4 flex items-center gap-2.5 px-2">
        <div className="flex h-8 w-8 items-center justify-center rounded-[4px] bg-[#1f845a] text-white"><Activity size={18} /></div>
        <div className="min-w-0">
          <div className="truncate text-[14px] font-semibold text-ink">{PROJECT.name}</div>
          <div className="truncate text-[12px] text-ink-subtle">Engineering project · {PROJECT.customer}</div>
        </div>
      </div>

      <div className="mb-1 px-2 text-[11px] font-bold uppercase tracking-wide text-ink-subtlest">Requirements</div>
      {STAGES.map((s) => {
        const Icon = STAGE_ICON[s.id];
        const active = view.kind === "stage" && view.stage === s.id;
        return (
          <button key={s.id} onClick={() => navigate({ kind: "stage", stage: s.id })} className={item(active)}>
            {active && <span className="absolute left-0 top-1.5 h-6 w-[3px] rounded bg-brand" />}
            <Icon size={16} className="shrink-0" />
            <span className="min-w-0 flex-1 truncate">{s.name}</span>
            <span className="h-2 w-2 rounded-[2px]" style={{ background: STAGE_COLOR[s.id] }} />
            <span className="text-[12px] text-ink-subtlest">{REQUIREMENTS.filter((r) => r.stage === s.id).length}</span>
          </button>
        );
      })}

      <div className="mb-1 mt-5 px-2 text-[11px] font-bold uppercase tracking-wide text-ink-subtlest">Traceability</div>
      <button onClick={() => navigate({ kind: "trace" })} className={item(view.kind === "trace")}><GitBranch size={16} /> Traceability matrix</button>
      <button onClick={() => navigate({ kind: "timeline" })} className={item(view.kind === "timeline")}><CalendarRange size={16} /> Program timeline</button>

      <div className="mb-1 mt-5 px-2 text-[11px] font-bold uppercase tracking-wide text-ink-subtlest">Change impact agent</div>
      <button onClick={() => navigate({ kind: "analyses" })} className={item(view.kind === "analyses" || view.kind === "analysis")}>
        <ClipboardList size={16} /> <span className="flex-1">Impact analyses</span>
        {analyses.length > 0 && <span className="rounded-full bg-[#091e420f] px-1.5 text-[12px] text-ink-subtle">{analyses.length}</span>}
      </button>
      <button onClick={() => navigate({ kind: "settings" })} className={item(view.kind === "settings")}><Bot size={16} /> Agent settings</button>

      <div className="mt-auto px-2 pt-6 text-[11px] leading-4 text-ink-subtlest">
        Prototype with illustrative data. The agent proposes; engineers decide. No record is changed by the agent.
      </div>
    </aside>
  );
}
