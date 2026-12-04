export type StageId = "CUS" | "SYS" | "SAF" | "HW" | "SW" | "TST";

export type TeamId = "PGM" | "SYS" | "FUSA" | "PE" | "MT" | "SWA" | "SWP" | "VAL" | "ENV";

export type Asil = "QM" | "A" | "B" | "C" | "D";
export type Priority = "High" | "Medium" | "Low";
export type Status = "Done" | "In Progress" | "Not Started";

export type LinkType = "derives" | "refines" | "allocates" | "verifies";

export interface Stage {
  id: StageId;
  name: string;
  short: string;
  description: string;
  order: number;
}

export interface Team {
  id: TeamId;
  name: string;
}

export interface Requirement {
  id: string;
  stage: StageId;
  title: string;
  text: string;
  team: TeamId;
  owner: string;
  asil: Asil;
  priority: Priority;
  start: string; // ISO date
  end: string; // ISO date
}

export interface Link {
  from: string; // parent (upstream)
  to: string; // child (downstream)
  type: LinkType;
}

/* ---------- Agent contract ---------- */

export type CommentCategory =
  | "substantive_change"
  | "clarification"
  | "editorial"
  | "generic"
  | "question";

export type Severity = "high" | "medium" | "low";
export type Verdict = "affected" | "not_affected" | "uncertain";
export type Engine = "live" | "heuristic";

export interface AnalyzeRequest {
  requirementId: string;
  mode: "comment" | "edit";
  comment: string;
  proposedText?: string;
  author: string;
  engine: Engine;
  model?: ModelSettings;
}

export interface ModelSettings {
  severityFactor: Record<Severity, number>;
  maturityFactor: Record<Status, number>;
  maxDepth: number;
  asOf: string;
}

export interface Interpretation {
  category: CommentCategory;
  impliesChange: boolean;
  severity: Severity | "none";
  changeSummary: string;
  proposedRequirementText: string;
  parameters: { name: string; from: string; to: string }[];
  rationale: string;
  upstreamConflicts: { id: string; issue: string }[];
}

export interface Classification {
  id: string;
  verdict: Verdict;
  severity: Severity | "none";
  confidence: number;
  reason: string;
  evidence: string;
  via: string[]; // affected parents it was reached from
  depth: number;
}

export interface ReworkItem {
  id: string;
  stage: StageId;
  team: TeamId;
  severity: Severity;
  status: Status;
  reworkDays: number;
  reworkStart: string;
  reworkEnd: string;
  originalStart: string;
  originalEnd: string;
  newEnd: string;
  slipDays: number;
  isOrigin: boolean;
}

export interface ImpactMetrics {
  stagesImpacted: StageId[];
  requirementsImpacted: number;
  requirementsTraversed: number;
  teams: { team: TeamId; count: number; reworkDays: number; ids: string[] }[];
  totalReworkDays: number;
  criticalPathDays: number;
  maxSlipDays: number;
  maxSlipDriver: string | null;
  stageEnds: { stage: StageId; originalEnd: string; newEnd: string; slipDays: number }[];
  rework: ReworkItem[];
}

export interface ImpactSummary {
  overall: Severity | "none";
  impactSummary: string;
  recommendedActions: string[];
  openQuestions: string[];
}

export interface TraceStep {
  t: number; // ms since start
  kind: "info" | "llm" | "traverse" | "classify" | "compute" | "done" | "error";
  message: string;
}

export interface AnalysisResult {
  id: string;
  createdAt: string;
  requirementId: string;
  mode: "comment" | "edit";
  comment: string;
  proposedText?: string;
  author: string;
  engine: Engine;
  modelName: string;
  durationMs: number;
  interpretation: Interpretation;
  classifications: Classification[];
  metrics: ImpactMetrics | null;
  summary: ImpactSummary;
  trace: TraceStep[];
  settings: ModelSettings;
}

export type StreamEvent =
  | { type: "trace"; step: TraceStep }
  | { type: "interpretation"; data: Interpretation }
  | { type: "classifications"; data: Classification[] }
  | { type: "result"; data: AnalysisResult }
  | { type: "error"; message: string };
