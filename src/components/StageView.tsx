"use client";

import { useMemo, useState } from "react";
import { ArrowDownRight, ArrowUpLeft, ChevronRight, Filter, MessageSquare, Search } from "lucide-react";
import { PROJECT, REQUIREMENTS, TEAMS } from "@/data/project";
import { STAGE_BY_ID, childLinks, coverage, fmtDate, parentLinks, statusOf } from "@/lib/graph";
import type { StageId, Status, TeamId } from "@/lib/types";
import { useStore } from "./store";
import { AsilBadge, Avatar, StatusLozenge, cx, teamName, STAGE_COLOR, SEV_STYLE } from "./ui";
import { RequirementPanel } from "./RequirementPanel";

export function StageView({ stage }: { stage: StageId }) {
  const { selectedReq, selectReq, comments, analyses, settings } = useStore();
  const [q, setQ] = useState("");
  const [team, setTeam] = useState<TeamId | "">("");
  const [status, setStatus] = useState<Status | "">("");
  const s = STAGE_BY_ID[stage];

  const reqs = useMemo(
    () =>
      REQUIREMENTS.filter((r) => r.stage === stage)
        .filter((r) => !team || r.team === team)
        .filter((r) => !status || statusOf(r, settings.asOf) === status)
        .filter((r) => !q || `${r.id} ${r.title} ${r.text}`.toLowerCase().includes(q.toLowerCase())),
    [stage, q, team, status, settings.asOf],
  );
  const all = REQUIREMENTS.filter((r) => r.stage === stage);
  const counts = {
    Done: all.filter((r) => statusOf(r, settings.asOf) === "Done").length,
    "In Progress": all.filter((r) => statusOf(r, settings.asOf) === "In Progress").length,
    "Not Started": all.filter((r) => statusOf(r, settings.asOf) === "Not Started").length,
  };
  const cov = coverage(stage);
  const stageTeams = [...new Set(all.map((r) => r.team))];
  const lastImpact = (id: string) => analyses.find((a) => a.requirementId === id);

  return (
    <div className="flex h-full">
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <div className="shrink-0 px-6 pt-5">
          <div className="flex items-center gap-1 text-[14px] text-ink-subtle">
            <span>Projects</span><ChevronRight size={14} /><span>{PROJECT.name}</span><ChevronRight size={14} /><span>{s.name}</span>
          </div>
          <div className="mt-2 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h1 className="flex items-center gap-2 text-[24px] font-semibold leading-7 text-ink">
                <span className="h-3 w-3 rounded-[3px]" style={{ background: STAGE_COLOR[stage] }} />
                {s.name}
              </h1>
              <p className="mt-1 text-[14px] text-ink-subtle">{s.description}</p>
            </div>
            <div className="flex items-center gap-4 text-[12px] text-ink-subtle">
              <Stat label="Done" value={counts.Done} color="#22a06b" />
              <Stat label="In progress" value={counts["In Progress"]} color="#0c66e4" />
              <Stat label="Not started" value={counts["Not Started"]} color="#8590a2" />
              <span className="h-6 w-px bg-line" />
              <Stat label="Traced down" value={`${cov.withDown}/${cov.total}`} />
              {stage !== "TST" && <Stat label="Verified" value={`${cov.verified}/${cov.total}`} />}
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2 pb-3">
            <div className="relative">
              <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-ink-subtlest" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder={`Search ${s.short.toLowerCase()} requirements`}
                className="h-8 w-64 rounded-[3px] border border-line pl-8 pr-2 text-[14px] outline-none focus:border-brand"
              />
            </div>
            <Select value={team} onChange={(v) => setTeam(v as TeamId | "")} options={[["", "Team: all"], ...stageTeams.map((t) => [t, teamName(t)] as [string, string])]} />
            <Select value={status} onChange={(v) => setStatus(v as Status | "")} options={[["", "Status: all"], ["Done", "Done"], ["In Progress", "In progress"], ["Not Started", "Not started"]]} />
            <span className="ml-1 flex items-center gap-1 text-[12px] text-ink-subtlest"><Filter size={12} /> {reqs.length} of {all.length}</span>
            <span className="ml-auto text-[12px] text-ink-subtlest">Data as of {fmtDate(settings.asOf)}</span>
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-auto px-6 pb-6">
          <table className="w-full border-separate border-spacing-0 text-[14px]">
            <thead className="sticky top-0 z-10 bg-white">
              <tr className="text-left text-[12px] font-semibold text-ink-subtle">
                {["Key", "Summary", "Status", "Safety", "Team", "Owner", ...(selectedReq ? [] : ["Planned", "Trace"]), ""].map((h) => (
                  <th key={h} className="whitespace-nowrap border-b-2 border-line px-2 py-2 first:pl-3">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {reqs.map((r) => {
                const sel = selectedReq === r.id;
                const nC = comments[r.id]?.length ?? 0;
                const imp = lastImpact(r.id);
                return (
                  <tr
                    key={r.id}
                    onClick={() => selectReq(r.id)}
                    className={cx("cursor-pointer", sel ? "bg-brand-soft" : "hover:bg-sunken")}
                  >
                    <td className="whitespace-nowrap border-b border-line-subtle px-2 py-2 pl-3 font-medium text-brand">{r.id}</td>
                    <td className="max-w-[340px] border-b border-line-subtle px-2 py-2.5">
                      <div className="truncate font-medium text-ink">{r.title}</div>
                    </td>
                    <td className="border-b border-line-subtle px-2 py-2"><StatusLozenge status={statusOf(r, settings.asOf)} /></td>
                    <td className="border-b border-line-subtle px-2 py-2"><AsilBadge asil={r.asil} /></td>
                    <td className="whitespace-nowrap border-b border-line-subtle px-2 py-2 text-[13px] text-ink-subtle">{teamName(r.team)}</td>
                    <td className="whitespace-nowrap border-b border-line-subtle px-2 py-2">
                      <span className="flex items-center gap-1.5 text-[13px] text-ink-subtle"><Avatar name={r.owner} size={20} />{!selectedReq && r.owner}</span>
                    </td>
                    {!selectedReq && (
                      <>
                        <td className="whitespace-nowrap border-b border-line-subtle px-2 py-2 text-[12px] text-ink-subtle">{fmtDate(r.start, false)} – {fmtDate(r.end)}</td>
                        <td className="whitespace-nowrap border-b border-line-subtle px-2 py-2 text-[12px] text-ink-subtle">
                          <span className="mr-2 inline-flex items-center gap-0.5" title="Upstream links"><ArrowUpLeft size={12} />{parentLinks(r.id).length}</span>
                          <span className="inline-flex items-center gap-0.5" title="Downstream links"><ArrowDownRight size={12} />{childLinks(r.id).length}</span>
                        </td>
                      </>
                    )}
                    <td className="whitespace-nowrap border-b border-line-subtle px-2 py-2 text-[12px]">
                      <span className="flex items-center gap-2">
                        {nC > 0 && <span className="inline-flex items-center gap-0.5 text-ink-subtle"><MessageSquare size={12} />{nC}</span>}
                        {imp && (
                          <span
                            className="rounded-[3px] px-1 text-[11px] font-bold uppercase"
                            style={{ color: SEV_STYLE[imp.summary.overall].fg, background: SEV_STYLE[imp.summary.overall].bg }}
                            title="Latest impact analysis"
                          >
                            {imp.summary.overall === "none" ? "No impact" : `${imp.summary.overall} impact`}
                          </span>
                        )}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {reqs.length === 0 && <div className="py-10 text-center text-ink-subtle">No requirements match the filters.</div>}
        </div>
      </div>
      {selectedReq && <RequirementPanel id={selectedReq} />}
    </div>
  );
}

function Stat({ label, value, color }: { label: string; value: number | string; color?: string }) {
  return (
    <span className="flex flex-col items-start">
      <span className="flex items-center gap-1 text-[16px] font-semibold text-ink">
        {color && <span className="h-2 w-2 rounded-full" style={{ background: color }} />}
        {value}
      </span>
      <span>{label}</span>
    </span>
  );
}

function Select({ value, onChange, options }: { value: string; onChange: (v: string) => void; options: [string, string][] }) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="h-8 rounded-[3px] border border-line bg-white px-2 text-[14px] text-ink outline-none hover:bg-sunken focus:border-brand"
    >
      {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
    </select>
  );
}

export { TEAMS };
