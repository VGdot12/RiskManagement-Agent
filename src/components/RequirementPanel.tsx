"use client";

import { useEffect, useState } from "react";
import { ArrowDownRight, ArrowUpLeft, Bot, ExternalLink, MessageSquarePlus, PencilLine, Send, Sparkles, X } from "lucide-react";
import { LINK_LABEL, PROJECT, SCENARIOS } from "@/data/project";
import { REQ_BY_ID, STAGE_BY_ID, childLinks, fmtDate, parentLinks, statusOf } from "@/lib/graph";
import type { Link } from "@/lib/types";
import { useStore } from "./store";
import { AsilBadge, Avatar, Button, Lozenge, SectionLabel, StageTag, StatusLozenge, cx, teamName, SEV_STYLE } from "./ui";

export function RequirementPanel({ id }: { id: string }) {
  const { selectReq, openReq, settings } = useStore();
  const r = REQ_BY_ID[id];
  const [tab, setTab] = useState<"comments" | "analyses">("comments");
  if (!r) return null;
  const ups = parentLinks(id);
  const downs = childLinks(id);

  return (
    <aside className="fade-in flex w-[560px] shrink-0 flex-col border-l border-line bg-white shadow-[-4px_0_8px_-4px_#091e4214]">
      <div className="flex h-12 shrink-0 items-center justify-between border-b border-line-subtle px-5">
        <div className="flex items-center gap-1.5 text-[14px] text-ink-subtle">
          <span>{PROJECT.key}</span><span>/</span>
          <span className="font-medium text-ink">{r.id}</span>
        </div>
        <button onClick={() => selectReq(null)} className="focus-ring rounded p-1 text-ink-subtle hover:bg-hover" aria-label="Close"><X size={18} /></button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
        <h2 className="text-[20px] font-semibold leading-6 text-ink">{r.title}</h2>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <StatusLozenge status={statusOf(r, settings.asOf)} />
          <AsilBadge asil={r.asil} />
          <StageTag stage={r.stage} short={false} />
        </div>

        <div className="mt-4">
          <SectionLabel>Description</SectionLabel>
          <p className="rounded-[3px] border border-line-subtle bg-sunken px-3 py-2.5 text-[14px] leading-[22px] text-ink">{r.text}</p>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-x-6 gap-y-2.5 rounded-[3px] border border-line-subtle p-3 text-[13px]">
          <Field label="Team">{teamName(r.team)}</Field>
          <Field label="Owner"><span className="flex items-center gap-1.5"><Avatar name={r.owner} size={20} />{r.owner}</span></Field>
          <Field label="Priority">{r.priority}</Field>
          <Field label="Stage">{STAGE_BY_ID[r.stage].name}</Field>
          <Field label="Planned start">{fmtDate(r.start)}</Field>
          <Field label="Planned end">{fmtDate(r.end)}</Field>
        </div>

        <div className="mt-5">
          <SectionLabel>Traceability</SectionLabel>
          <TraceList title="Upstream" icon={<ArrowUpLeft size={14} />} links={ups} side="from" onOpen={openReq} />
          <TraceList title="Downstream" icon={<ArrowDownRight size={14} />} links={downs} side="to" onOpen={openReq} />
        </div>

        <div className="mt-5">
          <div className="mb-3 flex items-center gap-4 border-b border-line">
            {(["comments", "analyses"] as const).map((t) => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={cx("relative pb-2 text-[14px] font-medium", tab === t ? "text-brand" : "text-ink-subtle hover:text-ink")}
              >
                {t === "comments" ? "Review comments" : "Impact analyses"}
                {tab === t && <span className="absolute inset-x-0 -bottom-px h-[2px] bg-brand" />}
              </button>
            ))}
          </div>
          {tab === "comments" ? <Comments reqId={id} /> : <ReqAnalyses reqId={id} />}
        </div>
      </div>
    </aside>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col">
      <span className="text-[12px] text-ink-subtlest">{label}</span>
      <span className="text-ink">{children}</span>
    </div>
  );
}

function TraceList({ title, icon, links, side, onOpen }: { title: string; icon: React.ReactNode; links: Link[]; side: "from" | "to"; onOpen: (id: string) => void }) {
  return (
    <div className="mb-3">
      <div className="mb-1 flex items-center gap-1 text-[12px] font-semibold text-ink-subtle">{icon}{title} ({links.length})</div>
      {links.length === 0 ? (
        <div className="rounded-[3px] border border-dashed border-line px-3 py-2 text-[12px] text-ink-subtlest">No {title.toLowerCase()} links</div>
      ) : (
        <ul className="divide-y divide-line-subtle rounded-[3px] border border-line-subtle">
          {links.map((l) => {
            const o = REQ_BY_ID[side === "from" ? l.from : l.to];
            return (
              <li key={o.id}>
                <button onClick={() => onOpen(o.id)} className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-[13px] hover:bg-sunken">
                  <span className="w-16 shrink-0 font-medium text-brand">{o.id}</span>
                  <span className="min-w-0 flex-1 truncate text-ink">{o.title}</span>
                  <span className="shrink-0 text-[11px] text-ink-subtlest">{side === "from" ? `${LINK_LABEL[l.type]} this` : LINK_LABEL[l.type].replace("derived into", "derives").replace("refined by", "refines").replace("allocated to", "allocates").replace("verified by", "verifies")}</span>
                  <StageTag stage={o.stage} />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function Comments({ reqId }: { reqId: string }) {
  const { comments, analyses, navigate } = useStore();
  const list = comments[reqId] ?? [];
  return (
    <div>
      <Composer reqId={reqId} />
      <ul className="mt-4 space-y-4">
        {[...list].reverse().map((c) => {
          const a = c.analysisId ? analyses.find((x) => x.id === c.analysisId) : undefined;
          return (
            <li key={c.id} className="flex gap-3">
              <Avatar name={c.author} size={32} />
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline gap-2 text-[13px]">
                  <span className="font-semibold text-ink">{c.author}</span>
                  <span className="text-ink-subtlest">{new Date(c.createdAt).toLocaleString()}</span>
                </div>
                {c.mode === "edit" && (
                  <div className="mt-1 rounded-[3px] border border-[#cce0ff] bg-brand-soft px-2.5 py-1.5 text-[13px]">
                    <div className="mb-0.5 text-[11px] font-bold uppercase text-brand-ink">Proposed text</div>
                    {c.proposedText}
                  </div>
                )}
                {c.text && <p className="mt-1 whitespace-pre-wrap text-[14px] text-ink">{c.text}</p>}
                {a && (
                  <button
                    onClick={() => navigate({ kind: "analysis", id: a.id })}
                    className="mt-2 flex items-center gap-2 rounded-[3px] border border-line px-2.5 py-1.5 text-[12px] hover:bg-sunken"
                  >
                    <Bot size={14} className="text-brand" />
                    <span className="font-medium text-ink">{a.id}</span>
                    <Lozenge fg={SEV_STYLE[a.summary.overall].fg} bg={SEV_STYLE[a.summary.overall].bg}>
                      {a.summary.overall === "none" ? "No impact" : `${a.summary.overall} impact`}
                    </Lozenge>
                    {a.metrics && (
                      <span className="text-ink-subtle">
                        {a.metrics.requirementsImpacted} req · {a.metrics.stagesImpacted.length} stages · {a.metrics.teams.length} teams
                      </span>
                    )}
                    <ExternalLink size={12} className="text-ink-subtlest" />
                  </button>
                )}
              </div>
            </li>
          );
        })}
        {list.length === 0 && <li className="text-[13px] text-ink-subtlest">No review comments yet.</li>}
      </ul>
    </div>
  );
}

function Composer({ reqId }: { reqId: string }) {
  const { draft, setDraft, submitDraft, running, author, setAuthor, loadScenario } = useStore();
  const r = REQ_BY_ID[reqId];
  const active = draft?.reqId === reqId ? draft : null;
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    if (draft && draft.reqId === reqId) setFocused(true);
  }, [draft, reqId]);

  const scenarios = SCENARIOS.filter((s) => s.requirementId === reqId);
  const d = active ?? { reqId, mode: "comment" as const, comment: "", proposedText: r.text, author };
  const update = (p: Partial<typeof d>) => setDraft({ ...d, ...p });
  const canSubmit = d.mode === "edit" ? d.proposedText.trim() && d.proposedText.trim() !== r.text : d.comment.trim();

  if (!focused && !active) {
    return (
      <div className="flex gap-3">
        <Avatar name={author} size={32} />
        <button
          onClick={() => setFocused(true)}
          className="h-9 flex-1 rounded-[3px] border border-line px-3 text-left text-[14px] text-ink-subtlest hover:bg-sunken"
        >
          Add a review comment…
        </button>
      </div>
    );
  }

  return (
    <div className="flex gap-3">
      <Avatar name={d.author || author} size={32} />
      <div className="min-w-0 flex-1 rounded-[3px] border-2 border-brand p-2">
        <div className="mb-2 flex items-center gap-1">
          {(["comment", "edit"] as const).map((m) => (
            <button
              key={m}
              onClick={() => update({ mode: m, proposedText: d.proposedText || r.text })}
              className={cx(
                "flex h-7 items-center gap-1 whitespace-nowrap rounded-[3px] px-2 text-[13px] font-medium",
                d.mode === m ? "bg-brand-soft text-brand-ink" : "text-ink-subtle hover:bg-hover",
              )}
            >
              {m === "comment" ? <MessageSquarePlus size={14} /> : <PencilLine size={14} />}
              {m === "comment" ? "Review comment" : "Propose text change"}
            </button>
          ))}
          <input
            value={d.author}
            onChange={(e) => { update({ author: e.target.value }); setAuthor(e.target.value); }}
            className="ml-auto h-7 w-40 min-w-0 rounded-[3px] border border-line px-2 text-[12px] text-ink-subtle outline-none focus:border-brand"
            placeholder="Reviewer name"
            aria-label="Reviewer name"
          />
        </div>
        {d.mode === "edit" && (
          <textarea
            value={d.proposedText}
            onChange={(e) => update({ proposedText: e.target.value })}
            rows={4}
            className="mb-2 w-full resize-y rounded-[3px] border border-[#cce0ff] bg-brand-soft p-2 text-[14px] outline-none focus:border-brand"
            aria-label="Proposed requirement text"
          />
        )}
        <textarea
          autoFocus
          value={d.comment}
          onChange={(e) => update({ comment: e.target.value })}
          rows={d.mode === "edit" ? 2 : 4}
          placeholder={d.mode === "edit" ? "Reason for the change (optional)" : "Write a review comment…"}
          className="w-full resize-y rounded-[3px] p-1 text-[14px] outline-none"
        />
        {scenarios.length > 0 && !d.comment && d.mode === "comment" && (
          <div className="mb-2 flex flex-wrap gap-1.5">
            {scenarios.map((s) => (
              <button key={s.id} onClick={() => loadScenario(s)} className="flex items-center gap-1 rounded-full border border-line px-2 py-0.5 text-[12px] text-ink-subtle hover:bg-hover">
                <Sparkles size={12} /> Demo: {s.label}
              </button>
            ))}
          </div>
        )}
        <div className="flex items-center gap-2 border-t border-line-subtle pt-2">
          <Button appearance="primary" size="sm" disabled={!canSubmit || running?.status === "running"} onClick={() => submitDraft()}>
            <Send size={14} /> Save and submit
          </Button>
          <Button appearance="subtle" size="sm" onClick={() => { setDraft(null); setFocused(false); }}>Cancel</Button>
        </div>
      </div>
    </div>
  );
}

function ReqAnalyses({ reqId }: { reqId: string }) {
  const { analyses, navigate } = useStore();
  const list = analyses.filter((a) => a.requirementId === reqId);
  if (!list.length) return <div className="text-[13px] text-ink-subtlest">No impact analyses for this requirement yet.</div>;
  return (
    <ul className="divide-y divide-line-subtle rounded-[3px] border border-line-subtle">
      {list.map((a) => (
        <li key={a.id}>
          <button onClick={() => navigate({ kind: "analysis", id: a.id })} className="flex w-full items-center gap-3 px-3 py-2 text-left text-[13px] hover:bg-sunken">
            <span className="font-medium text-brand">{a.id}</span>
            <Lozenge fg={SEV_STYLE[a.summary.overall].fg} bg={SEV_STYLE[a.summary.overall].bg}>{a.summary.overall === "none" ? "No impact" : a.summary.overall}</Lozenge>
            <span className="min-w-0 flex-1 truncate text-ink-subtle">{a.comment || a.proposedText}</span>
            <span className="text-[12px] text-ink-subtlest">{new Date(a.createdAt).toLocaleDateString()}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}
