"use client";

import { STAGES } from "@/data/project";
import { REQ_BY_ID } from "@/lib/graph";
import type { Classification, Interpretation, Severity, StageId } from "@/lib/types";
import { CLEARED, ORIGIN, SEV_STYLE, STAGE_COLOR, UNCERTAIN, verdictStyle } from "./ui";

const COL_W = 196;
const NODE_W = 172;
const NODE_H = 44;
const GAP = 10;
const HEAD = 48;
const PAD = 12;

type NodeKind = "origin" | "affected" | "uncertain" | "cleared" | "conflict";
interface MapNode { id: string; kind: NodeKind; severity: Severity | "none"; reason: string; x: number; y: number }

const RANK: Record<string, number> = { origin: 0, conflict: 0, high: 1, medium: 2, low: 3, uncertain: 4, cleared: 5 };

export function PropagationMap({
  originId, classifications, interpretation, onSelect,
}: {
  originId: string;
  classifications: Classification[];
  interpretation?: Interpretation;
  onSelect?: (id: string) => void;
}) {
  const raw: Omit<MapNode, "x" | "y">[] = [
    { id: originId, kind: "origin", severity: interpretation?.severity ?? "none", reason: interpretation?.changeSummary ?? "Origin of the change" },
    ...(interpretation?.upstreamConflicts ?? []).map((u) => ({ id: u.id, kind: "conflict" as const, severity: "none" as const, reason: u.issue })),
    ...classifications.map((c) => ({
      id: c.id,
      kind: (c.verdict === "affected" ? "affected" : c.verdict === "uncertain" ? "uncertain" : "cleared") as NodeKind,
      severity: c.severity,
      reason: c.reason,
    })),
  ];

  const cols = STAGES.map((s) =>
    raw
      .filter((n) => REQ_BY_ID[n.id]?.stage === s.id)
      .sort((a, b) => {
        const ra = a.kind === "affected" ? RANK[a.severity] ?? 3 : RANK[a.kind];
        const rb = b.kind === "affected" ? RANK[b.severity] ?? 3 : RANK[b.kind];
        return ra - rb || a.id.localeCompare(b.id, undefined, { numeric: true });
      }),
  );
  const maxRows = Math.max(1, ...cols.map((c) => c.length));
  const width = PAD * 2 + STAGES.length * COL_W - (COL_W - NODE_W);
  const height = HEAD + maxRows * (NODE_H + GAP) + PAD;

  const nodes = new Map<string, MapNode>();
  cols.forEach((col, ci) =>
    col.forEach((n, ri) => nodes.set(n.id, { ...n, x: PAD + ci * COL_W, y: HEAD + ri * (NODE_H + GAP) })),
  );

  const edges: { from: MapNode; to: MapNode; color: string; dashed: boolean; opacity: number; key: string }[] = [];
  for (const c of classifications) {
    const to = nodes.get(c.id);
    if (!to) continue;
    const st = verdictStyle(c.verdict, c.severity);
    for (const v of c.via) {
      const from = nodes.get(v);
      if (from) edges.push({ from, to, color: st.fill, dashed: c.verdict !== "affected", opacity: c.verdict === "not_affected" ? 0.45 : 0.9, key: `${v}-${c.id}` });
    }
  }
  const origin = nodes.get(originId);
  for (const u of interpretation?.upstreamConflicts ?? []) {
    const from = nodes.get(u.id);
    if (from && origin) edges.push({ from, to: origin, color: "#c9372c", dashed: true, opacity: 0.9, key: `c-${u.id}` });
  }

  const stageCounts = (sid: StageId) => {
    const col = cols[STAGES.findIndex((s) => s.id === sid)];
    return { hit: col.filter((n) => n.kind === "affected" || n.kind === "origin").length, total: col.filter((n) => n.kind !== "conflict").length };
  };

  return (
    <div className="overflow-x-auto">
      <svg viewBox={`0 0 ${width} ${height}`} width="100%" style={{ minWidth: 900 }} role="img" aria-label="Change propagation across stages">
        <defs>
          {["#e2483d", "#f38a3f", "#e2b203", "#8f7ee7", "#b3b9c4", "#c9372c"].map((c) => (
            <marker key={c} id={`arr-${c.slice(1)}`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M0 0L10 5L0 10z" fill={c} />
            </marker>
          ))}
        </defs>

        {STAGES.map((s, i) => {
          const x = PAD + i * COL_W;
          const { hit, total } = stageCounts(s.id);
          return (
            <g key={s.id}>
              <rect x={x - 6} y={4} width={NODE_W + 12} height={height - 8} rx={6} fill={hit ? "#f7f8f9" : "#fbfbfc"} />
              <rect x={x} y={12} width={4} height={14} rx={1} fill={STAGE_COLOR[s.id]} />
              <text x={x + 10} y={23} fontSize={12} fontWeight={600} fill="#172b4d">{s.short}</text>
              <text x={x + NODE_W} y={23} fontSize={11} textAnchor="end" fill={hit ? "#ae2e24" : "#626f86"}>
                {total ? `${hit} / ${total}` : "—"}
              </text>
              {total === 0 && (
                <text x={x + NODE_W / 2} y={HEAD + 24} fontSize={11} textAnchor="middle" fill="#8590a2">not reached</text>
              )}
            </g>
          );
        })}

        {edges.map((e) => {
          const x1 = e.from.x + NODE_W, y1 = e.from.y + NODE_H / 2;
          const x2 = e.to.x - 2, y2 = e.to.y + NODE_H / 2;
          const dx = Math.max(30, (x2 - x1) / 2);
          return (
            <path
              key={e.key}
              d={`M${x1} ${y1} C${x1 + dx} ${y1} ${x2 - dx} ${y2} ${x2} ${y2}`}
              fill="none"
              stroke={e.color}
              strokeWidth={1.5}
              strokeDasharray={e.dashed ? "4 3" : undefined}
              opacity={e.opacity}
              markerEnd={`url(#arr-${e.color.slice(1)})`}
            />
          );
        })}

        {[...nodes.values()].map((n) => {
          const r = REQ_BY_ID[n.id];
          const st =
            n.kind === "origin" ? ORIGIN : n.kind === "conflict" ? { fg: "#ae2e24", bg: "#ffeceb", fill: "#c9372c", label: "Conflict" }
              : n.kind === "uncertain" ? UNCERTAIN : n.kind === "cleared" ? CLEARED : SEV_STYLE[n.severity === "none" ? "low" : n.severity];
          const label = n.kind === "affected" ? SEV_STYLE[n.severity === "none" ? "low" : n.severity].label : st.label;
          const title = r.title.length > 25 ? r.title.slice(0, 24) + "…" : r.title;
          return (
            <g key={n.id} onClick={() => onSelect?.(n.id)} style={{ cursor: onSelect ? "pointer" : "default" }} className="fade-in">
              <title>{`${n.id} ${r.title}\n${label}: ${n.reason}`}</title>
              <rect
                x={n.x} y={n.y} width={NODE_W} height={NODE_H} rx={4}
                fill={n.kind === "cleared" ? "#ffffff" : st.bg}
                stroke={st.fill}
                strokeWidth={n.kind === "origin" ? 2 : 1}
                strokeDasharray={n.kind === "conflict" || n.kind === "uncertain" ? "4 3" : undefined}
              />
              <rect x={n.x} y={n.y} width={4} height={NODE_H} rx={2} fill={st.fill} />
              <text x={n.x + 12} y={n.y + 18} fontSize={12} fontWeight={700} fill={n.kind === "cleared" ? "#626f86" : "#172b4d"}>{n.id}</text>
              <text x={n.x + NODE_W - 8} y={n.y + 18} fontSize={9.5} fontWeight={700} textAnchor="end" fill={st.fg}>{label.toUpperCase()}</text>
              <text x={n.x + 12} y={n.y + 34} fontSize={11} fill={n.kind === "cleared" ? "#8590a2" : "#44546f"}>{title}</text>
            </g>
          );
        })}
      </svg>
      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] text-ink-subtle">
        <Legend color={ORIGIN.fill} label="Origin of change" solid />
        <Legend color={SEV_STYLE.high.fill} label="High" solid />
        <Legend color={SEV_STYLE.medium.fill} label="Medium" solid />
        <Legend color={SEV_STYLE.low.fill} label="Low" solid />
        <Legend color={UNCERTAIN.fill} label="Needs expert review" />
        <Legend color={CLEARED.fill} label="Linked, not affected" />
        <Legend color="#c9372c" label="Upstream conflict" />
      </div>
    </div>
  );
}

function Legend({ color, label, solid }: { color: string; label: string; solid?: boolean }) {
  return (
    <span className="flex items-center gap-1.5">
      <svg width="22" height="8" aria-hidden><line x1="0" y1="4" x2="22" y2="4" stroke={color} strokeWidth="2" strokeDasharray={solid ? undefined : "4 3"} /></svg>
      {label}
    </span>
  );
}
