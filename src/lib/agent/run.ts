import { REQ_BY_ID, STAGE_BY_ID, byStageThenId, childLinks, parentLinks } from "@/lib/graph";
import { DEFAULT_SETTINGS, computeMetrics } from "@/lib/timeline";
import type {
  AnalysisResult, AnalyzeRequest, Classification, ImpactSummary, StreamEvent, TraceStep,
} from "@/lib/types";
import type { AgentContext, AgentEngine, Candidate } from "./context";

const CATEGORY_LABEL: Record<string, string> = {
  substantive_change: "substantive change",
  clarification: "clarification",
  editorial: "editorial",
  generic: "generic comment",
  question: "question",
};

export async function* runAnalysis(input: AnalyzeRequest, engine: AgentEngine): AsyncGenerator<StreamEvent> {
  const t0 = Date.now();
  const trace: TraceStep[] = [];
  const step = (kind: TraceStep["kind"], message: string): StreamEvent => {
    const s = { t: Date.now() - t0, kind, message };
    trace.push(s);
    return { type: "trace", step: s };
  };

  const origin = REQ_BY_ID[input.requirementId];
  if (!origin) {
    yield { type: "error", message: `Unknown requirement ${input.requirementId}` };
    return;
  }
  const settings = { ...DEFAULT_SETTINGS, ...(input.model ?? {}) };
  const ctx: AgentContext = { input, origin, settings };

  yield step("info", `Triggered by ${input.mode === "edit" ? "proposed text change" : "review comment"} from ${input.author} on ${origin.id}.`);
  yield step(
    "info",
    `Loaded ${origin.id} with ${parentLinks(origin.id).length} upstream and ${childLinks(origin.id).length} downstream trace links.`,
  );

  // 1. Interpret
  yield step("llm", "Interpreting the reviewer input and checking upstream consistency…");
  const interpretation = await engine.interpret(ctx);
  ctx.interpretation = interpretation;
  yield { type: "interpretation", data: interpretation };
  yield step(
    "info",
    `Classified as ${CATEGORY_LABEL[interpretation.category]}${interpretation.impliesChange ? ` (severity: ${interpretation.severity})` : ""}.`,
  );
  if (interpretation.upstreamConflicts.length) {
    yield step("info", `Upstream conflict flagged on ${interpretation.upstreamConflicts.map((u) => u.id).join(", ")}.`);
  }

  const classifications: Classification[] = [];
  let summary: ImpactSummary;
  let metrics = null;

  if (!interpretation.impliesChange) {
    yield step("done", "No technical change implied. Traversal skipped; no impact.");
    summary = {
      overall: "none",
      impactSummary:
        interpretation.category === "editorial"
          ? `The input on ${origin.id} is editorial. It does not alter any value, condition or obligation, so no linked requirement needs to change and no rework is expected.`
          : `The input on ${origin.id} does not request a technical change. No linked requirement is affected and no rework is expected.`,
      recommendedActions:
        interpretation.category === "editorial"
          ? [`Apply the editorial correction to ${origin.id} without a change request.`, "Close the review comment."]
          : ["Close or answer the review comment; no change request is needed."],
      openQuestions: [],
    };
  } else {
    // 2. Traverse level by level; only affected or uncertain nodes propagate further.
    const visited = new Set<string>([origin.id]);
    const propagating = new Map<string, Classification | null>([[origin.id, null]]);
    let frontier = [...new Set(childLinks(origin.id).map((l) => l.to))];
    let level = 1;

    while (frontier.length && level <= settings.maxDepth) {
      const ids = frontier.filter((id) => !visited.has(id)).sort(byStageThenId);
      ids.forEach((id) => visited.add(id));
      if (!ids.length) break;

      const candidates: Candidate[] = ids.map((id) => ({
        req: REQ_BY_ID[id],
        depth: level,
        via: parentLinks(id)
          .filter((l) => propagating.has(l.from))
          .map((l) => {
            const c = propagating.get(l.from);
            return {
              id: l.from,
              linkType: l.type,
              isOrigin: l.from === origin.id,
              severity: c?.severity ?? interpretation.severity,
              reason: c?.reason ?? interpretation.changeSummary,
            };
          }),
      }));

      const stages = [...new Set(candidates.map((c) => STAGE_BY_ID[c.req.stage].short))].join(", ");
      yield step("traverse", `Level ${level}: assessing ${ids.length} linked requirement${ids.length > 1 ? "s" : ""} (${stages}).`);

      const results = await engine.classify(ctx, candidates, level);
      const byId = new Map(results.map((r) => [r.id, r]));
      const levelOut: Classification[] = candidates.map((c) => {
        const r = byId.get(c.req.id) ?? {
          id: c.req.id, verdict: "uncertain" as const, severity: "low" as const, confidence: 0,
          reason: "No assessment returned; flagged for expert review.", evidence: "",
        };
        return { ...r, via: c.via.map((v) => v.id), depth: level };
      });
      classifications.push(...levelOut);
      yield { type: "classifications", data: [...classifications] };

      const a = levelOut.filter((c) => c.verdict === "affected").length;
      const u = levelOut.filter((c) => c.verdict === "uncertain").length;
      yield step("classify", `Level ${level}: ${a} affected, ${u} uncertain, ${levelOut.length - a - u} cleared.`);

      levelOut.filter((c) => c.verdict !== "not_affected").forEach((c) => propagating.set(c.id, c));
      frontier = levelOut
        .filter((c) => c.verdict !== "not_affected")
        .flatMap((c) => childLinks(c.id).map((l) => l.to))
        .filter((id) => !visited.has(id));
      level += 1;
    }
    yield step("traverse", frontier.length ? `Stopped at maximum depth ${settings.maxDepth}.` : "Propagation boundary reached: no further affected links.");

    // 3. Compute (deterministic)
    yield step("compute", "Computing rework effort, team load and schedule impact (deterministic model)…");
    metrics = computeMetrics(origin.id, interpretation, classifications, settings);
    yield step(
      "compute",
      `${metrics.requirementsImpacted} requirements in ${metrics.stagesImpacted.length} stages; ${metrics.totalReworkDays} rework days; largest slip ${metrics.maxSlipDays} days.`,
    );

    // 4. Summarize
    yield step("llm", "Writing the impact assessment for the change board…");
    summary = await engine.summarize(
      ctx,
      classifications.filter((c) => c.verdict === "affected"),
      classifications.filter((c) => c.verdict === "uncertain"),
      metrics,
    );
    yield step("done", "Assessment ready for expert disposition.");
  }

  const result: AnalysisResult = {
    id: `IA-${Date.now().toString(36).toUpperCase()}`,
    createdAt: new Date().toISOString(),
    requirementId: origin.id,
    mode: input.mode,
    comment: input.comment,
    proposedText: input.proposedText,
    author: input.author,
    engine: input.engine,
    modelName: engine.name,
    durationMs: Date.now() - t0,
    interpretation,
    classifications,
    metrics,
    summary,
    trace,
    settings,
  };
  yield { type: "result", data: result };
}
