"use client";

import { useState } from "react";
import { Bot, CheckCircle2, ChevronDown, ChevronRight, Cpu, PlugZap, RefreshCw, RotateCcw, Sparkles, XCircle } from "lucide-react";
import { PROJECT } from "@/data/project";
import { DEFAULT_SETTINGS } from "@/lib/timeline";
import type { Severity, Status } from "@/lib/types";
import { useStore } from "./store";
import { Button, Card, SEV_STYLE, Spinner, cx } from "./ui";

export function SettingsView() {
  const { engine, setEngine, status, settings, updateSettings, resetDemo } = useStore();
  return (
    <div className="h-full overflow-y-auto px-6 py-5">
      <div className="flex items-center gap-1 text-[14px] text-ink-subtle">
        <span>Projects</span><ChevronRight size={14} /><span>{PROJECT.name}</span><ChevronRight size={14} /><span>Agent settings</span>
      </div>
      <h1 className="mt-2 text-[24px] font-semibold text-ink">Change impact agent settings</h1>

      <div className="mt-5 grid max-w-[1100px] grid-cols-1 gap-4 lg:grid-cols-2">
        <Card title="Engine">
          <div className="space-y-2">
            <EngineOption
              active={engine === "live" && Boolean(status?.liveAvailable)}
              disabled={!status?.liveAvailable}
              onClick={() => setEngine("live")}
              icon={<Sparkles size={18} />}
              title="Live agent · your Claude plan"
              body={status?.liveAvailable
                ? "Claude interprets the comment, judges each linked requirement and writes the assessment, using your Claude subscription through the Claude Agent SDK. No API key, no separate bill; runs count against your plan's usage limits."
                : "Not signed in yet. In the project folder run: npm run claude:login — then press Refresh below."}
            />
            <EngineOption
              active={engine === "heuristic" || !status?.liveAvailable}
              onClick={() => setEngine("heuristic")}
              icon={<Cpu size={18} />}
              title="Offline baseline (no AI)"
              body="Keyword and value matching. Runs without Claude, and shows what a rules-based approach misses."
            />
          </div>
          <ClaudeConnection />
        </Card>

        <Card title="Traversal">
          <label className="flex items-center justify-between text-[14px]">
            <span>Maximum traversal depth</span>
            <input type="number" min={1} max={10} value={settings.maxDepth} onChange={(e) => updateSettings({ maxDepth: Math.max(1, Math.min(10, Number(e.target.value) || 1)) })} className="h-8 w-20 rounded-[3px] border border-line px-2 text-right outline-none focus:border-brand" />
          </label>
          <label className="mt-3 flex items-center justify-between text-[14px]">
            <span>Data as-of date (drives status and rework start)</span>
            <input type="date" value={settings.asOf} onChange={(e) => e.target.value && updateSettings({ asOf: e.target.value })} className="h-8 rounded-[3px] border border-line px-2 outline-none focus:border-brand" />
          </label>
          <p className="mt-3 text-[12px] text-ink-subtle">Only requirements judged affected or uncertain propagate to the next level. Cleared links stop the ripple.</p>
        </Card>

        <ReworkModel>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <div>
              <div className="mb-2 text-[13px] font-semibold text-ink">Share of planned duration by severity</div>
          {(["high", "medium", "low"] as Severity[]).map((k) => (
            <label key={k} className="mb-2 flex items-center justify-between text-[14px]">
              <span className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full" style={{ background: SEV_STYLE[k].fill }} />{SEV_STYLE[k].label}</span>
              <span className="flex items-center gap-1">
                <input type="number" step={1} min={1} max={100} value={Math.round(settings.severityFactor[k] * 100)}
                  onChange={(e) => updateSettings({ severityFactor: { ...settings.severityFactor, [k]: Math.max(0.01, Math.min(1, Number(e.target.value) / 100)) } })}
                  className="h-8 w-20 rounded-[3px] border border-line px-2 text-right outline-none focus:border-brand" />%
              </span>
            </label>
          ))}
            </div>
            <div>
              <div className="mb-2 text-[13px] font-semibold text-ink">Maturity multiplier</div>
          {(["Done", "In Progress", "Not Started"] as Status[]).map((k) => (
            <label key={k} className="mb-2 flex items-center justify-between text-[14px]">
              <span>{k}</span>
              <span className="flex items-center gap-1">×
                <input type="number" step={0.05} min={0.05} max={2} value={settings.maturityFactor[k]}
                  onChange={(e) => updateSettings({ maturityFactor: { ...settings.maturityFactor, [k]: Math.max(0.05, Math.min(2, Number(e.target.value) || 0.05)) } })}
                  className="h-8 w-20 rounded-[3px] border border-line px-2 text-right outline-none focus:border-brand" />
              </span>
            </label>
          ))}
          <p className="mt-1 text-[12px] text-ink-subtle">Finished work costs more to change than work not yet started.</p>
            </div>
          </div>
        </ReworkModel>

        <Card title="Demo data" className="lg:col-span-2">
          <div className="flex flex-wrap items-center gap-3">
            <Button onClick={() => updateSettings(DEFAULT_SETTINGS)}><RotateCcw size={14} /> Restore default model settings</Button>
            <Button appearance="warning" onClick={() => { if (window.confirm("Clear all comments, analyses and dispositions stored in this browser?")) resetDemo(); }}>
              <Bot size={14} /> Reset demo (clear comments and analyses)
            </Button>
            <span className="text-[12px] text-ink-subtle">Comments, analyses and dispositions are stored in this browser only.</span>
          </div>
        </Card>
      </div>
    </div>
  );
}

function EngineOption({ active, disabled, onClick, icon, title, body }: { active: boolean; disabled?: boolean; onClick: () => void; icon: React.ReactNode; title: string; body: string }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={cx(
        "flex w-full items-start gap-3 rounded-[3px] border-2 p-3 text-left disabled:cursor-not-allowed disabled:opacity-60",
        active && !disabled ? "border-brand bg-brand-soft" : "border-line hover:bg-sunken",
      )}
    >
      <span className={cx("mt-0.5", active && !disabled ? "text-brand" : "text-ink-subtle")}>{icon}</span>
      <span>
        <span className="block text-[14px] font-semibold text-ink">{title}</span>
        <span className="block text-[13px] text-ink-subtle">{body}</span>
      </span>
    </button>
  );
}

function ClaudeConnection() {
  const { status, refreshStatus } = useStore();
  const [busy, setBusy] = useState(false);
  const [test, setTest] = useState<{ ok: boolean; greeting?: string; model?: string; viaSubscription?: boolean; apiKeySource?: string; ms?: number; error?: string } | null>(null);
  const signedIn = Boolean(status?.liveAvailable);

  async function runTest() {
    setBusy(true);
    setTest(null);
    try {
      const r = await fetch("/api/claude-test", { method: "POST" });
      setTest(await r.json());
    } catch (e) {
      setTest({ ok: false, error: e instanceof Error ? e.message : String(e) });
    } finally {
      setBusy(false);
      refreshStatus();
    }
  }

  return (
    <div className="mt-4 rounded-[3px] border border-line-subtle bg-sunken p-3 text-[13px]">
      <div className="flex items-center gap-2">
        {signedIn ? <CheckCircle2 size={16} className="text-ok" /> : <XCircle size={16} className="text-bad" />}
        <span className="font-semibold text-ink">{signedIn ? "Signed in to Claude" : "Not signed in to Claude"}</span>
        {status?.email && <span className="text-ink-subtle">· {status.email}</span>}
        {status?.subscription && <span className="text-ink-subtle">· {status.subscription}</span>}
        <span className="ml-auto flex gap-1.5">
          <Button size="sm" appearance="subtle" onClick={() => refreshStatus()}><RefreshCw size={13} /> Refresh</Button>
          <Button size="sm" disabled={!signedIn || busy} onClick={runTest}>{busy ? <Spinner size={13} /> : <PlugZap size={13} />} Test connection</Button>
        </span>
      </div>
      <div className="mt-1 text-ink-subtle">
        Model: {status?.model ?? "unknown"}{status?.authMethod && status.authMethod !== "none" ? ` · sign-in: ${status.authMethod}` : ""}
      </div>
      {!signedIn && (
        <pre className="mt-2 overflow-x-auto rounded-[3px] bg-white p-2 font-mono text-[12px] text-ink">npm run claude:login{"\n"}# a browser window opens: sign in with your Claude account</pre>
      )}
      {test && (
        <div className={cx("mt-2 rounded-[3px] p-2", test.ok ? "bg-ok-soft text-ok-ink" : "bg-bad-soft text-bad-ink")}>
          {test.ok ? (
            <>
              Connected in {((test.ms ?? 0) / 1000).toFixed(1)} s · model {test.model} · {test.viaSubscription ? "billed to your Claude plan" : `credential source: ${test.apiKeySource}`}
              {test.greeting && <span className="text-ink-subtle"> · “{test.greeting}”</span>}
            </>
          ) : (
            <>{test.error}</>
          )}
        </div>
      )}
      <p className="mt-2 text-[12px] text-ink-subtlest">
        Personal use on this computer only. The app listens on 127.0.0.1; do not expose it to other people, since Anthropic does not allow routing others&apos; requests through a Claude plan.
      </p>
    </div>
  );
}

function ReworkModel({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <section className="rounded-[3px] border border-line bg-white lg:col-span-2">
      <button onClick={() => setOpen((o) => !o)} className="flex w-full items-center gap-2 px-4 py-3 text-left hover:bg-sunken">
        {open ? <ChevronDown size={16} className="text-ink-subtle" /> : <ChevronRight size={16} className="text-ink-subtle" />}
        <span className="text-[14px] font-semibold text-ink">Rework model</span>
        <span className="text-[12px] text-ink-subtle">How rework days and schedule slip are calculated</span>
      </button>
      {open && <div className="border-t border-line-subtle p-4">{children}</div>}
    </section>
  );
}
