import { claudeJson, claudeStatus, type ClaudeCallMeta } from "@/lib/agent/claude";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Tiny round trip through your Claude plan, to confirm sign-in before a demo. */
export async function POST() {
  const status = await claudeStatus();
  if (!status.loggedIn) return Response.json({ ok: false, error: status.reason, status }, { status: 200 });
  const meta: ClaudeCallMeta = { model: "", apiKeySource: "unknown", calls: 0 };
  const t0 = Date.now();
  try {
    const j = await claudeJson(
      "You are a connectivity check. Answer exactly as the schema requires.",
      "Reply with ok = true and a greeting of at most five words.",
      { type: "object", properties: { ok: { type: "boolean" }, greeting: { type: "string" } }, required: ["ok", "greeting"], additionalProperties: false },
      meta,
    );
    return Response.json({
      ok: Boolean(j.ok),
      greeting: j.greeting,
      model: meta.model,
      viaSubscription: meta.apiKeySource === "none",
      apiKeySource: meta.apiKeySource,
      ms: Date.now() - t0,
      status,
    });
  } catch (e) {
    return Response.json({ ok: false, error: e instanceof Error ? e.message : String(e), status });
  }
}
