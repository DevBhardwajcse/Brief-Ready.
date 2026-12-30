export type KickoffPillar =
  | 'Pages'
  | 'Features'
  | 'Context'
  | 'Ownership'
  | 'Deadline'
  | 'DefinitionOfDone';

export const KICKOFF_PILLARS: readonly KickoffPillar[] = [
  'Pages',
  'Features',
  'Context',
  'Ownership',
  'Deadline',
  'DefinitionOfDone',
] as const;

export const PILLAR_LABELS: Record<KickoffPillar, string> = {
  Pages: 'Pages',
  Features: 'Features',
  Context: 'Context',
  Ownership: 'Ownership',
  Deadline: 'Deadline',
  DefinitionOfDone: 'Definition of Done',
};

export type SourceMessage = 'initial' | 'followup';
export type MissingSeverity = 'blocking' | 'important';
export type DeliverableStatus = 'Confirmed' | 'Needs Clarification' | 'Blocked on Client';
export type QuestionPriority = 'top5' | 'extended';

export type ProjectType =
  | 'General'
  | 'Web App'
  | 'Marketing Website'
  | 'Mobile App'
  | 'Design / Branding';

export type QuestionTone =
  | 'Direct Agency'
  | 'Friendly Freelancer'
  | 'Formal Enterprise';

export interface ConfirmedRequirement {
  id: string;
  pillar: KickoffPillar;
  statement: string;
  source_quote: string;
  source_message: SourceMessage;
}

export interface UnclearWording {
  id: string;
  source_quote: string;
  risk_reason: string;
  suggested_clarification: string;
}

export interface MissingDecision {
  id: string;
  pillar: KickoffPillar;
  gap_title: string;
  impact: string;
  severity: MissingSeverity;
}

export interface DeliverableItem {
  id: string;
  title: string;
  status: DeliverableStatus;
  definition_of_done: string;
  checked?: boolean;
}

export interface ClientQuestion {
  id: string;
  question: string;
  priority: QuestionPriority;
  linked_pillar: KickoffPillar;
}

export interface AuditResponse {
  project_summary: string;
  confirmed_requirements: ConfirmedRequirement[];
  unclear_wording: UnclearWording[];
  missing_decisions: MissingDecision[];
  refused_assumptions: string[];
  deliverables: DeliverableItem[];
  client_questions: ClientQuestion[];
}

export interface VerifiedRequirement extends ConfirmedRequirement {
  verified: boolean;
  manuallyAdded?: boolean;
  matchStart: number | null;
  matchEnd: number | null;
  matchedSource: SourceMessage | null;
}

export interface VerifiedAmbiguity extends UnclearWording {
  verified: boolean;
  matchStart: number | null;
  matchEnd: number | null;
  matchedSource: SourceMessage | null;
}

export type PillarState = 'confirmed' | 'partial' | 'missing';

export interface PillarStatus {
  pillar: KickoffPillar;
  label: string;
  state: PillarState;
  points: number;
  verifiedCount: number;
  blockingMissingCount: number;
  importantMissingCount: number;
}

export type RiskBand = 'high' | 'partial' | 'ready';

export interface ReadinessResult {
  score: number;
  pillarPoints: number;
  clarityBonus: number;
  band: RiskBand;
  label: string;
  pillars: PillarStatus[];
  confirmedPillarsCount: number;
  verifiedQuotesCount: number;
  totalQuotesCount: number;
  integrityPercent: number;
}

export type PrivacyEntityKind = 'EMAIL' | 'PHONE' | 'URL' | 'AMOUNT' | 'SECRET';

export interface PrivacyMaskEntry {
  token: string;
  kind: PrivacyEntityKind;
  original: string;
}

export interface PrivacyMaskReport {
  scrubbedInitial: string;
  scrubbedFollowUp: string;
  entries: PrivacyMaskEntry[];
  countsByKind: Record<PrivacyEntityKind, number>;
  totalMasked: number;
}

export interface AuditedBriefState {
  projectSummary: string;
  confirmedRequirements: VerifiedRequirement[];
  unclearWording: VerifiedAmbiguity[];
  missingDecisions: MissingDecision[];
  refusedAssumptions: string[];
  deliverables: DeliverableItem[];
  clientQuestions: ClientQuestion[];
  modelUsed?: string;
  latencyMs?: number;
  auditedAt: string;
  deepAuditUsed: boolean;
  sanitizedPayloadPreview?: {
    rawText: string;
    followUpText?: string;
    projectType: ProjectType;
    tone: QuestionTone;
    deepAudit: boolean;
  };
}

export interface ScopeDelta {
  previousScore: number;
  newScore: number;
  delta: number;
  previousConfirmedPillars: number;
  newConfirmedPillars: number;
  pillarsResolved: number;
}

export interface SavedDraft {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  presetId: string | null;
  projectType: ProjectType;
  tone: QuestionTone;
  deepAudit: boolean;
  rawText: string;
  followUpText: string;
  audit: AuditedBriefState | null;
  readinessScore: number | null;
  riskBand: RiskBand | null;
  genericComparisonText: string | null;
  scopeDelta: ScopeDelta | null;
}

export type AppView = 'landing' | 'workspace';
export type MotionTier = 'high' | 'balanced' | 'reduced';
export type WorkspaceTab = 'audit' | 'checklist' | 'questions' | 'compare';
export type LeftPaneMode = 'edit' | 'evidence';
