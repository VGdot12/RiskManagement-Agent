import { LINK_LABEL } from "@/data/project";
import { REQ_BY_ID, STAGE_BY_ID, TEAM_BY_ID, childLinks, parentLinks, statusOf } from "@/lib/graph";
import type {
  AnalyzeRequest, Classification, ImpactMetrics, ImpactSummary, Interpretation, LinkType, ModelSettings, Requirement,
} from "@/lib/types";

export interface Candidate {
  req: Requirement;
  depth: number;
  via: { id: string; linkType: LinkType; isOrigin: boolean; severity: string; reason: string }[];
}

export interface AgentContext {
  input: AnalyzeRequest;
  origin: Requirement;
  settings: ModelSettings;
  interpretation?: Interpretation;
}

export interface AgentEngine {
  name: string;
  interpret(ctx: AgentContext): Promise<Interpretation>;
  classify(ctx: AgentContext, candidates: Candidate[], level: number): Promise<Omit<Classification, "via" | "depth">[]>;
  summarize(
    ctx: AgentContext,
    impacted: Classification[],
    uncertain: Classification[],
    metrics: ImpactMetrics,
  ): Promise<ImpactSummary>;
}

/* ---------- Prompt text helpers, shared by engines ---------- */

export function describeReq(r: Requirement, asOf: string): string {
  return `${r.id} [${STAGE_BY_ID[r.stage].name}] ${r.title} — team: ${TEAM_BY_ID[r.team].name}; ASIL: ${r.asil}; status: ${statusOf(r, asOf)}\n   Text: "${r.text}"`;
}

export function originBlock(ctx: AgentContext): string {
  const { origin, input, settings } = ctx;
  const ups = parentLinks(origin.id).map((l) => `- ${describeReq(REQ_BY_ID[l.from], settings.asOf)} (${LINK_LABEL[l.type]} ${origin.id})`);
  const downCount = childLinks(origin.id).length;
  const parts = [
    `ORIGIN REQUIREMENT\n${describeReq(origin, settings.asOf)}`,
    `UPSTREAM PARENTS\n${ups.length ? ups.join("\n") : "- none"}`,
    `DIRECT DOWNSTREAM LINKS: ${downCount}`,
  ];
  if (input.mode === "edit") {
    parts.push(`PROPOSED NEW TEXT (by ${input.author})\n"${input.proposedText ?? ""}"`);
    if (input.comment.trim()) parts.push(`EDITOR NOTE\n"${input.comment}"`);
  } else {
    parts.push(`REVIEWER COMMENT (by ${input.author})\n"${input.comment}"`);
  }
  return parts.join("\n\n");
}

export function changeBlock(ctx: AgentContext): string {
  const i = ctx.interpretation!;
  const params = i.parameters.length
    ? i.parameters.map((p) => `- ${p.name}: ${p.from} -> ${p.to}`).join("\n")
    : "- none stated";
  return [
    `CHANGE UNDER ASSESSMENT`,
    `Origin: ${ctx.origin.id} ${ctx.origin.title}`,
    `Original text: "${ctx.origin.text}"`,
    `Change summary: ${i.changeSummary}`,
    `Changed parameters:\n${params}`,
    i.proposedRequirementText ? `Proposed origin text: "${i.proposedRequirementText}"` : "",
  ].filter(Boolean).join("\n");
}
