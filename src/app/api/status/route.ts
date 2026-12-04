import { claudeStatus } from "@/lib/agent/claude";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const s = await claudeStatus();
  return Response.json({ ...s, liveAvailable: s.loggedIn });
}
