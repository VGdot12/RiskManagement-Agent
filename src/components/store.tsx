"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { SCENARIOS, type Scenario } from "@/data/project";
import { REQ_BY_ID } from "@/lib/graph";
import { DEFAULT_SETTINGS } from "@/lib/timeline";
import type {
  AnalysisResult, AnalyzeRequest, Classification, Engine, Interpretation, ModelSettings, StageId, StreamEvent, TraceStep,
} from "@/lib/types";

export type View =
  | { kind: "stage"; stage: StageId }
  | { kind: "trace" }
  | { kind: "timeline" }
  | { kind: "analyses" }
  | { kind: "analysis"; id: string }
  | { kind: "settings" };

export interface ReviewComment {
  id: string;
  reqId: string;
  author: string;
  text: string;
  mode: "comment" | "edit";
  proposedText?: string;
  createdAt: string;
  analysisId?: string;
}

export interface Draft {
  reqId: string;
  mode: "comment" | "edit";
  comment: string;
  proposedText: string;
  author: string;
}

export interface Running {
  input: AnalyzeRequest;
  commentId: string | null;
  trace: TraceStep[];
  interpretation?: Interpretation;
  classifications: Classification[];
  status: "running" | "error";
  error?: string;
  startedAt: number;
}

export type Disposition = "accepted" | "rejected";
export interface ClaudeStatusInfo { liveAvailable: boolean; model: string; loggedIn?: boolean; authMethod?: string; email?: string; subscription?: string; reason?: string }
export type RerunInput = Pick<AnalysisResult, "requirementId" | "mode" | "comment" | "proposedText" | "author">;

interface Persisted {
  comments: Record<string, ReviewComment[]>;
  analyses: AnalysisResult[];
  dispositions: Record<string, Record<string, Disposition>>;
  settings: ModelSettings;
  engine: Engine;
  author: string;
}

const STORAGE_KEY = "traceflow-impact-agent.v1";
const DEFAULT_AUTHOR = "Vaibhav Gurjar (Reviewer)";

const EMPTY: Persisted = {
  comments: {},
  analyses: [],
  dispositions: {},
  settings: DEFAULT_SETTINGS,
  engine: "live",
  author: DEFAULT_AUTHOR,
};

function load(): Persisted {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return EMPTY;
    const p = JSON.parse(raw) as Partial<Persisted>;
    return { ...EMPTY, ...p, settings: { ...DEFAULT_SETTINGS, ...(p.settings ?? {}) } };
  } catch {
    return EMPTY;
  }
}

function save(p: Persisted) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(p));
  } catch {
    /* storage unavailable or full: the session keeps working in memory */
  }
}

interface Store extends Persisted {
  hydrated: boolean;
  view: View;
  selectedReq: string | null;
  draft: Draft | null;
  running: Running | null;
  status: ClaudeStatusInfo | null;
  refreshStatus: () => Promise<void>;
  navigate: (v: View) => void;
  selectReq: (id: string | null) => void;
  openReq: (id: string) => void;
  setDraft: (d: Draft | null) => void;
  loadScenario: (s: Scenario) => void;
  submitDraft: () => Promise<void>;
  rerun: (a: RerunInput, engine: Engine) => Promise<void>;
  setDisposition: (analysisId: string, reqId: string, d: Disposition | null) => void;
  updateSettings: (s: Partial<ModelSettings>) => void;
  setEngine: (e: Engine) => void;
  setAuthor: (a: string) => void;
  resetDemo: () => void;
}

const Ctx = createContext<Store | null>(null);

export function useStore(): Store {
  const s = useContext(Ctx);
  if (!s) throw new Error("StoreProvider missing");
  return s;
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [hydrated, setHydrated] = useState(false);
  const [persisted, setPersisted] = useState<Persisted>(EMPTY);
  const [view, setView] = useState<View>({ kind: "stage", stage: "SYS" });
  const [selectedReq, setSelectedReq] = useState<string | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [running, setRunning] = useState<Running | null>(null);
  const [status, setStatus] = useState<Store["status"]>(null);
  const runningRef = useRef(false);


  const refreshStatus = useCallback(async () => {
    try {
      const r = await fetch("/api/status");
      setStatus(await r.json());
    } catch {
      setStatus({ liveAvailable: false, model: "unknown", reason: "Status check failed" });
    }
  }, []);

  useEffect(() => {
    setPersisted(load());
    setHydrated(true);
    refreshStatus();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (hydrated) save(persisted);
  }, [persisted, hydrated]);

  const patch = useCallback((fn: (p: Persisted) => Persisted) => setPersisted((p) => fn(p)), []);

  const openReq = useCallback((id: string) => {
    const r = REQ_BY_ID[id];
    if (!r) return;
    setView({ kind: "stage", stage: r.stage });
    setSelectedReq(id);
  }, []);

  const execute = useCallback(
    async (input: AnalyzeRequest, commentId: string | null) => {
      if (runningRef.current) return;
      runningRef.current = true;
      setRunning({ input, commentId, trace: [], classifications: [], status: "running", startedAt: Date.now() });
      setView({ kind: "analysis", id: "__running__" });

      const fail = (msg: string) => setRunning((r) => (r ? { ...r, status: "error", error: msg } : r));
      try {
        const res = await fetch("/api/analyze", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(input),
        });
        if (!res.ok || !res.body) {
          const j = await res.json().catch(() => ({ error: res.statusText }));
          fail(j.error ?? "Request failed");
          return;
        }
        const reader = res.body.getReader();
        const dec = new TextDecoder();
        let buf = "";
        for (;;) {
          const { value, done } = await reader.read();
          if (done) break;
          buf += dec.decode(value, { stream: true });
          let nl: number;
          while ((nl = buf.indexOf("\n")) >= 0) {
            const line = buf.slice(0, nl).trim();
            buf = buf.slice(nl + 1);
            if (!line) continue;
            const ev = JSON.parse(line) as StreamEvent;
            if (ev.type === "trace") setRunning((r) => (r ? { ...r, trace: [...r.trace, ev.step] } : r));
            else if (ev.type === "interpretation") setRunning((r) => (r ? { ...r, interpretation: ev.data } : r));
            else if (ev.type === "classifications") setRunning((r) => (r ? { ...r, classifications: ev.data } : r));
            else if (ev.type === "error") fail(ev.message);
            else if (ev.type === "result") {
              const result = ev.data;
              patch((p) => ({
                ...p,
                analyses: [result, ...p.analyses],
                comments: commentId
                  ? {
                      ...p.comments,
                      [input.requirementId]: (p.comments[input.requirementId] ?? []).map((c) =>
                        c.id === commentId ? { ...c, analysisId: result.id } : c,
                      ),
                    }
                  : p.comments,
              }));
              setRunning(null);
              setView({ kind: "analysis", id: result.id });
            }
          }
        }
      } catch (e) {
        fail(e instanceof Error ? e.message : String(e));
      } finally {
        runningRef.current = false;
      }
    },
    [patch],
  );

  const submitDraft = useCallback(async () => {
    if (!draft) return;
    const text = draft.mode === "edit" ? draft.proposedText.trim() : draft.comment.trim();
    if (!text) return;
    const comment: ReviewComment = {
      id: `c-${Date.now().toString(36)}`,
      reqId: draft.reqId,
      author: draft.author || DEFAULT_AUTHOR,
      text: draft.comment.trim(),
      mode: draft.mode,
      proposedText: draft.mode === "edit" ? draft.proposedText.trim() : undefined,
      createdAt: new Date().toISOString(),
    };
    patch((p) => ({ ...p, comments: { ...p.comments, [draft.reqId]: [...(p.comments[draft.reqId] ?? []), comment] } }));
    setDraft(null);
    await execute(
      {
        requirementId: draft.reqId,
        mode: draft.mode,
        comment: comment.text,
        proposedText: comment.proposedText,
        author: comment.author,
        engine: persisted.engine,
        model: persisted.settings,
      },
      comment.id,
    );
  }, [draft, execute, patch, persisted.engine, persisted.settings]);

  const rerun = useCallback(
    (a: RerunInput, engine: Engine) =>
      execute(
        {
          requirementId: a.requirementId, mode: a.mode, comment: a.comment, proposedText: a.proposedText,
          author: a.author, engine, model: persisted.settings,
        },
        null,
      ),
    [execute, persisted.settings],
  );

  const loadScenario = useCallback(
    (s: Scenario) => {
      openReq(s.requirementId);
      const r = REQ_BY_ID[s.requirementId];
      setDraft({
        reqId: s.requirementId,
        mode: s.mode,
        comment: s.comment,
        proposedText: s.mode === "edit" ? s.proposedText ?? r.text : r.text,
        author: s.author,
      });
    },
    [openReq],
  );

  const value = useMemo<Store>(
    () => ({
      ...persisted,
      hydrated,
      view,
      selectedReq,
      draft,
      running,
      status,
      refreshStatus,
      navigate: (v) => {
        setView(v);
        if (v.kind !== "stage") setSelectedReq(null);
      },
      selectReq: setSelectedReq,
      openReq,
      setDraft,
      loadScenario,
      submitDraft,
      rerun,
      setDisposition: (aid, rid, d) =>
        patch((p) => {
          const cur = { ...(p.dispositions[aid] ?? {}) };
          if (d) cur[rid] = d;
          else delete cur[rid];
          return { ...p, dispositions: { ...p.dispositions, [aid]: cur } };
        }),
      updateSettings: (s) => patch((p) => ({ ...p, settings: { ...p.settings, ...s } })),
      setEngine: (e) => patch((p) => ({ ...p, engine: e })),
      setAuthor: (a) => patch((p) => ({ ...p, author: a })),
      resetDemo: () => {
        setPersisted(EMPTY);
        setRunning(null);
        setDraft(null);
        setView({ kind: "stage", stage: "SYS" });
      },
    }),
    [persisted, hydrated, view, selectedReq, draft, running, status, refreshStatus, openReq, loadScenario, submitDraft, rerun, patch],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export { SCENARIOS, DEFAULT_AUTHOR };
