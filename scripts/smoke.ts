import { SCENARIOS } from "@/data/project";
import { createHeuristicEngine } from "@/lib/agent/heuristic";
import { runAnalysis } from "@/lib/agent/run";
import type { AnalysisResult } from "@/lib/types";

async function main() {
  for (const s of SCENARIOS) {
    let result: AnalysisResult | undefined;
    for await (const ev of runAnalysis({ requirementId: s.requirementId, mode: s.mode, comment: s.comment, proposedText: s.proposedText, author: s.author, engine: "heuristic" }, createHeuristicEngine())) {
      if (ev.type === "result") result = ev.data;
      if (ev.type === "error") console.log("ERROR", ev.message);
    }
    const r = result!;
    console.log(`\n=== ${s.id} (${s.kind}) on ${s.requirementId} -> ${r.interpretation.category}, change=${r.interpretation.impliesChange}, sev=${r.interpretation.severity}`);
    console.log("  summary:", r.interpretation.changeSummary, "| upstream:", r.interpretation.upstreamConflicts.map(u => u.id).join(","));
    for (const c of r.classifications) console.log(`  L${c.depth} ${c.id.padEnd(8)} ${c.verdict.padEnd(13)} ${c.severity.padEnd(6)} ${c.reason}`);
    if (r.metrics) {
      const m = r.metrics;
      console.log(`  stages=${m.stagesImpacted.join(",")} reqs=${m.requirementsImpacted} rework=${m.totalReworkDays}d cp=${m.criticalPathDays}d slip=${m.maxSlipDays}d (${m.maxSlipDriver})`);
      console.log("  teams:", m.teams.map(t => `${t.team}:${t.count}/${t.reworkDays}d`).join(" "));
      for (const it of m.rework) console.log(`   ${it.id.padEnd(8)} ${it.status.padEnd(11)} ${it.severity.padEnd(6)} ${String(it.reworkDays).padStart(3)}d ${it.reworkStart}→${it.reworkEnd} newEnd=${it.newEnd} slip=${it.slipDays}`);
    }
  }
}
main();
