"use client";

import { useMemo, useState } from "react";
import { ChevronDown, ChevronRight, Layers } from "lucide-react";
import { PROJECT, REQUIREMENTS, STAGES } from "@/data/project";
import { REQ_BY_ID, addDays, diffDays, fmtDate, maxDate, statusOf, toDay } from "@/lib/graph";
import { combineAnalyses } from "@/lib/timeline";
import type { StageId } from "@/lib/types";
import { useStore } from "./store";
import { monthTicks } from "./ImpactGantt";
import { Lozenge, SEV_STYLE, STAGE_COLOR, StatusLozenge, cx } from "./ui";

const OVERLAY_COLORS = ["#0c66e4", "#e56910", "#6e5dc6", "#1f845a", "#c9372c", "#2898bd", "#946f00", "#943d73"];

export function TimelineView() {
  const { openReq, settings, analyses, navigate } = useStore();
  const [open, setOpen] = useState<Partial<Record<StageId, boolean>>>({});
  const [selected, setSelected] = useState<string[]>([]);
  const [impactedOnly, setImpactedOnly] = useState(true);

  const candidates = analyses.filter((a) => a.metrics && a.metrics.requirementsImpacted > 0);
  const chosen = candidates.filter((a) => selected.includes(a.id));
  const colorOf = (id: string) => OVERLAY_COLORS[selected.indexOf(id) % OVERLAY_COLORS.length];
  const combined = useMemo(() => (chosen.length ? combineAnalyses(chosen, settings.asOf) : null), [chosen, settings.asOf]);
  const byId = new Map(combined?.items.map((i) => [i.id, i]));
  const overlay = Boolean(combined);

  const start = "2026-01-01";
  const end = addDays(maxDate(...REQUIREMENTS.map((r) => r.end), ...(combined?.items.map((i) => i.newEnd) ?? [])), 10);
  const span = diffDays(end, start) + 10;
  const pct = (iso: string) => `${((toDay(iso) - toDay(start)) / span) * 100}%`;
  const w = (a: string, b: string) => `${(Math.max(1, diffDays(b, a)) / span) * 100}%`;
  const ticks = monthTicks("2025-12-15", end);

  const toggle = (id: string) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  const isOpen = (s: StageId, hits: number) => open[s] ?? (overlay ? hits > 0 : s === "SYS");

  return (
    <div className="h-full overflow-y-auto px-6 py-5">
      <div className="flex items-center gap-1 text-[14px] text-ink-subtle">
        <span>Projects</span><ChevronRight size={14} /><span>{PROJECT.name}</span><ChevronRight size={14} /><span>Timeline</span>
      </div>
      <h1 className="mt-2 text-[24px] font-semibold text-ink">Program timeline</h1>
      <p className="mt-1 text-[14px] text-ink-subtle">Planned development window of every requirement. Overlay one or more impact analyses to see their combined effect on the program.</p>

      {/* Overlay selector */}
      <div className="mt-4 rounded-[3px] border border-line p-3">
        <div className="flex items-center gap-2">
          <Layers size={16} className="text-ink-subtle" />
          <span className="text-[14px] font-semibold text-ink">Impact overlay</span>
          <span className="text-[12px] text-ink-subtle">Select one or several analyses</span>
          {selected.length > 0 && (
            <>
              <label className="ml-auto flex items-center gap-1.5 text-[12px] text-ink-subtle">
                <input type="checkbox" checked={impactedOnly} onChange={(e) => setImpactedOnly(e.target.checked)} /> Impacted requirements only
              </label>
              <button onClick={() => setSelected([])} className="text-[12px] font-medium text-brand hover:underline">Clear</button>
            </>
          )}
        </div>
        {candidates.length === 0 ? (
          <p className="mt-2 text-[13px] text-ink-subtle">
            No analyses with impact yet. Submit a review comment on a requirement, or use{" "}
            <button onClick={() => navigate({ kind: "stage", stage: "SYS" })} className="text-brand hover:underline">Demo scenarios</button>.
          </p>
        ) : (
          <div className="mt-2 flex flex-wrap gap-2">
            {candidates.map((a) => {
              const on = selected.includes(a.id);
              const r = REQ_BY_ID[a.requirementId];
              const m = a.metrics!;
              return (
                <button
                  key={a.id}
                  onClick={() => toggle(a.id)}
                  className={cx(
                    "flex items-center gap-2 rounded-[3px] border px-2.5 py-1.5 text-left text-[12px] transition-colors",
                    on ? "border-transparent bg-white shadow-[0_0_0_2px_var(--c)]" : "border-line hover:bg-sunken",
                  )}
                  style={{ ["--c" as string]: on ? colorOf(a.id) : "transparent" }}
                >
                  <span className="flex h-4 w-4 items-center justify-center rounded-[3px] border" style={{ background: on ? colorOf(a.id) : "#fff", borderColor: on ? colorOf(a.id) : "#8590a2" }}>
                    {on && <svg width="10" height="10" viewBox="0 0 10 10"><path d="M1.5 5.2l2.2 2.2L8.5 2.6" stroke="#fff" strokeWidth="1.8" fill="none" /></svg>}
                  </span>
                  <span>
                    <span className="font-semibold text-ink">{a.id}</span>
                    <span className="ml-1.5 text-ink-subtle">{r.id} {r.title}</span>
                    <span className="ml-2"><Lozenge fg={SEV_STYLE[a.summary.overall].fg} bg={SEV_STYLE[a.summary.overall].bg}>{a.summary.overall}</Lozenge></span>
                    <span className="ml-2 text-ink-subtlest">{m.requirementsImpacted} req · {m.maxSlipDays > 0 ? `+${m.maxSlipDays}d` : "no slip"}</span>
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Combined summary */}
      {combined && (
        <div className="fade-in mt-3 grid grid-cols-2 gap-3 md:grid-cols-5">
          <Stat
            label="Program completion"
            value={combined.program.slipDays > 0 ? `+${combined.program.slipDays} d` : "Unchanged"}
            sub={combined.program.slipDays > 0 ? `${fmtDate(combined.program.originalEnd)} → ${fmtDate(combined.program.newEnd)}` : fmtDate(combined.program.originalEnd)}
            danger={combined.program.slipDays > 0}
          />
          <Stat label="Stages impacted" value={`${combined.metrics.stagesImpacted.length} / 6`} sub={combined.metrics.stagesImpacted.map((x) => STAGES.find((st) => st.id === x)!.short).join(" · ")} />
          <Stat label="Requirements impacted" value={`${combined.metrics.requirementsImpacted}`} sub={`across ${chosen.length} analys${chosen.length > 1 ? "es" : "is"}`} />
          <Stat label="Rework effort" value={`${combined.metrics.totalReworkDays} d`} sub="engineering days, combined" />
          <Stat
            label="Largest requirement slip"
            value={combined.metrics.maxSlipDays > 0 ? `+${combined.metrics.maxSlipDays} d` : "None"}
            sub={combined.metrics.maxSlipDriver ? `${combined.metrics.maxSlipDriver} ${REQ_BY_ID[combined.metrics.maxSlipDriver].title}` : "—"}
            danger={combined.metrics.maxSlipDays > 0}
          />
        </div>
      )}

      {/* Gantt */}
      <div className="mt-4 rounded-[3px] border border-line">
        <div className="flex border-b border-line bg-sunken py-1.5 text-[12px]">
          <div className="w-[320px] shrink-0 pl-3 font-semibold text-ink-subtle">Stage / requirement</div>
          <div className="relative h-5 flex-1">
            {ticks.map((t) => <span key={t.iso} className="absolute -translate-x-1/2 text-ink-subtlest" style={{ left: pct(t.iso) }}>{t.label}</span>)}
          </div>
          <div className="w-16 shrink-0 pr-3 text-right font-semibold text-ink-subtle">{overlay ? "Slip" : ""}</div>
        </div>
        <div className="relative">
          {STAGES.map((s) => {
            const reqs = REQUIREMENTS.filter((r) => r.stage === s.id);
            const hits = reqs.filter((r) => byId.has(r.id)).length;
            const sStart = reqs.reduce((m, r) => (r.start < m ? r.start : m), reqs[0].start);
            const se = combined?.stageEnds.find((x) => x.stage === s.id);
            const sEnd = se?.originalEnd ?? maxDate(...reqs.map((r) => r.end));
            const expanded = isOpen(s.id, hits);
            const rows = impactedOnly && overlay ? reqs.filter((r) => byId.has(r.id)) : reqs;
            return (
              <div key={s.id}>
                <div className="flex cursor-pointer items-center border-b border-line-subtle bg-white hover:bg-sunken" onClick={() => setOpen((o) => ({ ...o, [s.id]: !expanded }))}>
                  <div className="flex w-[320px] shrink-0 items-center gap-2 py-2 pl-3 text-[13px] font-semibold text-ink">
                    {expanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                    <span className="h-2.5 w-2.5 rounded-[2px]" style={{ background: STAGE_COLOR[s.id] }} />
                    <span className="truncate">{s.name}</span>
                    <span className="shrink-0 font-normal text-ink-subtlest">({reqs.length})</span>
                    {overlay && hits > 0 && <span className="shrink-0 whitespace-nowrap rounded-full bg-[#ffeceb] px-1.5 text-[11px] font-semibold text-[#ae2e24]">{hits} impacted</span>}
                  </div>
                  <div className="relative h-8 flex-1">
                    {ticks.map((t) => <span key={t.iso} className="absolute inset-y-0 w-px bg-line-subtle" style={{ left: pct(t.iso) }} />)}
                    <span className="absolute top-2 h-4 rounded-[3px] opacity-80" style={{ left: pct(sStart), width: w(sStart, sEnd), background: STAGE_COLOR[s.id] }} title={`${fmtDate(sStart)} – ${fmtDate(sEnd)}`} />
                    {se && se.slipDays > 0 && (
                      <span className="hatch absolute top-2 h-4 rounded-r-[3px]" style={{ left: pct(se.originalEnd), width: w(se.originalEnd, se.newEnd) }} title={`Stage completion moves to ${fmtDate(se.newEnd)}`} />
                    )}
                  </div>
                  <div className={cx("w-16 shrink-0 pr-3 text-right text-[12px] font-semibold", se && se.slipDays > 0 ? "text-bad-ink" : "text-ink-subtlest")}>
                    {overlay ? (se && se.slipDays > 0 ? `+${se.slipDays}d` : "—") : ""}
                  </div>
                </div>
                {expanded && rows.map((r) => {
                  const it = byId.get(r.id);
                  const src = combined?.sources[r.id] ?? [];
                  return (
                    <div key={r.id} className={cx("flex cursor-pointer items-center border-b border-line-subtle text-[12px] hover:bg-sunken", it && "bg-[#fffaf5]")} onClick={() => openReq(r.id)}>
                      <div className="flex w-[320px] shrink-0 items-center gap-2 py-1 pl-9 pr-2">
                        <span className="w-14 font-medium text-brand">{r.id}</span>
                        <span className="min-w-0 flex-1 truncate text-ink-subtle">{r.title}</span>
                        {src.map((a) => <span key={a} className="h-2 w-2 shrink-0 rounded-full" style={{ background: colorOf(a) }} title={a} />)}
                        <StatusLozenge status={statusOf(r, settings.asOf)} />
                      </div>
                      <div className="relative h-7 flex-1">
                        {ticks.map((t) => <span key={t.iso} className="absolute inset-y-0 w-px bg-line-subtle" style={{ left: pct(t.iso) }} />)}
                        <span
                          className="absolute top-2 h-3 rounded-[2px]"
                          style={{ left: pct(r.start), width: w(r.start, r.end), background: STAGE_COLOR[s.id], opacity: it ? 0.25 : overlay ? 0.15 : 0.45 }}
                          title={`Planned ${fmtDate(r.start)} – ${fmtDate(r.end)}`}
                        />
                        {it && it.slipDays > 0 && (
                          <span className="hatch absolute top-2 h-3 rounded-r-[2px]" style={{ left: pct(it.originalEnd), width: w(it.originalEnd, it.newEnd) }} title={`Slip +${it.slipDays} days → ${fmtDate(it.newEnd)}`} />
                        )}
                        {it && (
                          <span
                            className="absolute top-1 h-5 rounded-[3px] border"
                            style={{
                              left: pct(it.reworkStart), width: w(it.reworkStart, it.reworkEnd), minWidth: 3,
                              background: src.length > 1 ? `repeating-linear-gradient(90deg, ${src.map((a, k) => `${colorOf(a)} ${k * 6}px ${(k + 1) * 6}px`).join(", ")})` : colorOf(src[0]),
                              borderColor: "rgba(9,30,66,.35)",
                            }}
                            title={`Rework ${fmtDate(it.reworkStart)} – ${fmtDate(it.reworkEnd)} (${it.reworkDays} days) · from ${src.join(", ")}`}
                          />
                        )}
                      </div>
                      <div className={cx("w-16 shrink-0 pr-3 text-right font-semibold", it && it.slipDays > 0 ? "text-bad-ink" : "text-ink-subtlest")}>
                        {it ? (it.slipDays > 0 ? `+${it.slipDays}d` : `${it.reworkDays}d rw`) : ""}
                      </div>
                    </div>
                  );
                })}
              </div>
            );
          })}
          <div className="pointer-events-none absolute inset-y-0 left-[320px] right-16">
            <span className="absolute inset-y-0 w-0.5 bg-brand" style={{ left: pct(settings.asOf) }} />
          </div>
        </div>
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-4 text-[12px] text-ink-subtle">
        <span className="flex items-center gap-1.5"><span className="h-3 w-0.5 bg-brand" />Data as-of date ({fmtDate(settings.asOf)})</span>
        {overlay && (
          <>
            <span className="flex items-center gap-1.5"><span className="h-3 w-6 rounded-[2px] bg-[#0c66e4] opacity-25" />Planned window</span>
            <span className="flex items-center gap-1.5"><span className="h-3 w-6 rounded-[2px] border border-[#091e4259]" style={{ background: colorOf(selected[0]) }} />Rework (colour = analysis)</span>
            <span className="flex items-center gap-1.5"><span className="hatch h-3 w-6 rounded-[2px]" />Schedule slip</span>
          </>
        )}
      </div>
      {overlay && (
        <p className="mt-2 text-[12px] text-ink-subtlest">
          Combined view: when several changes hit the same requirement, their rework is added and the whole set is scheduled once along the trace links, so knock-on delays compound.
        </p>
      )}
    </div>
  );
}

function Stat({ label, value, sub, danger }: { label: string; value: string; sub: string; danger?: boolean }) {
  return (
    <div className="rounded-[3px] border border-line bg-white p-3">
      <div className="text-[12px] font-semibold text-ink-subtle">{label}</div>
      <div className={cx("mt-1 text-[22px] font-semibold leading-7", danger ? "text-bad-ink" : "text-ink")}>{value}</div>
      <div className="truncate text-[12px] text-ink-subtle" title={sub}>{sub}</div>
    </div>
  );
}
