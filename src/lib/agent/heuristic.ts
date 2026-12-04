/**
 * Offline heuristic engine: keyword and value matching, no model.
 * Exists so the prototype runs without an API key, and as a baseline that shows
 * what a rules-based approach misses compared with the live agent.
 */
import { REQ_BY_ID, STAGE_BY_ID, TEAM_BY_ID, parentLinks } from "@/lib/graph";
import type { CommentCategory, ImpactSummary, Interpretation, Severity, Verdict } from "@/lib/types";
import type { AgentEngine } from "./context";

const VALUE_RE = /(\d+(?:[.,]\d+)?)\s?(°C|kW|kΩ|MΩ|Mbit\/s|L\/min|mbar|bar|µA|uA|ms|Hz|kg|K|W|V|A|s|%)(?![a-zA-Z])/g;

function values(text: string): string[] {
  const out: string[] = [];
  for (const m of text.matchAll(VALUE_RE)) out.push(`${m[1].replace(",", ".")} ${m[2]}`);
  return [...new Set(out)];
}
const unitOf = (v: string) => v.split(" ").slice(1).join(" ");

const STOP = new Set(
  `shall should would could about above below within between under over after before their there these those which while where with without from into onto than then this that have has been being when what also each every other only more less most least such per the and for are not can its it's via all any both either neither must please update requirement requirements change changes changed notice reviewer comment output power input current voltage value values maximum minimum least level levels mode system software hardware defined according`.split(/\s+/),
);

function terms(text: string): Set<string> {
  return new Set(
    text
      .toLowerCase()
      .replace(/[^a-z0-9\-\s]/g, " ")
      .split(/\s+/)
      .filter((w) => w.length >= 5 && !STOP.has(w) && !/^\d/.test(w)),
  );
}

const RE_CHANGE = /(instead of|chang|increas|decreas|reduc|raise|lower|must|shall be|should be|update to|replace|extend|add |remove|no longer|now reach|maintained up to|new value)/i;
const RE_EDITORIAL = /(typo|spell|misspel|grammar|wording|reword|rephrase|format|punctuation|capitali|terminolog|glossary|consisten|editorial|readability|no technical change|meaning unchanged)/i;
const RE_GENERIC = /(looks (good|fine|ok)|lgtm|no (further )?comments?|approved?|reviewed|fine (by|to) me|agree|noted|aware|thank)/i;

function snippet(text: string, needle: string, words = 10): string {
  const i = text.toLowerCase().indexOf(needle.toLowerCase());
  if (i < 0) return "";
  const before = text.slice(0, i).trim().split(/\s+/).slice(-4).join(" ");
  const after = text.slice(i).split(/\s+/).slice(0, words - 4).join(" ");
  return `${before} ${after}`.trim();
}

export function createHeuristicEngine(): AgentEngine {
  let changedFrom: string[] = [];
  let changeTerms = new Set<string>();

  return {
    name: "heuristic-baseline",

    async interpret(ctx) {
      const { origin, input } = ctx;
      const originVals = values(origin.text);
      let category: CommentCategory;
      let severity: Severity | "none" = "none";
      let rationale: string;
      let toVals: string[] = [];

      if (input.mode === "edit") {
        const proposed = input.proposedText ?? "";
        const pv = values(proposed);
        const sameVals = pv.length === originVals.length && pv.every((v) => originVals.includes(v));
        const a = terms(origin.text), b = terms(proposed);
        const overlap = [...a].filter((w) => b.has(w)).length / Math.max(1, Math.max(a.size, b.size));
        if (sameVals && overlap >= 0.6) {
          category = "editorial";
          rationale = `All ${originVals.length} values are unchanged and ${Math.round(overlap * 100)}% of key terms are preserved.`;
        } else if (!sameVals) {
          category = "substantive_change";
          severity = "high";
          toVals = pv.filter((v) => !originVals.includes(v));
          rationale = `Values differ between original and proposed text.`;
        } else {
          category = "clarification";
          severity = "low";
          rationale = `Values unchanged but wording differs substantially (${Math.round(overlap * 100)}% term overlap).`;
        }
      } else {
        const c = input.comment;
        const cv = values(c);
        if (RE_EDITORIAL.test(c) && (!cv.length || /no technical change|meaning unchanged/i.test(c))) {
          category = "editorial";
          rationale = "Matched editorial keywords and no new technical values.";
        } else if (cv.length && (RE_CHANGE.test(c) || cv.some((v) => !originVals.includes(v) && originVals.some((o) => unitOf(o) === unitOf(v))))) {
          category = "substantive_change";
          toVals = cv.filter((v) => !originVals.includes(v));
          severity = toVals.length >= 2 ? "high" : "medium";
          rationale = `Comment contains change language and ${cv.length} technical value(s).`;
        } else if (RE_GENERIC.test(c)) {
          category = "generic";
          rationale = "Matched acknowledgement keywords and no change request.";
        } else if (RE_CHANGE.test(c)) {
          category = "clarification";
          severity = "low";
          rationale = "Change language without explicit values.";
        } else if (c.includes("?")) {
          category = "question";
          rationale = "Question without a requested change.";
        } else {
          category = "generic";
          rationale = "No change request detected.";
        }
      }

      const units = new Set(toVals.map(unitOf));
      changedFrom = originVals.filter((v) => units.has(unitOf(v)) && !toVals.includes(v));
      changeTerms = terms(`${origin.title} ${origin.text} ${input.comment} ${input.proposedText ?? ""}`);

      const impliesChange = category === "substantive_change" || category === "clarification";
      const upstreamConflicts = impliesChange
        ? parentLinks(origin.id)
            .map((l) => REQ_BY_ID[l.from])
            .filter((p) => changedFrom.some((v) => p.text.includes(v.replace(" ", " ")) || values(p.text).includes(v)))
            .map((p) => ({ id: p.id, issue: `Parent states ${changedFrom.filter((v) => values(p.text).includes(v)).join(", ")}, which the proposed change no longer matches.` }))
        : [];

      return {
        category,
        impliesChange,
        severity,
        changeSummary: impliesChange
          ? `Change requested on ${origin.id}${changedFrom.length ? `: ${changedFrom.join(", ")} → ${toVals.join(", ")}` : ""}.`
          : category === "editorial"
            ? "Editorial correction only; no technical content changes."
            : "No change requested.",
        proposedRequirementText: input.mode === "edit" && impliesChange ? input.proposedText ?? "" : "",
        parameters: changedFrom.length ? [{ name: "Values in origin", from: changedFrom.join(", "), to: toVals.join(", ") }] : [],
        rationale,
        upstreamConflicts,
      } satisfies Interpretation;
    },

    async classify(_ctx, candidates) {
      return candidates.map((c) => {
        const vals = values(c.req.text);
        const hits = changedFrom.filter((v) => vals.includes(v));
        const shared = [...terms(c.req.text)].filter((w) => changeTerms.has(w));
        let verdict: Verdict = "not_affected";
        let severity: Severity | "none" = "none";
        let confidence = 0.55;
        let reason = "No changed value and fewer than two shared terms with the change.";
        let evidence = "";
        if (hits.length) {
          verdict = "affected";
          severity = hits.length >= 2 ? "high" : "medium";
          confidence = 0.7;
          reason = `Contains the changed value${hits.length > 1 ? "s" : ""} ${hits.join(", ")}.`;
          evidence = snippet(c.req.text, hits[0].split(" ")[0]);
        } else if (shared.length >= 3) {
          verdict = "affected";
          severity = "low";
          confidence = 0.45;
          reason = `Shares terms with the change: ${shared.slice(0, 4).join(", ")}.`;
          evidence = snippet(c.req.text, shared[0]);
        } else if (shared.length === 2) {
          verdict = "uncertain";
          severity = "low";
          confidence = 0.35;
          reason = `Weak term overlap: ${shared.join(", ")}.`;
          evidence = snippet(c.req.text, shared[0]);
        }
        return { id: c.req.id, verdict, severity, confidence, reason, evidence };
      });
    },

    async summarize(ctx, impacted, uncertain, m) {
      const overall: Severity = m.maxSlipDays > 20 || m.stagesImpacted.length >= 4 ? "high" : m.requirementsImpacted > 3 ? "medium" : "low";
      const teams = m.teams.map((t) => TEAM_BY_ID[t.team].name).join(", ");
      return {
        overall,
        impactSummary: `The change to ${ctx.origin.id} reaches ${m.requirementsImpacted} requirement(s) across ${m.stagesImpacted.length} stage(s) (${m.stagesImpacted.map((s) => STAGE_BY_ID[s].short).join(", ")}). Rework is estimated at ${m.totalReworkDays} engineering days for ${m.teams.length} team(s), with a largest schedule slip of ${m.maxSlipDays} days. ${uncertain.length} requirement(s) need expert review. This result comes from keyword and value matching, not from the AI agent.`,
        recommendedActions: [
          ...impacted.slice(0, 3).map((c) => `Review ${c.id} (${TEAM_BY_ID[REQ_BY_ID[c.id].team].name}).`),
          `Confirm the impact list with ${teams}.`,
        ],
        openQuestions: ["Run the live agent to check semantic dependencies the keyword baseline cannot detect."],
      } satisfies ImpactSummary;
    },
  };
}
