"use client";

import { REQ_BY_ID, addDays, diffDays, fmtDate, maxDate, toDay } from "@/lib/graph";
import type { ReworkItem } from "@/lib/types";
import { SEV_STYLE, StageTag, StatusLozenge, cx } from "./ui";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function monthTicks(start: string, end: string) {
  const out: { iso: string; label: string }[] = [];
  let [y, m] = start.split("-").map(Number);
  m += 1;
  if (m > 12) { m = 1; y += 1; }
  for (;;) {
    const iso = `${y}-${String(m).padStart(2, "0")}-01`;
    if (iso > end) break;
    out.push({ iso, label: m === 1 ? `${MONTHS[m - 1]} ${y}` : MONTHS[m - 1] });
    m += 1;
    if (m > 12) { m = 1; y += 1; }
  }
  return out;
}

export function ImpactGantt({ items, asOf, onSelect }: { items: ReworkItem[]; asOf: string; onSelect?: (id: string) => void }) {
  const start = addDays(asOf, -21);
  const end = addDays(maxDate(...items.flatMap((i) => [i.newEnd, i.reworkEnd, i.originalEnd])), 14);
  const span = Math.max(1, diffDays(end, start));
  const pct = (iso: string) => `${Math.max(0, Math.min(100, ((toDay(iso) - toDay(start)) / span) * 100))}%`;
  const width = (a: string, b: string) => {
    const s = Math.max(toDay(a), toDay(start));
    const e = Math.min(toDay(b), toDay(end));
    return `${Math.max(0, ((e - s) / span) * 100)}%`;
  };
  const ticks = monthTicks(start, end);

  return (
    <div className="text-[12px]">
      <div className="flex border-b border-line pb-1">
        <div className="w-[300px] shrink-0 pl-1 font-semibold text-ink-subtle">Requirement</div>
        <div className="relative h-5 flex-1">
          {ticks.map((t) => (
            <span key={t.iso} className="absolute -translate-x-1/2 text-ink-subtlest" style={{ left: pct(t.iso) }}>{t.label}</span>
          ))}
        </div>
        <div className="w-[120px] shrink-0 text-right font-semibold text-ink-subtle">Rework · Slip</div>
      </div>

      <div className="relative">
        {items.map((it) => {
          const r = REQ_BY_ID[it.id];
          const sev = SEV_STYLE[it.severity];
          const plannedVisible = toDay(it.originalEnd) > toDay(start);
          return (
            <div
              key={it.id}
              onClick={() => onSelect?.(it.id)}
              className={cx("flex items-center border-b border-line-subtle", onSelect && "cursor-pointer hover:bg-sunken")}
            >
              <div className="flex w-[300px] shrink-0 items-center gap-2 py-1.5 pl-1 pr-2">
                <span className={cx("w-14 shrink-0 font-semibold", it.isOrigin ? "text-brand" : "text-ink")}>{it.id}</span>
                <span className="min-w-0 flex-1 truncate text-ink-subtle">{r.title}</span>
                <StatusLozenge status={it.status} />
              </div>
              <div className="relative h-8 flex-1">
                {ticks.map((t) => <span key={t.iso} className="absolute inset-y-0 w-px bg-line-subtle" style={{ left: pct(t.iso) }} />)}
                {plannedVisible && (
                  <span
                    className="absolute top-[9px] h-[14px] rounded-[3px] bg-[#dcdfe4]"
                    style={{ left: pct(it.originalStart), width: width(it.originalStart, it.originalEnd) }}
                    title={`Planned ${fmtDate(it.originalStart)} – ${fmtDate(it.originalEnd)}`}
                  />
                )}
                {it.slipDays > 0 && (
                  <span
                    className="hatch absolute top-[9px] h-[14px] rounded-r-[3px]"
                    style={{ left: pct(it.originalEnd), width: width(it.originalEnd, it.newEnd) }}
                    title={`Slip +${it.slipDays} days → ${fmtDate(it.newEnd)}`}
                  />
                )}
                <span
                  className="absolute top-[5px] h-[22px] rounded-[3px] border"
                  style={{ left: pct(it.reworkStart), width: width(it.reworkStart, it.reworkEnd), background: sev.fill, borderColor: sev.fg, minWidth: 3 }}
                  title={`Rework ${fmtDate(it.reworkStart)} – ${fmtDate(it.reworkEnd)} (${it.reworkDays} days)`}
                />
              </div>
              <div className="w-[120px] shrink-0 text-right">
                <span className="font-medium text-ink">{it.reworkDays}d</span>
                <span className={cx("ml-2 font-semibold", it.slipDays > 0 ? "text-bad-ink" : "text-ink-subtlest")}>
                  {it.slipDays > 0 ? `+${it.slipDays}d` : "—"}
                </span>
              </div>
            </div>
          );
        })}
        <div className="pointer-events-none absolute inset-y-0 left-[300px] right-[120px]">
          <span className="absolute inset-y-0 w-0.5 bg-brand" style={{ left: pct(asOf) }} />
          <span className="absolute -top-0.5 -translate-x-1/2 rounded-[3px] bg-brand px-1 text-[10px] font-bold text-white" style={{ left: pct(asOf) }}>TODAY</span>
        </div>
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-4 text-ink-subtle">
        <span className="flex items-center gap-1.5"><span className="h-3 w-6 rounded-[2px] bg-[#dcdfe4]" />Planned window</span>
        <span className="flex items-center gap-1.5"><span className="h-3 w-6 rounded-[2px]" style={{ background: SEV_STYLE.high.fill }} />Rework (colour = severity)</span>
        <span className="flex items-center gap-1.5"><span className="hatch h-3 w-6 rounded-[2px]" />Schedule slip</span>
        <span className="flex items-center gap-1.5"><span className="h-3 w-0.5 bg-brand" />Data as-of date</span>
      </div>
    </div>
  );
}

export { StageTag };
