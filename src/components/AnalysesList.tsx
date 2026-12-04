"use client";

import { Bot, ChevronRight, Sparkles } from "lucide-react";
import { PROJECT } from "@/data/project";
import { REQ_BY_ID } from "@/lib/graph";
import { useStore } from "./store";
import { Button, CATEGORY_LABEL, Lozenge, SEV_STYLE, StageTag, cx } from "./ui";

export function AnalysesList() {
  const { analyses, navigate, loadScenario } = useStore();
  return (
    <div className="h-full overflow-y-auto px-6 py-5">
      <div className="flex items-center gap-1 text-[14px] text-ink-subtle">
        <span>Projects</span><ChevronRight size={14} /><span>{PROJECT.name}</span><ChevronRight size={14} /><span>Impact analyses</span>
      </div>
      <h1 className="mt-2 text-[24px] font-semibold text-ink">Impact analyses</h1>
      <p className="mt-1 text-[14px] text-ink-subtle">Every review comment or proposed text change runs the change impact agent. Results stay here for expert disposition and the change board.</p>

      {analyses.length === 0 ? (
        <div className="mt-10 flex flex-col items-center rounded-[3px] border border-dashed border-line py-14 text-center">
          <Bot size={36} className="text-ink-subtlest" />
          <div className="mt-3 text-[16px] font-semibold text-ink">No analyses yet</div>
          <p className="mt-1 max-w-md text-[14px] text-ink-subtle">Open a requirement and add a review comment, or start from a prepared demo scenario.</p>
          <Button appearance="primary" className="mt-4" onClick={() => loadScenarioFirst()}><Sparkles size={14} /> Load the cascading demo</Button>
        </div>
      ) : (
        <table className="mt-5 w-full border-separate border-spacing-0 text-[14px]">
          <thead>
            <tr className="text-left text-[12px] font-semibold text-ink-subtle">
              {["Analysis", "Origin", "Trigger", "Category", "Impact", "Stages", "Reqs", "Teams", "Rework", "Slip", "Engine", "Created"].map((h) => (
                <th key={h} className="whitespace-nowrap border-b-2 border-line px-2 py-2 first:pl-3">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {analyses.map((a) => {
              const r = REQ_BY_ID[a.requirementId];
              const m = a.metrics;
              return (
                <tr key={a.id} onClick={() => navigate({ kind: "analysis", id: a.id })} className="cursor-pointer hover:bg-sunken">
                  <td className="whitespace-nowrap border-b border-line-subtle px-2 py-2 pl-3 font-medium text-brand">{a.id}</td>
                  <td className="whitespace-nowrap border-b border-line-subtle px-2 py-2"><span className="font-medium">{r.id}</span> <StageTag stage={r.stage} /></td>
                  <td className="max-w-[320px] truncate border-b border-line-subtle px-2 py-2 text-ink-subtle">{a.mode === "edit" ? `Text change: ${a.proposedText}` : a.comment}</td>
                  <td className="whitespace-nowrap border-b border-line-subtle px-2 py-2 text-[13px]">{CATEGORY_LABEL[a.interpretation.category]}</td>
                  <td className="border-b border-line-subtle px-2 py-2">
                    <Lozenge fg={SEV_STYLE[a.summary.overall].fg} bg={SEV_STYLE[a.summary.overall].bg}>{a.summary.overall === "none" ? "None" : a.summary.overall}</Lozenge>
                  </td>
                  <td className="border-b border-line-subtle px-2 py-2 text-center">{m?.stagesImpacted.length ?? 0}</td>
                  <td className="border-b border-line-subtle px-2 py-2 text-center">{m?.requirementsImpacted ?? 0}</td>
                  <td className="border-b border-line-subtle px-2 py-2 text-center">{m?.teams.length ?? 0}</td>
                  <td className="whitespace-nowrap border-b border-line-subtle px-2 py-2 text-right">{m?.totalReworkDays ?? 0} d</td>
                  <td className={cx("whitespace-nowrap border-b border-line-subtle px-2 py-2 text-right", m && m.maxSlipDays > 0 && "font-semibold text-bad-ink")}>{m && m.maxSlipDays > 0 ? `+${m.maxSlipDays} d` : "—"}</td>
                  <td className="whitespace-nowrap border-b border-line-subtle px-2 py-2 text-[12px] text-ink-subtle">{a.engine === "live" ? "Live agent" : "Baseline"}</td>
                  <td className="whitespace-nowrap border-b border-line-subtle px-2 py-2 text-[12px] text-ink-subtle">{new Date(a.createdAt).toLocaleString()}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </div>
  );

  function loadScenarioFirst() {
    import("@/data/project").then(({ SCENARIOS }) => loadScenario(SCENARIOS[0]));
  }
}
