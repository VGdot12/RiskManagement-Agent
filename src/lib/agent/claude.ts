/**
 * Live engine: Claude through YOUR Claude subscription, via the Claude Agent SDK.
 *
 * The SDK runs its bundled Claude Code binary, signed in with `npm run claude:login`
 * (a claude.ai login, drawing on your plan's usage limits). ANTHROPIC_API_KEY is removed
 * from the subprocess environment so a stray key can never switch this to API billing.
 *
 * Personal, local use only: Anthropic does not permit routing other people's requests
 * through a Claude plan. Keep the app on localhost.
 */
import { execFile } from "node:child_process";
import { existsSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import { query } from "@anthropic-ai/claude-agent-sdk";
import { REQ_BY_ID, STAGE_BY_ID, TEAM_BY_ID, fmtDate } from "@/lib/graph";
import type { CommentCategory, ImpactSummary, Interpretation, Severity, Verdict } from "@/lib/types";
import { changeBlock, describeReq, originBlock, type AgentEngine } from "./context";

const run = promisify(execFile);

/** Sonnet by default: fast enough for a live demo and light on plan usage. Override with CLAUDE_MODEL. */
export const claudeModel = (): string => process.env.CLAUDE_MODEL?.trim() || "claude-sonnet-5-5";

/** Path of the Claude Code binary bundled with the Agent SDK for this platform. */
export function claudeBinary(): string | undefined {
  const exe = process.platform === "win32" ? "claude.exe" : "claude";
  const dir = path.join(process.cwd(), "node_modules", "@anthropic-ai");
  const candidates = [
    `claude-agent-sdk-${process.platform}-${process.arch}`,
    `claude-agent-sdk-${process.platform}-${process.arch}-musl`,
  ].map((p) => path.join(dir, p, exe));
  return candidates.find((p) => existsSync(p));
}

/** Environment for the Claude subprocess: inherited, minus any API credentials. */
export function claudeEnv(): Record<string, string | undefined> {
  return {
    ...process.env,
    ANTHROPIC_API_KEY: undefined,
    ANTHROPIC_AUTH_TOKEN: undefined,
    CLAUDE_AGENT_SDK_CLIENT_APP: "traceflow-impact-agent/0.2",
  };
}

export interface ClaudeStatus {
  available: boolean;
  loggedIn: boolean;
  authMethod: string;
  email?: string;
  subscription?: string;
  model: string;
  reason?: string;
}

export async function claudeStatus(): Promise<ClaudeStatus> {
  const model = claudeModel();
  const bin = claudeBinary();
  if (!bin) return { available: false, loggedIn: false, authMethod: "none", model, reason: "Claude Code binary not found. Run npm install." };
  try {
    // `auth status` exits non-zero when signed out but still prints its JSON on stdout.
    const stdout = await run(bin, ["auth", "status", "--json"], { env: claudeEnv() as NodeJS.ProcessEnv, timeout: 15000 })
      .then((r) => r.stdout)
      .catch((e: { stdout?: string }) => {
        if (e?.stdout && e.stdout.trim().startsWith("{")) return e.stdout;
        throw e;
      });
    const j = JSON.parse(stdout) as Record<string, unknown>;
    const loggedIn = Boolean(j.loggedIn);
    const pick = (...keys: string[]) => keys.map((k) => j[k]).find((v) => typeof v === "string") as string | undefined;
    return {
      available: true,
      loggedIn,
      authMethod: String(j.authMethod ?? "unknown"),
      email: pick("email", "accountEmail", "emailAddress"),
      subscription: pick("subscriptionType", "subscription", "plan"),
      model,
      reason: loggedIn ? undefined : "Not signed in. Run: npm run claude:login",
    };
  } catch (e) {
    return { available: true, loggedIn: false, authMethod: "unknown", model, reason: `Could not read sign-in status: ${e instanceof Error ? e.message : String(e)}` };
  }
}

function friendly(raw: string): string {
  if (/login|log in|authenticat|invalid api key|oauth|credential|401/i.test(raw)) {
    return `Claude is not signed in (${raw.trim().slice(0, 160)}). Run "npm run claude:login" in the project folder, then try again.`;
  }
  if (/rate.?limit|usage limit|quota|429/i.test(raw)) {
    return `Your Claude plan's usage limit was reached (${raw.trim().slice(0, 160)}). Wait for the limit to reset, or use the offline baseline meanwhile.`;
  }
  return raw.trim().slice(0, 400) || "Claude returned an error.";
}

export interface ClaudeCallMeta {
  model: string;
  apiKeySource: string;
  calls: number;
}

/** One structured-output call. Tools are disabled and no user settings are loaded. */
export async function claudeJson(
  system: string,
  user: string,
  schema: Record<string, unknown>,
  meta?: ClaudeCallMeta,
  envOverride?: Record<string, string | undefined>,
): Promise<Record<string, unknown>> {
  const q = query({
    prompt: user,
    options: {
      systemPrompt: system,
      outputFormat: { type: "json_schema", schema },
      tools: [],
      maxTurns: 4,
      settingSources: [],
      persistSession: false,
      cwd: tmpdir(),
      model: claudeModel(),
      env: envOverride ?? claudeEnv(),
      pathToClaudeCodeExecutable: claudeBinary(),
    },
  });
  let lastText = "";
  for await (const m of q) {
    if (m.type === "system" && m.subtype === "init") {
      if (meta) {
        meta.model = m.model;
        meta.apiKeySource = m.apiKeySource;
      }
    } else if (m.type === "assistant") {
      const blocks = (m.message?.content ?? []) as { type: string; text?: string }[];
      const t = blocks.filter((b) => b.type === "text").map((b) => b.text ?? "").join(" ");
      if (t) lastText = t;
    } else if (m.type === "result") {
      if (meta) meta.calls += 1;
      if (m.subtype === "success" && !m.is_error && m.structured_output && typeof m.structured_output === "object") {
        return m.structured_output as Record<string, unknown>;
      }
      const detail = m.subtype === "success" ? m.result || lastText : [...(m.errors ?? []), lastText].filter(Boolean).join("; ");
      throw new Error(friendly(detail || m.subtype));
    }
  }
  throw new Error(friendly(lastText || "Claude ended without a result."));
}

const SYSTEM_BASE = `You are the Change Impact Agent inside an automotive ALM (application lifecycle management) tool.
You support requirements engineers, safety engineers and change control boards on an 11 kW liquid-cooled On-Board Charger program developed to ISO 26262 and Automotive SPICE.
You never change records. You analyse and propose; engineers decide.
Be precise and technical. Do not invent values, standards or requirements that are not in the input. Keep every reason short and specific to the text you were given.`;

type Json = Record<string, unknown>;

const obj = (properties: Json, required = Object.keys(properties)) => ({
  type: "object", properties, required, additionalProperties: false,
});
const str = { type: "string" };
const strArr = { type: "array", items: { type: "string" } };

const INTERPRET_SCHEMA = obj({
  category: { type: "string", enum: ["substantive_change", "clarification", "editorial", "generic", "question"] },
  implies_change: { type: "boolean" },
  severity: { type: "string", enum: ["high", "medium", "low", "none"] },
  change_summary: str,
  proposed_requirement_text: str,
  parameters: { type: "array", items: obj({ name: str, from: str, to: str }) },
  rationale: str,
  upstream_conflicts: { type: "array", items: obj({ id: str, issue: str }) },
});

const CLASSIFY_SCHEMA = obj({
  items: {
    type: "array",
    items: obj({
      id: str,
      verdict: { type: "string", enum: ["affected", "not_affected", "uncertain"] },
      severity: { type: "string", enum: ["high", "medium", "low", "none"] },
      confidence: { type: "number" },
      reason: str,
      evidence: str,
    }),
  },
});

const SUMMARY_SCHEMA = obj({
  overall: { type: "string", enum: ["high", "medium", "low", "none"] },
  impact_summary: str,
  recommended_actions: strArr,
  open_questions: strArr,
});

const lc = <T extends string>(v: unknown, allowed: readonly T[], fallback: T): T => {
  const s = String(v ?? "").toLowerCase().trim() as T;
  return allowed.includes(s) ? s : fallback;
};

export function createClaudeEngine(opts: { envOverride?: Record<string, string | undefined> } = {}): AgentEngine & { meta: ClaudeCallMeta } {
  const meta: ClaudeCallMeta = { model: claudeModel(), apiKeySource: "unknown", calls: 0 };

  async function call(task: string, user: string, schema: Json, _maxTokens: number): Promise<Json> {
    void _maxTokens;
    return claudeJson(`${SYSTEM_BASE}\n\n${task}`, user, schema, meta, opts.envOverride);
  }

  return {
    meta,
    get name() {
      return meta.model;
    },

    async interpret(ctx) {
      const task = `TASK: Interpret the reviewer input on the origin requirement.
Categories:
- substantive_change: alters technical content (values, ranges, behaviour, conditions, interfaces, timing, scope). implies_change = true.
- clarification: asks for a precision that changes how the requirement is interpreted or verified. implies_change = true, usually low severity.
- editorial: spelling, grammar, formatting, terminology consistency, or rewording that preserves meaning. implies_change = false.
- generic: approvals, acknowledgements, process remarks with no requested change. implies_change = false.
- question: asks a question without requesting a change. implies_change = false.
Severity of the change to the origin: high = key performance, safety or interface parameter; medium = secondary parameter or condition; low = minor clarification; none = no technical change.
If the input is an edited text, compare original and proposed text word by word: rewording that keeps every value, condition and obligation is editorial.
If in doubt whether a wording change alters meaning, choose clarification rather than editorial.
parameters: list each changed technical parameter with its old and new value as written (empty if none).
proposed_requirement_text: the origin requirement rewritten to incorporate the change (empty string if no change).
upstream_conflicts: for each upstream parent, report a conflict only if the change would contradict or exceed what the parent states. Empty if none.`;
      const j = await call(task, originBlock(ctx), INTERPRET_SCHEMA, 1500);
      return {
        category: lc<CommentCategory>(j.category, ["substantive_change", "clarification", "editorial", "generic", "question"], "clarification"),
        impliesChange: Boolean(j.implies_change),
        severity: lc<Severity | "none">(j.severity, ["high", "medium", "low", "none"], "low"),
        changeSummary: String(j.change_summary ?? ""),
        proposedRequirementText: String(j.proposed_requirement_text ?? ""),
        parameters: (j.parameters as { name: string; from: string; to: string }[]) ?? [],
        rationale: String(j.rationale ?? ""),
        upstreamConflicts: ((j.upstream_conflicts as { id: string; issue: string }[]) ?? []).filter((u) => REQ_BY_ID[u.id]),
      } satisfies Interpretation;
    },

    async classify(ctx, candidates, level) {
      const task = `TASK: Traversal level ${level}. For each candidate requirement, decide whether the change requires it to be changed, re-analysed or re-verified.
A traceability link means the requirements are connected, not that the candidate is affected. Judge the content.
- affected: its values, conditions, analysis basis, margins or verification conditions depend on a changed parameter.
- not_affected: linked for a different reason; its content holds unchanged under the change.
- uncertain: a plausible dependency that needs an expert decision.
severity (for affected or uncertain): high = values must change or redesign is needed; medium = re-analysis or partial update; low = a reference, threshold text or test condition update. Use "none" for not_affected.
confidence: 0.0 to 1.0.
reason: one or two sentences, specific to this candidate.
evidence: a short verbatim phrase (at most 12 words) from the candidate text that supports your verdict, or "" if none.
Return exactly one item per candidate, using the candidate ids given.`;
      const list = candidates
        .map((c, i) => {
          const via = c.via
            .map((v) => (v.isOrigin ? `${v.id} (origin, ${v.linkType})` : `${v.id} (${v.severity}: ${v.reason})`))
            .join("; ");
          return `${i + 1}. ${describeReq(c.req, ctx.settings.asOf)}\n   Reached via: ${via}`;
        })
        .join("\n");
      const j = await call(task, `${changeBlock(ctx)}\n\nCANDIDATES\n${list}`, CLASSIFY_SCHEMA, 400 + 260 * candidates.length);
      const items = (j.items as Json[]) ?? [];
      return items
        .filter((it) => candidates.some((c) => c.req.id === it.id))
        .map((it) => ({
          id: String(it.id),
          verdict: lc<Verdict>(it.verdict, ["affected", "not_affected", "uncertain"], "uncertain"),
          severity: lc<Severity | "none">(it.severity, ["high", "medium", "low", "none"], "none"),
          confidence: Math.max(0, Math.min(1, Number(it.confidence) || 0)),
          reason: String(it.reason ?? ""),
          evidence: String(it.evidence ?? ""),
        }));
    },

    async summarize(ctx, impacted, uncertain, m) {
      const task = `TASK: Write the impact assessment for the change control board.
Use only the facts and numbers given. Do not create new numbers. Mention upstream conflicts if any.
impact_summary: 3 to 4 sentences, plain and specific.
recommended_actions: 3 to 5 concrete actions naming requirement ids and owning teams.
open_questions: 1 to 3 questions the board or the experts must resolve.
overall: the overall impact level.`;
      const i = ctx.interpretation!;
      const line = (c: { id: string; severity: string; reason: string }) => {
        const r = REQ_BY_ID[c.id];
        return `- ${c.id} ${r.title} [${STAGE_BY_ID[r.stage].short}, ${TEAM_BY_ID[r.team].name}] ${c.severity}: ${c.reason}`;
      };
      const facts = [
        changeBlock(ctx),
        `UPSTREAM CONFLICTS\n${i.upstreamConflicts.length ? i.upstreamConflicts.map((u) => `- ${u.id}: ${u.issue}`).join("\n") : "- none"}`,
        `IMPACTED (agent-proposed, excluding origin)\n${impacted.map(line).join("\n") || "- none"}`,
        `NEEDS EXPERT REVIEW\n${uncertain.map(line).join("\n") || "- none"}`,
        `COMPUTED BY THE SCHEDULE MODEL (deterministic)
- Stages impacted: ${m.stagesImpacted.map((s) => STAGE_BY_ID[s].short).join(", ")}
- Requirements impacted incl. origin: ${m.requirementsImpacted} of ${m.requirementsTraversed + 1} assessed
- Teams with rework: ${m.teams.map((t) => `${TEAM_BY_ID[t.team].name} (${t.count} req, ${t.reworkDays} d)`).join("; ")}
- Total rework effort: ${m.totalReworkDays} engineering days
- Rework critical path: ${m.criticalPathDays} calendar days from ${fmtDate(ctx.settings.asOf)}
- Largest schedule slip: ${m.maxSlipDays} days${m.maxSlipDriver ? ` (driven by ${m.maxSlipDriver})` : ""}`,
      ].join("\n\n");
      const j = await call(task, facts, SUMMARY_SCHEMA, 1200);
      return {
        overall: lc<Severity | "none">(j.overall, ["high", "medium", "low", "none"], "medium"),
        impactSummary: String(j.impact_summary ?? ""),
        recommendedActions: (j.recommended_actions as string[]) ?? [],
        openQuestions: (j.open_questions as string[]) ?? [],
      } satisfies ImpactSummary;
    },
  };
}
