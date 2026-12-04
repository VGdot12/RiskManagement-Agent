"use client";

import { useRef, useState } from "react";
import {
  AlertTriangle, ArrowRight, Bot, Check, CheckCircle2, ChevronDown, ChevronRight, Clock, Cpu, Download,
  GitBranch, Layers, ListChecks, RefreshCw, Sparkles, Users, X, XCircle,
} from "lucide-react";
import { PROJECT, STAGES } from "@/data/project";
import { REQ_BY_ID, STAGE_BY_ID, TEAM_BY_ID, byStageThenId, fmtDate } from "@/lib/graph";
import type { AnalysisResult, Classification, Interpretation, Severity, TraceStep } from "@/lib/types";
import { useStore, type Running } from "./store";
import { PropagationMap } from "./PropagationMap";
import { ImpactGantt } from "./ImpactGantt";
import {
  Avatar, Button, CATEGORY_LABEL, Card, Lozenge, SectionLabel, SEV_STYLE, Spinner, StageTag, STAGE_COLOR, VerdictLozenge, cx, teamName,
} from "./ui";

export function AnalysisView({ id }: { id: string }) {
  const { analyses, running } = useStore();
  if (id === "__running__") {
    if (!running) return <Empty text="No analysis is running." />;
    return <RunningView run={running} />;
  }
  const a = analyses.find((x) => x.id === id);
  if (!a) return <Empty text="Analysis not found." />;
  return <ResultView a={a} />;
}

function Empty({ text }: { text: string }) {
  return <div className="flex h-full items-center justify-center text-ink-subtle">{text}</div>;
}

/* ================= Running ================= */

function RunningView({ run }: { run: Running }) {
  const { navigate, rerun } = useStore();
  const r = REQ_BY_ID[run.input.requirementId];
  const again = { requirementId: run.input.requirementId, mode: run.input.mode, comment: run.input.comment, proposedText: run.input.proposedText, author: run.input.author };
  return (
    <div className="h-full overflow-y-auto bg-sunken">
      <div className="mx-auto max-w-[1280px] px-6 py-5">
        <Breadcrumb tail="New analysis" />
        <div className="mt-2 flex items-center gap-3">
          <h1 className="text-[24px] font-semibold text-ink">Impact analysis</h1>
          {run.status === "running" ? (
            <Lozenge fg="#0055cc" bg="#e9f2ff"><span className="flex items-center gap-1"><Spinner size={10} /> Running</span></Lozenge>
          ) : (
            <Lozenge fg="#ae2e24" bg="#ffeceb">Failed</Lozenge>
          )}
          <EngineBadge engine={run.input.engine} />
        </div>
        <TriggerCard reqId={r.id} author={run.input.author} mode={run.input.mode} comment={run.input.comment} proposedText={run.input.proposedText} />

        {run.status === "error" && (
          <div className="mt-4 flex items-start gap-3 rounded-[3px] border border-[#fd9891] bg-bad-soft p-4">
            <XCircle className="mt-0.5 shrink-0 text-bad" size={18} />
            <div className="flex-1">
              <div className="font-semibold text-bad-ink">The agent could not complete the analysis</div>
              <div className="mt-1 text-[13px] text-ink">{run.error}</div>
              <div className="mt-3 flex gap-2">
                <Button size="sm" onClick={() => rerun(again, run.input.engine)}>
                  <RefreshCw size={14} /> Retry
                </Button>
                <Button size="sm" appearance="subtle" onClick={() => rerun(again, "heuristic")}>
                  Run offline baseline instead
                </Button>
                <Button size="sm" appearance="subtle" onClick={() => navigate({ kind: "stage", stage: r.stage })}>Back to requirements</Button>
              </div>
            </div>
          </div>
        )}

        <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-[360px_1fr]">
          <Card title={<span className="flex items-center gap-2"><Bot size={16} className="text-brand" /> Agent activity</span>}>
            <TraceLog steps={run.trace} live={run.status === "running"} />
          </Card>
          <div className="space-y-4">
            {run.interpretation && <ChangeCard i={run.interpretation} reqId={r.id} />}
            <Card title="Propagation (building)">
              <PropagationMap originId={r.id} classifications={run.classifications} interpretation={run.interpretation} />
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ================= Result ================= */

function ResultView({ a }: { a: AnalysisResult }) {
  const { rerun, status, running } = useStore();
  const r = REQ_BY_ID[a.requirementId];
  const i = a.interpretation;
  const m = a.metrics;
  const [showTrace, setShowTrace] = useState(false);
  const scrollTo = (id: string) => document.getElementById(`row-${id}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
  const other = a.engine === "live" ? "heuristic" : "live";

  return (
    <div className="h-full overflow-y-auto bg-sunken">
      <div className="mx-auto max-w-[1280px] px-6 py-5">
        <Breadcrumb tail={a.id} />
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <h1 className="text-[24px] font-semibold text-ink">Impact analysis {a.id}</h1>
          <Lozenge fg="#216e4e" bg="#dcfff1">Completed</Lozenge>
          <EngineBadge engine={a.engine} model={a.modelName} />
          <span className="flex items-center gap-1 text-[12px] text-ink-subtle"><Clock size={12} /> {(a.durationMs / 1000).toFixed(1)} s · {new Date(a.createdAt).toLocaleString()}</span>
          <div className="ml-auto flex gap-2">
            <Button
              size="sm"
              disabled={running?.status === "running" || (other === "live" && !status?.liveAvailable)}
              onClick={() => rerun(a, other)}
              title={other === "live" && !status?.liveAvailable ? "Sign in first: npm run claude:login" : undefined}
            >
              <RefreshCw size={14} /> Re-run with {other === "live" ? "live agent" : "offline baseline"}
            </Button>
            <Button size="sm" onClick={() => downloadReport(a)}><Download size={14} /> Export report</Button>
          </div>
        </div>

        <TriggerCard reqId={r.id} author={a.author} mode={a.mode} comment={a.comment} proposedText={a.proposedText} />
        <VerdictBanner a={a} />
        <KpiRow a={a} />

        <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
          <ChangeCard i={i} reqId={r.id} />
          <SummaryCard a={a} />
        </div>

        {m && (
          <>
            <Card className="mt-4" title={<span className="flex items-center gap-2"><GitBranch size={16} className="text-ink-subtle" /> How the change propagates</span>}
              actions={<span className="text-[12px] text-ink-subtle">Hover a box for the agent&apos;s reasoning · click to jump to it</span>}>
              <PropagationMap originId={r.id} classifications={a.classifications} interpretation={i} onSelect={scrollTo} />
            </Card>

            <ImpactTable a={a} />

            <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-[1fr_360px]">
              <Card title={<span className="flex items-center gap-2"><Clock size={16} className="text-ink-subtle" /> Timeline impact</span>}
                actions={<span className="text-[12px] text-ink-subtle">Deterministic model · see assumptions below</span>}>
                <ImpactGantt items={[...m.rework].sort((x, y) => byStageThenId(x.id, y.id))} asOf={a.settings.asOf} onSelect={scrollTo} />
                <StageEnds a={a} />
              </Card>
              <Card title={<span className="flex items-center gap-2"><Users size={16} className="text-ink-subtle" /> Teams with rework</span>}>
                <TeamBars a={a} />
              </Card>
            </div>
          </>
        )}

        <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
          <Card
            title={<span className="flex items-center gap-2"><Bot size={16} className="text-ink-subtle" /> Agent activity log</span>}
            actions={<button onClick={() => setShowTrace((s) => !s)} className="flex items-center gap-1 text-[12px] text-brand hover:underline">{showTrace ? "Hide" : `Show ${a.trace.length} steps`}{showTrace ? <ChevronDown size={14} /> : <ChevronRight size={14} />}</button>}
          >
            {showTrace ? <TraceLog steps={a.trace} /> : <p className="text-[13px] text-ink-subtle">{a.trace.length} steps in {(a.durationMs / 1000).toFixed(1)} s. The agent read the requirement, interpreted the input, walked the trace links level by level and handed the results to the schedule model.</p>}
          </Card>
          <Assumptions a={a} />
        </div>
      </div>
    </div>
  );
}

function Breadcrumb({ tail }: { tail: string }) {
  const { navigate } = useStore();
  return (
    <div className="flex items-center gap-1 text-[14px] text-ink-subtle">
      <span>Projects</span><ChevronRight size={14} /><span>{PROJECT.name}</span><ChevronRight size={14} />
      <button onClick={() => navigate({ kind: "analyses" })} className="hover:text-brand hover:underline">Impact analyses</button>
      <ChevronRight size={14} /><span className="text-ink">{tail}</span>
    </div>
  );
}

function EngineBadge({ engine, model }: { engine: "live" | "heuristic"; model?: string }) {
  return engine === "live" ? (
    <span className="flex items-center gap-1 rounded-full border border-[#4bce97] bg-ok-soft px-2 py-0.5 text-[12px] font-medium text-ok-ink"><Sparkles size={12} /> Live agent · your Claude plan{model ? ` · ${model}` : ""}</span>
  ) : (
    <span className="flex items-center gap-1 rounded-full border border-[#f5cd47] bg-yel-soft px-2 py-0.5 text-[12px] font-medium text-yel-ink" title="Keyword and value matching; no language model">
      <Cpu size={12} /> Offline baseline (no AI)
    </span>
  );
}

function TriggerCard({ reqId, author, mode, comment, proposedText }: { reqId: string; author: string; mode: "comment" | "edit"; comment: string; proposedText?: string }) {
  const { openReq } = useStore();
  const r = REQ_BY_ID[reqId];
  return (
    <div className="mt-4 rounded-[3px] border border-line bg-white p-4">
      <div className="flex flex-wrap items-center gap-2 text-[13px] text-ink-subtle">
        <span className="font-semibold uppercase tracking-wide text-ink-subtlest" style={{ fontSize: 11 }}>Trigger</span>
        <span>{mode === "edit" ? "Proposed text change" : "Review comment"} on</span>
        <button onClick={() => openReq(r.id)} className="font-semibold text-brand hover:underline">{r.id} {r.title}</button>
        <StageTag stage={r.stage} />
      </div>
      <div className="mt-3 flex gap-3">
        <Avatar name={author} size={32} />
        <div className="min-w-0 flex-1">
          <div className="text-[13px] font-semibold text-ink">{author}</div>
          {mode === "edit" ? (
            <div className="mt-1 grid grid-cols-1 gap-2 md:grid-cols-2">
              <div className="rounded-[3px] border border-line-subtle bg-sunken p-2 text-[13px]"><SectionLabel>Current text</SectionLabel><WordDiff a={r.text} b={proposedText ?? ""} side="a" /></div>
              <div className="rounded-[3px] border border-[#cce0ff] bg-brand-soft p-2 text-[13px]"><SectionLabel>Proposed text</SectionLabel><WordDiff a={r.text} b={proposedText ?? ""} side="b" /></div>
              {comment && <p className="text-[13px] text-ink-subtle md:col-span-2">{comment}</p>}
            </div>
          ) : (
            <blockquote className="mt-1 border-l-[3px] border-line pl-3 text-[14px] text-ink">{comment}</blockquote>
          )}
        </div>
      </div>
    </div>
  );
}

/** Minimal word-level diff (LCS) for the edit view. */
function WordDiff({ a, b, side }: { a: string; b: string; side: "a" | "b" }) {
  const A = a.split(/(\s+)/), B = b.split(/(\s+)/);
  const n = A.length, m = B.length;
  const dp = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0));
  for (let x = n - 1; x >= 0; x--) for (let y = m - 1; y >= 0; y--) dp[x][y] = A[x] === B[y] ? dp[x + 1][y + 1] + 1 : Math.max(dp[x + 1][y], dp[x][y + 1]);
  const keepA = new Set<number>(), keepB = new Set<number>();
  for (let x = 0, y = 0; x < n && y < m; ) {
    if (A[x] === B[y]) { keepA.add(x); keepB.add(y); x++; y++; } else if (dp[x + 1][y] >= dp[x][y + 1]) x++; else y++;
  }
  const words = side === "a" ? A : B;
  const keep = side === "a" ? keepA : keepB;
  return (
    <span className="leading-[22px]">
      {words.map((w, k) =>
        keep.has(k) || !w.trim() ? <span key={k}>{w}</span> : (
          <span key={k} className={side === "a" ? "rounded-[2px] bg-[#ffd5d2] text-bad-ink line-through" : "rounded-[2px] bg-[#baf3db] text-ok-ink"}>{w}</span>
        ),
      )}
    </span>
  );
}

function VerdictBanner({ a }: { a: AnalysisResult }) {
  const o = a.summary.overall;
  const none = o === "none";
  const st = none ? { fg: "#216e4e", bg: "#dcfff1", border: "#4bce97" } : { fg: SEV_STYLE[o].fg, bg: SEV_STYLE[o].bg, border: SEV_STYLE[o].fill };
  return (
    <div className="mt-4 flex items-center gap-4 rounded-[3px] border-l-4 bg-white p-4" style={{ borderLeftColor: st.border, background: st.bg }}>
      {none ? <CheckCircle2 size={28} style={{ color: st.border }} /> : <AlertTriangle size={28} style={{ color: st.border }} />}
      <div className="min-w-0 flex-1">
        <div className="text-[18px] font-semibold" style={{ color: st.fg }}>
          {none ? "No impact" : `${SEV_STYLE[o].label} impact`}
          <span className="ml-2 text-[14px] font-medium text-ink-subtle">· {CATEGORY_LABEL[a.interpretation.category]}</span>
        </div>
        <div className="mt-0.5 text-[14px] text-ink">{a.interpretation.changeSummary}</div>
      </div>
      {a.interpretation.upstreamConflicts.length > 0 && (
        <span className="flex items-center gap-1.5 rounded-[3px] bg-white px-2 py-1 text-[12px] font-medium text-bad-ink">
          <AlertTriangle size={14} /> {a.interpretation.upstreamConflicts.length} upstream conflict
        </span>
      )}
    </div>
  );
}

function KpiRow({ a }: { a: AnalysisResult }) {
  const m = a.metrics;
  const uncertain = a.classifications.filter((c) => c.verdict === "uncertain");
  const impactedIds = m ? [...m.rework].sort((x, y) => byStageThenId(x.id, y.id)) : [];
  const slips = m ? m.rework.filter((r) => r.slipDays > 0).sort((x, y) => y.slipDays - x.slipDays) : [];

  const empty = <div className="text-[12px] text-ink-subtle">Nothing impacted.</div>;
  const tiles: { icon: React.ReactNode; label: string; value: string; sub: string; extra: React.ReactNode; detail: React.ReactNode; danger?: boolean }[] = [
    {
      icon: <Layers size={16} />, label: "Stages impacted",
      value: m ? `${m.stagesImpacted.length}` : "0", sub: `of ${STAGES.length}`,
      extra: (
        <div className="mt-2 flex gap-1">
          {STAGES.map((s) => (
            <span key={s.id} title={s.name} className="h-2 flex-1 rounded-[2px]" style={{ background: m?.stagesImpacted.includes(s.id) ? STAGE_COLOR[s.id] : "#ebecf0" }} />
          ))}
        </div>
      ),
      detail: (
        <ul className="space-y-1">
          {STAGES.map((s) => {
            const n = impactedIds.filter((r) => r.stage === s.id).length;
            return (
              <li key={s.id} className={cx("flex items-center gap-2 text-[12px]", n ? "text-ink" : "text-ink-subtlest")}>
                <span className="h-2 w-2 rounded-[2px]" style={{ background: n ? STAGE_COLOR[s.id] : "#dcdfe4" }} />
                <span className="flex-1">{s.name}</span>
                <span className={n ? "font-semibold" : ""}>{n ? `${n} req` : "not impacted"}</span>
              </li>
            );
          })}
        </ul>
      ),
    },
    {
      icon: <ListChecks size={16} />, label: "Requirements impacted",
      value: m ? `${m.requirementsImpacted}` : "0",
      sub: m ? `incl. origin · ${m.requirementsTraversed} assessed` : "traversal skipped",
      extra: uncertain.length ? <div className="mt-2 text-[12px] font-medium text-pur-ink">+{uncertain.length} need expert review</div> : <div className="mt-2 text-[12px] text-ink-subtlest">0 need expert review</div>,
      detail: impactedIds.length ? (
        <ul className="max-h-64 space-y-1 overflow-y-auto">
          {impactedIds.map((r) => (
            <li key={r.id} className="flex items-center gap-2 text-[12px]">
              <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: r.isOrigin ? "#0c66e4" : SEV_STYLE[r.severity].fill }} />
              <span className="w-14 shrink-0 font-semibold text-ink">{r.id}</span>
              <span className="min-w-0 flex-1 truncate text-ink-subtle">{REQ_BY_ID[r.id].title}</span>
              <span className="shrink-0 text-ink-subtlest">{r.isOrigin ? "origin" : SEV_STYLE[r.severity].label.toLowerCase()}</span>
            </li>
          ))}
          {uncertain.map((c) => (
            <li key={c.id} className="flex items-center gap-2 text-[12px]">
              <span className="h-2 w-2 shrink-0 rounded-full border border-dashed border-pur" />
              <span className="w-14 shrink-0 font-semibold text-pur-ink">{c.id}</span>
              <span className="min-w-0 flex-1 truncate text-ink-subtle">{REQ_BY_ID[c.id].title}</span>
              <span className="shrink-0 text-pur-ink">review</span>
            </li>
          ))}
        </ul>
      ) : empty,
    },
    {
      icon: <Users size={16} />, label: "Teams with rework",
      value: m ? `${m.teams.length}` : "0", sub: m ? "teams" : "no rework",
      extra: <div className="mt-2 truncate text-[12px] text-ink-subtle">{m?.teams.map((t) => TEAM_BY_ID[t.team].name).join(", ") || "—"}</div>,
      detail: m && m.teams.length ? (
        <ul className="space-y-1.5">
          {m.teams.map((t) => (
            <li key={t.team} className="text-[12px]">
              <div className="flex justify-between gap-2"><span className="font-semibold text-ink">{TEAM_BY_ID[t.team].name}</span><span className="shrink-0 whitespace-nowrap text-ink-subtle">{t.count} req · {t.reworkDays} d</span></div>
              <div className="text-ink-subtlest">{t.ids.join(", ")}</div>
            </li>
          ))}
        </ul>
      ) : empty,
    },
    {
      icon: <Clock size={16} />, label: "Rework effort",
      value: m ? `${m.totalReworkDays}` : "0", sub: "engineering days",
      extra: <div className="mt-2 text-[12px] text-ink-subtle">{m ? `Critical path ${m.criticalPathDays} days` : "—"}</div>,
      detail: impactedIds.length ? (
        <ul className="max-h-64 space-y-1 overflow-y-auto">
          {[...impactedIds].sort((x, y) => y.reworkDays - x.reworkDays).map((r) => (
            <li key={r.id} className="flex items-center gap-2 text-[12px]">
              <span className="w-14 shrink-0 font-semibold text-ink">{r.id}</span>
              <span className="min-w-0 flex-1 truncate text-ink-subtle">{REQ_BY_ID[r.id].title}</span>
              <span className="shrink-0 font-medium text-ink">{r.reworkDays} d</span>
            </li>
          ))}
        </ul>
      ) : empty,
    },
    {
      icon: <AlertTriangle size={16} />, label: "Schedule impact",
      value: m && m.maxSlipDays > 0 ? `+${m.maxSlipDays}` : "0", sub: "days largest slip",
      danger: Boolean(m && m.maxSlipDays > 0),
      extra: <div className="mt-2 text-[12px] text-ink-subtle">{m?.maxSlipDriver ? `Driven by ${m.maxSlipDriver}` : "No milestone moves"}</div>,
      detail: slips.length ? (
        <ul className="space-y-1">
          {slips.map((r) => (
            <li key={r.id} className="flex items-center gap-2 text-[12px]">
              <span className="w-14 shrink-0 font-semibold text-ink">{r.id}</span>
              <span className="min-w-0 flex-1 truncate text-ink-subtle">{fmtDate(r.originalEnd, false)} → {fmtDate(r.newEnd, false)}</span>
              <span className="shrink-0 font-semibold text-bad-ink">+{r.slipDays} d</span>
            </li>
          ))}
        </ul>
      ) : <div className="text-[12px] text-ink-subtle">No requirement moves past its planned end.</div>,
    },
  ];
  return (
    <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
      {tiles.map((t, k) => <HoverTile key={t.label} {...t} alignRight={k >= 3} />)}
    </div>
  );
}

/** A KPI tile that reveals its detail after the pointer rests on it for 2 seconds. */
function HoverTile({ icon, label, value, sub, extra, detail, danger, alignRight }: { icon: React.ReactNode; label: string; value: string; sub: string; extra: React.ReactNode; detail: React.ReactNode; danger?: boolean; alignRight?: boolean }) {
  const [phase, setPhase] = useState<"idle" | "arming" | "open">("idle");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const enter = () => {
    setPhase("arming");
    timer.current = setTimeout(() => setPhase("open"), 2000);
  };
  const leave = () => {
    if (timer.current) clearTimeout(timer.current);
    setPhase("idle");
  };
  return (
    <div className="relative" onMouseEnter={enter} onMouseLeave={leave}>
      <div className={cx("relative overflow-hidden rounded-[3px] border bg-white p-4 transition-shadow", phase === "open" ? "border-brand shadow-[0_8px_16px_#091e4226]" : "border-line")}>
        <div className="flex items-center gap-1.5 text-[12px] font-semibold text-ink-subtle">{icon}{label}</div>
        <div className="mt-2 flex items-baseline gap-1.5">
          <span className={cx("text-[28px] font-semibold leading-8", danger ? "text-bad-ink" : "text-ink")}>{value}</span>
          <span className="text-[12px] text-ink-subtle">{sub}</span>
        </div>
        {extra}
        <span
          className="absolute bottom-0 left-0 h-[3px] bg-brand"
          style={{ width: phase === "idle" ? "0%" : "100%", transition: phase === "arming" ? "width 2s linear" : "none", opacity: phase === "open" ? 0 : 1 }}
        />
      </div>
      {phase === "open" && (
        <div className={cx("fade-in absolute top-full z-30 -mt-px w-[340px] max-w-[90vw] rounded-b-[3px] border border-brand bg-white p-3 shadow-[0_12px_20px_#091e4226]", alignRight ? "right-0" : "left-0")}>
          <div className="mb-2 text-[11px] font-bold uppercase tracking-wide text-ink-subtlest">{label}</div>
          {detail}
        </div>
      )}
    </div>
  );
}

function ChangeCard({ i, reqId }: { i: Interpretation; reqId: string }) {
  return (
    <Card title={<span className="flex items-center gap-2"><Sparkles size={16} className="text-ink-subtle" /> Change summary</span>}
      actions={<Lozenge fg={i.impliesChange ? "#a54800" : "#216e4e"} bg={i.impliesChange ? "#fff3eb" : "#dcfff1"}>{CATEGORY_LABEL[i.category]}</Lozenge>}>
      <p className="text-[14px] text-ink">{i.changeSummary}</p>
      {i.parameters.length > 0 && (
        <table className="mt-3 w-full text-[13px]">
          <thead><tr className="text-left text-[12px] text-ink-subtle"><th className="pb-1 font-semibold">Parameter</th><th className="pb-1 font-semibold">From</th><th /><th className="pb-1 font-semibold">To</th></tr></thead>
          <tbody>
            {i.parameters.map((p, k) => (
              <tr key={k} className="border-t border-line-subtle">
                <td className="py-1.5 pr-2 text-ink">{p.name}</td>
                <td className="py-1.5 pr-2 font-mono text-[12px] text-bad-ink line-through decoration-1">{p.from}</td>
                <td className="py-1.5 pr-2 text-ink-subtlest"><ArrowRight size={12} /></td>
                <td className="py-1.5 font-mono text-[12px] font-semibold text-ok-ink">{p.to}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {i.proposedRequirementText && (
        <div className="mt-3">
          <SectionLabel>Proposed text for {reqId}</SectionLabel>
          <p className="rounded-[3px] border border-[#cce0ff] bg-brand-soft p-2.5 text-[13px] text-ink">{i.proposedRequirementText}</p>
        </div>
      )}
      <div className="mt-3">
        <SectionLabel>Agent rationale</SectionLabel>
        <p className="text-[13px] text-ink-subtle">{i.rationale}</p>
      </div>
      {i.upstreamConflicts.length > 0 && (
        <div className="mt-3 rounded-[3px] border border-[#fd9891] bg-bad-soft p-2.5">
          <div className="flex items-center gap-1.5 text-[13px] font-semibold text-bad-ink"><AlertTriangle size={14} /> Upstream consistency</div>
          <ul className="mt-1 space-y-1 text-[13px] text-ink">
            {i.upstreamConflicts.map((u) => <li key={u.id}><span className="font-semibold">{u.id}</span> {REQ_BY_ID[u.id]?.title}: {u.issue}</li>)}
          </ul>
        </div>
      )}
    </Card>
  );
}

function SummaryCard({ a }: { a: AnalysisResult }) {
  const s = a.summary;
  return (
    <Card title={<span className="flex items-center gap-2"><Bot size={16} className="text-ink-subtle" /> Impact summary</span>}
      actions={<Lozenge fg={SEV_STYLE[s.overall].fg} bg={SEV_STYLE[s.overall].bg}>{s.overall === "none" ? "No impact" : `${s.overall} impact`}</Lozenge>}>
      <p className="text-[14px] leading-[22px] text-ink">{s.impactSummary}</p>
    </Card>
  );
}

function ImpactTable({ a }: { a: AnalysisResult }) {
  const { dispositions, setDisposition, openReq } = useStore();
  const [showCleared, setShowCleared] = useState(false);
  const d = dispositions[a.id] ?? {};
  const relevant = a.classifications.filter((c) => c.verdict !== "not_affected").sort((x, y) => byStageThenId(x.id, y.id));
  const cleared = a.classifications.filter((c) => c.verdict === "not_affected").sort((x, y) => byStageThenId(x.id, y.id));
  const total = relevant.length;
  const done = relevant.filter((c) => d[c.id]).length;
  const rework = new Map(a.metrics?.rework.map((r) => [r.id, r]));

  const row = (c: Classification) => {
    const r = REQ_BY_ID[c.id];
    const rw = rework.get(c.id);
    return (
      <tr key={c.id} id={`row-${c.id}`} className={cx("align-top", d[c.id] === "rejected" && "opacity-60")}>
        <td className="border-b border-line-subtle py-2.5 pl-4 pr-2">
          <button onClick={() => openReq(c.id)} className="font-semibold text-brand hover:underline">{c.id}</button>
          <div className="max-w-[220px] text-[12px] text-ink-subtle">{r.title}</div>
        </td>
        <td className="border-b border-line-subtle px-2 py-2.5"><StageTag stage={r.stage} /><div className="mt-0.5 text-[12px] text-ink-subtlest">{teamName(r.team)}</div></td>
        <td className="border-b border-line-subtle px-2 py-2.5"><VerdictLozenge verdict={c.verdict} severity={c.severity} /></td>
        <td className="border-b border-line-subtle px-2 py-2.5"><Confidence v={c.confidence} /></td>
        <td className="border-b border-line-subtle px-2 py-2.5 text-[13px] text-ink">
          {c.reason}
          {c.evidence && <div className="mt-1 text-[12px] italic text-ink-subtle">“{c.evidence}”</div>}
          <div className="mt-1 text-[11px] text-ink-subtlest">Reached via {c.via.join(", ")} · level {c.depth}</div>
        </td>
        <td className="whitespace-nowrap border-b border-line-subtle px-2 py-2.5 text-[12px] text-ink-subtle">
          {rw ? <>{rw.reworkDays}d{rw.slipDays > 0 && <span className="ml-1 font-semibold text-bad-ink">+{rw.slipDays}d</span>}</> : "—"}
        </td>
        <td className="whitespace-nowrap border-b border-line-subtle px-2 py-2.5 pr-4">
          <div className="flex gap-1">
            <button
              onClick={() => setDisposition(a.id, c.id, d[c.id] === "accepted" ? null : "accepted")}
              className={cx("flex h-7 items-center gap-1 rounded-[3px] px-2 text-[12px] font-medium", d[c.id] === "accepted" ? "bg-ok text-white" : "bg-[#091e420f] text-ink hover:bg-[#091e4224]")}
            ><Check size={12} /> Accept</button>
            <button
              onClick={() => setDisposition(a.id, c.id, d[c.id] === "rejected" ? null : "rejected")}
              className={cx("flex h-7 items-center gap-1 rounded-[3px] px-2 text-[12px] font-medium", d[c.id] === "rejected" ? "bg-bad text-white" : "bg-[#091e420f] text-ink hover:bg-[#091e4224]")}
            ><X size={12} /> Reject</button>
          </div>
        </td>
      </tr>
    );
  };

  return (
    <Card className="mt-4" pad={false}
      title={<span className="flex items-center gap-2"><ListChecks size={16} className="text-ink-subtle" /> Proposed impact set · expert disposition</span>}
      actions={
        <div className="flex items-center gap-2 text-[12px] text-ink-subtle">
          <span>{done} of {total} dispositioned</span>
          <span className="h-1.5 w-24 overflow-hidden rounded-full bg-line-subtle"><span className="block h-full bg-ok" style={{ width: `${total ? (done / total) * 100 : 0}%` }} /></span>
        </div>
      }>
      <table className="w-full border-separate border-spacing-0 text-[14px]">
        <thead>
          <tr className="text-left text-[12px] font-semibold text-ink-subtle">
            {["Requirement", "Stage · team", "Verdict", "Confidence", "Agent reasoning and evidence", "Rework", "Disposition"].map((h, k) => (
              <th key={h} className={cx("border-b-2 border-line px-2 py-2", k === 0 && "pl-4", k === 6 && "pr-4")}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          <tr className="align-top bg-brand-soft/50">
            <td className="border-b border-line-subtle py-2.5 pl-4 pr-2">
              <span className="font-semibold text-brand">{a.requirementId}</span>
              <div className="max-w-[220px] text-[12px] text-ink-subtle">{REQ_BY_ID[a.requirementId].title}</div>
            </td>
            <td className="border-b border-line-subtle px-2 py-2.5"><StageTag stage={REQ_BY_ID[a.requirementId].stage} /><div className="mt-0.5 text-[12px] text-ink-subtlest">{teamName(REQ_BY_ID[a.requirementId].team)}</div></td>
            <td className="border-b border-line-subtle px-2 py-2.5"><Lozenge fg="#0055cc" bg="#e9f2ff">Origin</Lozenge></td>
            <td className="border-b border-line-subtle px-2 py-2.5 text-[12px] text-ink-subtlest">—</td>
            <td className="border-b border-line-subtle px-2 py-2.5 text-[13px] text-ink">{a.interpretation.changeSummary}</td>
            <td className="whitespace-nowrap border-b border-line-subtle px-2 py-2.5 text-[12px] text-ink-subtle">
              {rework.get(a.requirementId) ? `${rework.get(a.requirementId)!.reworkDays}d` : "—"}
            </td>
            <td className="border-b border-line-subtle px-2 py-2.5 pr-4 text-[12px] text-ink-subtle">Owner updates in ALM</td>
          </tr>
          {relevant.map(row)}
        </tbody>
      </table>
      <div className="border-t border-line-subtle px-4 py-2.5">
        <button onClick={() => setShowCleared((s) => !s)} className="flex items-center gap-1 text-[13px] font-medium text-ink-subtle hover:text-ink">
          {showCleared ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
          Linked but not affected ({cleared.length}) — checked and cleared by the agent
        </button>
        {showCleared && (
          <ul className="mt-2 divide-y divide-line-subtle rounded-[3px] border border-line-subtle">
            {cleared.map((c) => (
              <li key={c.id} id={`row-${c.id}`} className="flex gap-3 px-3 py-2 text-[13px]">
                <span className="w-16 shrink-0 font-semibold text-ink-subtle">{c.id}</span>
                <span className="w-44 shrink-0 truncate text-ink-subtle">{REQ_BY_ID[c.id].title}</span>
                <span className="flex-1 text-ink">{c.reason}</span>
                <Confidence v={c.confidence} />
              </li>
            ))}
            {cleared.length === 0 && <li className="px-3 py-2 text-[13px] text-ink-subtlest">None</li>}
          </ul>
        )}
      </div>
    </Card>
  );
}

function Confidence({ v }: { v: number }) {
  const pct = Math.round(v * 100);
  return (
    <span className="flex items-center gap-1.5 text-[12px] text-ink-subtle" title="Agent confidence">
      <span className="h-1.5 w-12 overflow-hidden rounded-full bg-line-subtle"><span className="block h-full bg-brand" style={{ width: `${pct}%` }} /></span>
      {pct}%
    </span>
  );
}

function StageEnds({ a }: { a: AnalysisResult }) {
  const m = a.metrics!;
  return (
    <div className="mt-4">
      <SectionLabel>Stage completion dates</SectionLabel>
      {m.stageEnds.every((x) => x.slipDays === 0) && m.maxSlipDays > 0 && (
        <p className="mb-2 text-[12px] text-ink-subtle">Requirement-level slips are absorbed within each stage&apos;s plan: no stage completion date moves.</p>
      )}
      <div className="grid grid-cols-2 gap-2 md:grid-cols-3">
        {m.stageEnds.sort((x, y) => STAGE_BY_ID[x.stage].order - STAGE_BY_ID[y.stage].order).map((s) => (
          <div key={s.stage} className="rounded-[3px] border border-line-subtle p-2.5 text-[12px]">
            <StageTag stage={s.stage} short={false} />
            <div className="mt-1 text-ink-subtle">
              {s.slipDays > 0 ? (
                <><span className="line-through">{fmtDate(s.originalEnd)}</span> → <span className="font-semibold text-bad-ink">{fmtDate(s.newEnd)}</span> <span className="font-semibold text-bad-ink">(+{s.slipDays}d)</span></>
              ) : (
                <>{fmtDate(s.originalEnd)} <span className="text-ok-ink">· unchanged</span></>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function TeamBars({ a }: { a: AnalysisResult }) {
  const teams = a.metrics!.teams;
  const max = Math.max(1, ...teams.map((t) => t.reworkDays));
  return (
    <ul className="space-y-3">
      {teams.map((t) => (
        <li key={t.team}>
          <div className="flex items-center justify-between text-[13px]">
            <span className="font-medium text-ink">{TEAM_BY_ID[t.team].name}</span>
            <span className="text-ink-subtle">{t.reworkDays} d · {t.count} req</span>
          </div>
          <div className="mt-1 h-2.5 overflow-hidden rounded-[2px] bg-line-subtle">
            <div className="h-full rounded-[2px] bg-brand" style={{ width: `${(t.reworkDays / max) * 100}%` }} />
          </div>
          <div className="mt-0.5 text-[11px] text-ink-subtlest">{t.ids.join(", ")}</div>
        </li>
      ))}
    </ul>
  );
}

function Assumptions({ a }: { a: AnalysisResult }) {
  const s = a.settings;
  const [open, setOpen] = useState(false);
  return (
    <Card
      title="How the numbers are calculated"
      actions={<button onClick={() => setOpen((o) => !o)} className="flex items-center gap-1 text-[12px] text-brand hover:underline">{open ? "Hide" : "Show"}{open ? <ChevronDown size={14} /> : <ChevronRight size={14} />}</button>}
    >
      {!open ? (
        <p className="text-[13px] text-ink-subtle">Claude judges which requirements are affected; a fixed formula turns that into days and dates.</p>
      ) : (
        <>
          <p className="text-[13px] text-ink-subtle">
            The agent decides <b className="text-ink">which</b> requirements are affected and <b className="text-ink">how severely</b>. A deterministic model turns that into effort and dates, so no number is generated by the language model.
          </p>
          <div className="mt-3 grid grid-cols-2 gap-3 text-[12px]">
            <div>
              <SectionLabel>Rework share of planned duration</SectionLabel>
              {(["high", "medium", "low"] as Severity[]).map((k) => <div key={k} className="flex justify-between"><span>{SEV_STYLE[k].label}</span><span className="font-mono">{Math.round(s.severityFactor[k] * 100)}%</span></div>)}
            </div>
            <div>
              <SectionLabel>Maturity multiplier</SectionLabel>
              {(["Done", "In Progress", "Not Started"] as const).map((k) => <div key={k} className="flex justify-between"><span>{k}</span><span className="font-mono">×{s.maturityFactor[k]}</span></div>)}
            </div>
          </div>
          <p className="mt-3 text-[12px] text-ink-subtlest">
            Rework = planned duration × severity share × maturity multiplier. Rework follows trace links finish-to-start from {fmtDate(s.asOf)}. Work not yet started slips only if upstream rework ends after its planned start. Edit the factors in Agent settings.
          </p>
        </>
      )}
    </Card>
  );
}

function TraceLog({ steps, live }: { steps: TraceStep[]; live?: boolean }) {
  const icon = (k: TraceStep["kind"]) =>
    ({ info: "•", llm: "✦", traverse: "↳", classify: "◆", compute: "∑", done: "✓", error: "!" })[k];
  const color = (k: TraceStep["kind"]) =>
    ({ info: "#626f86", llm: "#0c66e4", traverse: "#6e5dc6", classify: "#e56910", compute: "#1f845a", done: "#1f845a", error: "#c9372c" })[k];
  return (
    <ol className="space-y-2.5">
      {steps.map((s, k) => (
        <li key={k} className="fade-in flex gap-2.5 text-[13px]">
          <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold text-white" style={{ background: color(s.kind) }}>{icon(s.kind)}</span>
          <span className="flex-1 text-ink">{s.message}</span>
          <span className="shrink-0 font-mono text-[11px] text-ink-subtlest">+{(s.t / 1000).toFixed(1)}s</span>
        </li>
      ))}
      {live && (
        <li className="flex items-center gap-2.5 text-[13px] text-ink-subtle">
          <span className="flex h-5 w-5 items-center justify-center text-brand"><Spinner size={14} /></span>
          <span className="pulse-dot">Working…</span>
        </li>
      )}
    </ol>
  );
}

function downloadReport(a: AnalysisResult) {
  const r = REQ_BY_ID[a.requirementId];
  const m = a.metrics;
  const lines = [
    `# Impact analysis ${a.id}`,
    ``,
    `- Origin: ${r.id} ${r.title}`,
    `- Trigger: ${a.mode === "edit" ? "proposed text change" : "review comment"} by ${a.author}`,
    `- Engine: ${a.engine === "live" ? `live agent (${a.modelName})` : "offline baseline (no AI)"}`,
    `- Created: ${new Date(a.createdAt).toISOString()}`,
    ``,
    `## Verdict: ${a.summary.overall === "none" ? "No impact" : `${a.summary.overall} impact`} (${CATEGORY_LABEL[a.interpretation.category]})`,
    ``,
    `> ${a.mode === "edit" ? a.proposedText : a.comment}`,
    ``,
    `**Change summary.** ${a.interpretation.changeSummary}`,
    ``,
    `**Impact summary.** ${a.summary.impactSummary}`,
    ``,
    ...(m
      ? [
          `## Metrics`,
          `| Stages | Requirements | Teams | Rework (eng-days) | Critical path (days) | Largest slip (days) |`,
          `|---|---|---|---|---|---|`,
          `| ${m.stagesImpacted.length} | ${m.requirementsImpacted} | ${m.teams.length} | ${m.totalReworkDays} | ${m.criticalPathDays} | ${m.maxSlipDays} |`,
          ``,
          `## Proposed impact set`,
          `| Id | Title | Verdict | Severity | Confidence | Reason |`,
          `|---|---|---|---|---|---|`,
          ...a.classifications.map((c) => `| ${c.id} | ${REQ_BY_ID[c.id].title} | ${c.verdict} | ${c.severity} | ${Math.round(c.confidence * 100)}% | ${c.reason.replace(/\|/g, "/")} |`),
          ``,
        ]
      : []),
    `## Recommended actions`,
    ...a.summary.recommendedActions.map((x) => `- ${x}`),
    ``,
    `## Open questions`,
    ...a.summary.openQuestions.map((x) => `- ${x}`),
  ];
  const blob = new Blob([lines.join("\n")], { type: "text/markdown" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${a.id}-${r.id}.md`;
  link.click();
  URL.revokeObjectURL(url);
}
