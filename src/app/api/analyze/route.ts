import { createClaudeEngine, claudeStatus } from "@/lib/agent/claude";
import { createHeuristicEngine } from "@/lib/agent/heuristic";
import { runAnalysis } from "@/lib/agent/run";
import { REQ_BY_ID } from "@/lib/graph";
import type { AnalyzeRequest, StreamEvent } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  let body: AnalyzeRequest;
  try {
    body = (await req.json()) as AnalyzeRequest;
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }
  if (!body?.requirementId || !REQ_BY_ID[body.requirementId]) {
    return Response.json({ error: "Unknown requirementId" }, { status: 400 });
  }
  if (body.mode === "edit" ? !body.proposedText?.trim() : !body.comment?.trim()) {
    return Response.json({ error: "Comment or proposed text is required" }, { status: 400 });
  }

  const wantsLive = body.engine === "live";
  const status = wantsLive ? await claudeStatus() : null;
  const useLive = Boolean(status?.loggedIn);
  const engine = useLive ? createClaudeEngine() : createHeuristicEngine();
  const input: AnalyzeRequest = { ...body, engine: useLive ? "live" : "heuristic" };

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const send = (e: StreamEvent) => controller.enqueue(encoder.encode(JSON.stringify(e) + "\n"));
      if (wantsLive && !useLive) {
        send({ type: "trace", step: { t: 0, kind: "error", message: `Claude plan not available (${status?.reason ?? "not signed in"}). Falling back to the offline baseline.` } });
      } else if (useLive) {
        send({ type: "trace", step: { t: 0, kind: "info", message: `Using your Claude plan${status?.email ? ` (${status.email})` : ""} through the Claude Agent SDK.` } });
      }
      try {
        for await (const ev of runAnalysis(input, engine)) send(ev);
      } catch (e) {
        send({ type: "error", message: e instanceof Error ? e.message : String(e) });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      "X-Accel-Buffering": "no",
    },
  });
}
