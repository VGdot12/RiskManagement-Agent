"use client";

import type { ButtonHTMLAttributes, ReactNode } from "react";
import { STAGE_BY_ID, TEAM_BY_ID } from "@/lib/graph";
import type { Asil, CommentCategory, Severity, StageId, Status, TeamId, Verdict } from "@/lib/types";

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

/* ---------- Colour semantics ---------- */

export const SEV_STYLE: Record<Severity | "none", { fg: string; bg: string; fill: string; label: string }> = {
  high: { fg: "#ae2e24", bg: "#ffeceb", fill: "#e2483d", label: "High" },
  medium: { fg: "#a54800", bg: "#fff3eb", fill: "#f38a3f", label: "Medium" },
  low: { fg: "#7f5f01", bg: "#fff7d6", fill: "#e2b203", label: "Low" },
  none: { fg: "#44546f", bg: "#f1f2f4", fill: "#8590a2", label: "None" },
};
export const UNCERTAIN = { fg: "#5e4db2", bg: "#f3f0ff", fill: "#8f7ee7", label: "Needs review" };
export const CLEARED = { fg: "#626f86", bg: "#f1f2f4", fill: "#b3b9c4", label: "Not affected" };
export const ORIGIN = { fg: "#0055cc", bg: "#e9f2ff", fill: "#0c66e4", label: "Origin" };

export function verdictStyle(v: Verdict, s: Severity | "none") {
  if (v === "uncertain") return UNCERTAIN;
  if (v === "not_affected") return CLEARED;
  return SEV_STYLE[s === "none" ? "low" : s];
}

/* ---------- Lozenges ---------- */

export function Lozenge({ fg, bg, children, bold = true, title }: { fg: string; bg: string; children: ReactNode; bold?: boolean; title?: string }) {
  return (
    <span
      title={title}
      className={cx("inline-flex items-center rounded-[3px] px-1 text-[11px] uppercase leading-4 whitespace-nowrap", bold && "font-bold")}
      style={{ color: fg, background: bg }}
    >
      {children}
    </span>
  );
}

const STATUS_STYLE: Record<Status, { fg: string; bg: string }> = {
  Done: { fg: "#216e4e", bg: "#dcfff1" },
  "In Progress": { fg: "#0055cc", bg: "#e9f2ff" },
  "Not Started": { fg: "#44546f", bg: "#f1f2f4" },
};
export const StatusLozenge = ({ status }: { status: Status }) => <Lozenge {...STATUS_STYLE[status]}>{status}</Lozenge>;

export const SeverityLozenge = ({ severity, prefix }: { severity: Severity | "none"; prefix?: string }) => (
  <Lozenge fg={SEV_STYLE[severity].fg} bg={SEV_STYLE[severity].bg}>
    {prefix ? `${prefix} ` : ""}
    {SEV_STYLE[severity].label}
  </Lozenge>
);

export function VerdictLozenge({ verdict, severity }: { verdict: Verdict; severity: Severity | "none" }) {
  if (verdict === "affected") return <SeverityLozenge severity={severity} />;
  const s = verdict === "uncertain" ? UNCERTAIN : CLEARED;
  return <Lozenge fg={s.fg} bg={s.bg}>{s.label}</Lozenge>;
}

export function AsilBadge({ asil }: { asil: Asil }) {
  const safety = asil !== "QM";
  return (
    <span
      className={cx(
        "inline-flex h-5 min-w-8 items-center justify-center whitespace-nowrap rounded-[3px] border px-1 text-[11px] font-semibold",
        safety ? "border-[#f5cd47] bg-[#fff7d6] text-[#7f5f01]" : "border-line bg-white text-ink-subtle",
      )}
      title={safety ? `ISO 26262 ASIL ${asil}` : "Quality managed (no ASIL)"}
    >
      {safety ? `ASIL ${asil}` : "QM"}
    </span>
  );
}

export const CATEGORY_LABEL: Record<CommentCategory, string> = {
  substantive_change: "Substantive change",
  clarification: "Clarification",
  editorial: "Editorial",
  generic: "Generic comment",
  question: "Question",
};

/* ---------- Stage + team chips ---------- */

export const STAGE_COLOR: Record<StageId, string> = {
  CUS: "#6e5dc6",
  SYS: "#0c66e4",
  SAF: "#c9372c",
  HW: "#e56910",
  SW: "#1f845a",
  TST: "#2898bd",
};

export function StageTag({ stage, short = true }: { stage: StageId; short?: boolean }) {
  return (
    <span className="inline-flex items-center gap-1 whitespace-nowrap text-[12px] text-ink-subtle">
      <span className="h-2 w-2 rounded-[2px]" style={{ background: STAGE_COLOR[stage] }} />
      {short ? STAGE_BY_ID[stage].short : STAGE_BY_ID[stage].name}
    </span>
  );
}

export const teamName = (t: TeamId) => TEAM_BY_ID[t].name;

/* ---------- Avatar ---------- */

const AV_COLORS = ["#0c66e4", "#6e5dc6", "#1f845a", "#e56910", "#c9372c", "#2898bd", "#946f00", "#943d73"];
export function Avatar({ name, size = 24 }: { name: string; size?: number }) {
  const clean = name.replace(/\(.*\)/, "").replace(/^(Dr\.|Mr\.|Ms\.)\s*/, "").trim();
  const parts = clean.split(/[\s.]+/).filter(Boolean);
  const initials = ((parts[0]?.[0] ?? "") + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase();
  const color = AV_COLORS[[...clean].reduce((s, ch) => s + ch.charCodeAt(0), 0) % AV_COLORS.length];
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-white"
      style={{ width: size, height: size, background: color, fontSize: size * 0.42 }}
      title={name}
    >
      {initials}
    </span>
  );
}

/* ---------- Buttons ---------- */

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & { appearance?: "primary" | "default" | "subtle" | "warning"; size?: "sm" | "md" };
export function Button({ appearance = "default", size = "md", className, ...rest }: BtnProps) {
  return (
    <button
      {...rest}
      className={cx(
        "focus-ring inline-flex items-center justify-center gap-1.5 rounded-[3px] font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50",
        size === "sm" ? "h-7 px-2 text-[13px]" : "h-8 px-3 text-[14px]",
        appearance === "primary" && "bg-brand text-white hover:bg-brand-hover",
        appearance === "default" && "bg-[#091e420f] text-ink hover:bg-[#091e4224]",
        appearance === "subtle" && "bg-transparent text-ink-subtle hover:bg-hover",
        appearance === "warning" && "bg-[#f8e6a0] text-ink hover:bg-[#f5cd47]",
        className,
      )}
    />
  );
}

export function Card({ title, actions, children, className, pad = true }: { title?: ReactNode; actions?: ReactNode; children: ReactNode; className?: string; pad?: boolean }) {
  return (
    <section className={cx("rounded-[3px] border border-line bg-white", className)}>
      {(title || actions) && (
        <header className="flex items-center justify-between gap-3 border-b border-line-subtle px-4 py-2.5">
          <h3 className="text-[14px] font-semibold text-ink">{title}</h3>
          {actions}
        </header>
      )}
      <div className={pad ? "p-4" : ""}>{children}</div>
    </section>
  );
}

export function SectionLabel({ children }: { children: ReactNode }) {
  return <div className="mb-1.5 text-[11px] font-bold uppercase tracking-wide text-ink-subtlest">{children}</div>;
}

export function Spinner({ size = 14 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" className="animate-spin" aria-hidden>
      <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeOpacity=".25" strokeWidth="3" />
      <path d="M21 12a9 9 0 0 0-9-9" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}
