"use client";

import { useState } from "react";
import { ArrowRight, ChevronRight } from "lucide-react";
import { LINKS, PROJECT, REQUIREMENTS, STAGES } from "@/data/project";
import { STAGE_BY_ID, coverage } from "@/lib/graph";
import type { StageId } from "@/lib/types";
import { useStore } from "./store";
import { STAGE_COLOR, cx } from "./ui";

export function TraceabilityView() {
  const { openReq } = useStore();
  const [src, setSrc] = useState<StageId>("SYS");
  const [dst, setDst] = useState<StageId>("SW");
  const rows = REQUIREMENTS.filter((r) => r.stage === src);
  const cols = REQUIREMENTS.filter((r) => r.stage === dst);
  const has = (a: string, b: string) => LINKS.some((l) => l.from === a && l.to === b);
  const rowHas = (a: string) => cols.some((c) => has(a, c.id));
  const colHas = (b: string) => rows.some((r) => has(r.id, b));

  return (
    <div className="h-full overflow-y-auto px-6 py-5">
      <div className="flex items-center gap-1 text-[14px] text-ink-subtle">
        <span>Projects</span><ChevronRight size={14} /><span>{PROJECT.name}</span><ChevronRight size={14} /><span>Traceability</span>
      </div>
      <h1 className="mt-2 text-[24px] font-semibold text-ink">Traceability matrix</h1>
      <p className="mt-1 text-[14px] text-ink-subtle">The link graph the agent walks. Links show what is connected; the agent decides what is affected.</p>

      <div className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        {STAGES.map((s) => {
          const c = coverage(s.id);
          const down = Math.round((c.withDown / c.total) * 100);
          const ver = Math.round((c.verified / c.total) * 100);
          return (
            <div key={s.id} className="rounded-[3px] border border-line p-3">
              <div className="flex items-center gap-1.5 text-[13px] font-semibold text-ink">
                <span className="h-2.5 w-2.5 rounded-[2px]" style={{ background: STAGE_COLOR[s.id] }} />{s.short}
                <span className="ml-auto text-[12px] font-normal text-ink-subtlest">{c.total} req</span>
              </div>
              <Bar label="Traced downstream" pct={s.id === "TST" ? null : down} />
              <Bar label="Verified by a test" pct={s.id === "TST" ? null : ver} />
              <Bar label="Traced upstream" pct={s.id === "CUS" ? null : Math.round((c.withUp / c.total) * 100)} />
            </div>
          );
        })}
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-2">
        <StageSelect value={src} onChange={setSrc} />
        <ArrowRight size={16} className="text-ink-subtle" />
        <StageSelect value={dst} onChange={setDst} />
        <span className="ml-2 text-[12px] text-ink-subtle">
          {LINKS.filter((l) => rows.some((r) => r.id === l.from) && cols.some((c) => c.id === l.to)).length} links ·
          rows without a link are highlighted
        </span>
      </div>

      <div className="mt-3 overflow-auto rounded-[3px] border border-line">
        <table className="border-separate border-spacing-0 text-[12px]">
          <thead>
            <tr>
              <th className="sticky left-0 top-0 z-20 min-w-[230px] border-b border-r border-line bg-sunken px-2 py-2 text-left font-semibold text-ink-subtle">
                {STAGE_BY_ID[src].short} ↓ / {STAGE_BY_ID[dst].short} →
              </th>
              {cols.map((c) => (
                <th key={c.id} className={cx("sticky top-0 z-10 h-24 w-8 border-b border-line bg-sunken align-bottom", !colHas(c.id) && "bg-[#fff7d6]")}>
                  <button onClick={() => openReq(c.id)} className="mx-auto block pb-2 font-medium text-brand hover:underline [writing-mode:vertical-rl] rotate-180">{c.id}</button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className={cx(!rowHas(r.id) && "bg-[#fffbeb]")}>
                <td className="sticky left-0 z-10 border-b border-r border-line-subtle bg-white px-2 py-1.5">
                  <button onClick={() => openReq(r.id)} className="font-medium text-brand hover:underline">{r.id}</button>
                  <span className="ml-2 text-ink-subtle">{r.title}</span>
                </td>
                {cols.map((c) => (
                  <td key={c.id} className="border-b border-l border-line-subtle text-center">
                    {has(r.id, c.id) && <span className="inline-block h-3 w-3 rounded-full" style={{ background: STAGE_COLOR[dst] }} title={`${r.id} → ${c.id}`} />}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function Bar({ label, pct }: { label: string; pct: number | null }) {
  return (
    <div className="mt-2">
      <div className="flex justify-between text-[11px] text-ink-subtle"><span>{label}</span><span>{pct === null ? "n/a" : `${pct}%`}</span></div>
      <div className="mt-0.5 h-1.5 overflow-hidden rounded-full bg-line-subtle">
        {pct !== null && <div className="h-full rounded-full" style={{ width: `${pct}%`, background: pct >= 90 ? "#22a06b" : pct >= 60 ? "#e2b203" : "#e2483d" }} />}
      </div>
    </div>
  );
}

function StageSelect({ value, onChange }: { value: StageId; onChange: (s: StageId) => void }) {
  return (
    <select value={value} onChange={(e) => onChange(e.target.value as StageId)} className="h-8 rounded-[3px] border border-line bg-white px-2 text-[14px] outline-none focus:border-brand">
      {STAGES.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
    </select>
  );
}
