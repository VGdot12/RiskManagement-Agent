import { LINKS, REQUIREMENTS, STAGES, TEAMS } from "@/data/project";
import type { Link, Requirement, Stage, StageId, Status, Team, TeamId } from "@/lib/types";

export const REQ_BY_ID: Record<string, Requirement> = Object.fromEntries(REQUIREMENTS.map((r) => [r.id, r]));
export const STAGE_BY_ID = Object.fromEntries(STAGES.map((s) => [s.id, s])) as Record<StageId, Stage>;
export const TEAM_BY_ID = Object.fromEntries(TEAMS.map((t) => [t.id, t])) as Record<TeamId, Team>;

const childMap = new Map<string, Link[]>();
const parentMap = new Map<string, Link[]>();
for (const l of LINKS) {
  if (!childMap.has(l.from)) childMap.set(l.from, []);
  if (!parentMap.has(l.to)) parentMap.set(l.to, []);
  childMap.get(l.from)!.push(l);
  parentMap.get(l.to)!.push(l);
}

export const childLinks = (id: string): Link[] => childMap.get(id) ?? [];
export const parentLinks = (id: string): Link[] => parentMap.get(id) ?? [];
export const children = (id: string): Requirement[] => childLinks(id).map((l) => REQ_BY_ID[l.to]).filter(Boolean);
export const parents = (id: string): Requirement[] => parentLinks(id).map((l) => REQ_BY_ID[l.from]).filter(Boolean);

export const stageOrder = (id: string): number => STAGE_BY_ID[REQ_BY_ID[id]?.stage]?.order ?? 99;

export function byStageThenId(a: string, b: string): number {
  return stageOrder(a) - stageOrder(b) || a.localeCompare(b, undefined, { numeric: true });
}

/* ---------- Dates (UTC, whole days) ---------- */

const DAY = 86_400_000;
export const toDay = (iso: string): number => Math.round(Date.parse(iso + "T00:00:00Z") / DAY);
export const fromDay = (d: number): string => new Date(d * DAY).toISOString().slice(0, 10);
export const addDays = (iso: string, n: number): string => fromDay(toDay(iso) + n);
export const diffDays = (a: string, b: string): number => toDay(a) - toDay(b);
export const maxDate = (...isos: string[]): string => isos.reduce((m, x) => (x > m ? x : m));

export function statusOf(r: Requirement, asOf: string): Status {
  if (r.end < asOf) return "Done";
  if (r.start > asOf) return "Not Started";
  return "In Progress";
}

export const durationDays = (r: Requirement): number => Math.max(1, diffDays(r.end, r.start));

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export function fmtDate(iso: string, withYear = true): string {
  const [y, m, d] = iso.split("-").map(Number);
  return withYear ? `${d} ${MONTHS[m - 1]} ${y}` : `${d} ${MONTHS[m - 1]}`;
}

export function coverage(stage: StageId) {
  const reqs = REQUIREMENTS.filter((r) => r.stage === stage);
  const withDown = reqs.filter((r) => childLinks(r.id).length > 0).length;
  const withUp = reqs.filter((r) => parentLinks(r.id).length > 0).length;
  const verified = reqs.filter((r) => childLinks(r.id).some((l) => l.type === "verifies")).length;
  return { total: reqs.length, withDown, withUp, verified };
}
