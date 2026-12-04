/**
 * Deterministic rework and schedule model.
 * The agent decides WHICH requirements are affected and HOW SEVERELY.
 * This code decides WHAT THAT COSTS. No model-generated numbers enter the schedule.
 */
import { PROJECT, REQUIREMENTS } from "@/data/project";
import {
  REQ_BY_ID, addDays, byStageThenId, diffDays, durationDays, maxDate, parentLinks, statusOf,
} from "@/lib/graph";
import type {
  AnalysisResult, Classification, ImpactMetrics, Interpretation, ModelSettings, ReworkItem, Severity, StageId, TeamId,
} from "@/lib/types";

export const DEFAULT_SETTINGS: ModelSettings = {
  // Share of the requirement's original planned duration needed to rework it.
  severityFactor: { high: 0.35, medium: 0.2, low: 0.08 },
  // Changing finished work costs more than changing work not yet started.
  maturityFactor: { Done: 1.0, "In Progress": 0.6, "Not Started": 0.2 },
  maxDepth: 6,
  asOf: PROJECT.asOf,
};

export function computeMetrics(
  originId: string,
  interpretation: Interpretation,
  classifications: Classification[],
  settings: ModelSettings,
): ImpactMetrics {
  const originSeverity: Severity = interpretation.severity === "none" ? "low" : interpretation.severity;

  const impacted = new Map<string, Severity>([[originId, originSeverity]]);
  for (const c of classifications) {
    if (c.verdict === "affected") impacted.set(c.id, c.severity === "none" ? "low" : c.severity);
  }

  const days = new Map<string, { days: number; severity: Severity }>();
  for (const [id, severity] of impacted) {
    const r = REQ_BY_ID[id];
    const status = statusOf(r, settings.asOf);
    const d = Math.max(1, Math.round(durationDays(r) * settings.severityFactor[severity] * settings.maturityFactor[status]));
    days.set(id, { days: d, severity });
  }
  const items = schedule(days, settings.asOf).map((it) => ({ ...it, isOrigin: it.id === originId }));
  return summarise(items, classifications.length, settings.asOf);
}

/**
 * Finish-to-start rework schedule for a set of requirements with known rework days.
 * Stage order is a valid topological order for this link graph (links only flow to later stages).
 */
export function schedule(days: Map<string, { days: number; severity: Severity }>, asOf: string): ReworkItem[] {
  const ordered = [...days.keys()].sort(byStageThenId);
  const reworkEnd = new Map<string, string>();
  const items: ReworkItem[] = [];
  for (const id of ordered) {
    const r = REQ_BY_ID[id];
    const { days: d, severity } = days.get(id)!;
    const status = statusOf(r, asOf);
    const dur = durationDays(r);
    const upstreamEnds = parentLinks(id).map((l) => reworkEnd.get(l.from)).filter(Boolean) as string[];
    const rStart = maxDate(asOf, ...upstreamEnds);
    const rEnd = addDays(rStart, d);
    reworkEnd.set(id, rEnd);

    let newEnd = r.end;
    let slip = 0;
    if (status === "In Progress") {
      newEnd = addDays(maxDate(r.end, rStart), d);
      slip = diffDays(newEnd, r.end);
    } else if (status === "Not Started") {
      const newStart = maxDate(r.start, rEnd);
      newEnd = addDays(newStart, dur);
      slip = Math.max(0, diffDays(newEnd, r.end));
    } else {
      newEnd = rEnd; // completed work is reopened and closes again at rework end
    }
    items.push({
      id, stage: r.stage, team: r.team, severity, status,
      reworkDays: d, reworkStart: rStart, reworkEnd: rEnd,
      originalStart: r.start, originalEnd: r.end, newEnd, slipDays: slip, isOrigin: false,
    });
  }
  return items;
}

function stageEndsFor(stages: StageId[], items: ReworkItem[]) {
  return stages.map((stage) => {
    const reqs = REQUIREMENTS.filter((r) => r.stage === stage);
    const originalEnd = maxDate(...reqs.map((r) => r.end));
    const newEnd = maxDate(
      ...reqs.map((r) => {
        const it = items.find((i) => i.id === r.id);
        return it && it.status !== "Done" ? it.newEnd : r.end;
      }),
    );
    return { stage, originalEnd, newEnd, slipDays: Math.max(0, diffDays(newEnd, originalEnd)) };
  });
}

function summarise(items: ReworkItem[], traversed: number, asOf: string): ImpactMetrics {
  const teamAgg = new Map<TeamId, { count: number; reworkDays: number; ids: string[] }>();
  for (const it of items) {
    const t = teamAgg.get(it.team) ?? { count: 0, reworkDays: 0, ids: [] };
    t.count += 1;
    t.reworkDays += it.reworkDays;
    t.ids.push(it.id);
    teamAgg.set(it.team, t);
  }
  const stagesImpacted = [...new Set(items.map((i) => i.stage))] as StageId[];
  const maxSlip = items.reduce((m, i) => (i.slipDays > m.slipDays ? i : m), { slipDays: 0, id: null as string | null });
  const lastEnd = items.length ? maxDate(...items.map((i) => i.reworkEnd)) : asOf;
  return {
    stagesImpacted,
    requirementsImpacted: items.length,
    requirementsTraversed: traversed,
    teams: [...teamAgg.entries()].map(([team, v]) => ({ team, ...v })).sort((a, b) => b.reworkDays - a.reworkDays),
    totalReworkDays: items.reduce((s, i) => s + i.reworkDays, 0),
    criticalPathDays: diffDays(lastEnd, asOf),
    maxSlipDays: maxSlip.slipDays,
    maxSlipDriver: maxSlip.slipDays > 0 ? maxSlip.id : null,
    stageEnds: stageEndsFor(stagesImpacted, items),
    rework: items,
  };
}

const SEV_RANK: Record<Severity, number> = { low: 1, medium: 2, high: 3 };

export interface CombinedSchedule {
  items: ReworkItem[];
  sources: Record<string, string[]>; // requirement id -> analysis ids that hit it
  metrics: ImpactMetrics;
  stageEnds: { stage: StageId; originalEnd: string; newEnd: string; slipDays: number }[];
  program: { originalEnd: string; newEnd: string; slipDays: number };
}

/**
 * Combined effect of several analyses on one program schedule.
 * A requirement hit by more than one change gets the rework of each change added together,
 * and the whole set is scheduled once, so knock-on delays compound the way they would in practice.
 */
export function combineAnalyses(analyses: AnalysisResult[], asOf: string): CombinedSchedule {
  const days = new Map<string, { days: number; severity: Severity }>();
  const sources: Record<string, string[]> = {};
  for (const a of analyses) {
    for (const it of a.metrics?.rework ?? []) {
      const cur = days.get(it.id);
      days.set(it.id, {
        days: (cur?.days ?? 0) + it.reworkDays,
        severity: cur && SEV_RANK[cur.severity] > SEV_RANK[it.severity] ? cur.severity : it.severity,
      });
      (sources[it.id] ??= []).push(a.id);
    }
  }
  const items = schedule(days, asOf);
  const metrics = summarise(items, 0, asOf);
  const stageEnds = stageEndsFor(["CUS", "SYS", "SAF", "HW", "SW", "TST"], items);
  const originalEnd = maxDate(...stageEnds.map((s) => s.originalEnd));
  const newEnd = maxDate(...stageEnds.map((s) => s.newEnd));
  return { items, sources, metrics, stageEnds, program: { originalEnd, newEnd, slipDays: Math.max(0, diffDays(newEnd, originalEnd)) } };
}
