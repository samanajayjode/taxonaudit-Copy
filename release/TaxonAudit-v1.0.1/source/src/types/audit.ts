export interface RawJobDescription {
  jd_id: string;
  title: string;
  company: string;
  description: string;
  raw_model_tags: string[];
  required_skills: string[];
  optional_skills: string[];
  required_evidence: string;
  optional_evidence: string;
  initial_human_review_required: boolean;
  review_reason?: string;
  policy_notes?: string;
  ambiguous_tags?: AmbiguousTagSpec[];
}

export interface AmbiguousTagSpec {
  rawTag: string;
  candidateCanonical: string;
  defaultMapped: boolean;
  ruleReference: string;
  explanation: string;
}

export interface AnnotationRecord {
  jd_id: string;
  required_skills: string[];
  optional_skills: string[];
  normalized_model_tags: string[];
  true_positives: string[];
  false_positives: string[];
  false_negatives: string[];
  optional_matches: string[];
  evidence: string[];
  normalization_notes: string[];
  human_review_required: boolean;
}

export interface AliasTransformation {
  rawTag: string;
  normalizedTag: string;
  kind: 'approved_alias' | 'contextual_alias' | 'unnormalized_ambiguous' | 'reviewer_override';
  note: string;
}

export interface FalsePositiveDetail {
  tag: string;
  category: 'out_of_taxonomy_generic' | 'out_of_taxonomy_ambiguous' | 'in_taxonomy_unsupported';
  reason: string;
}

export interface ReviewDecision {
  resolved: boolean;
  manualFlag: boolean;
  aliasOverrides: Record<string, string | null>;
  reviewerNote: string;
  resolvedAt?: string;
}

export interface DatasetSignOff {
  signedOff: boolean;
  signedOffAt?: string;
  reviewerStatement?: string;
}

export interface EvaluatedJobRecord {
  raw: RawJobDescription;
  annotation: AnnotationRecord;
  aliasTransformations: AliasTransformation[];
  fpDetails: FalsePositiveDetail[];
  decision: ReviewDecision;
  needsReview: boolean;
}

export interface InvariantCheck {
  id: string;
  label: string;
  passed: boolean;
  detail: string;
}

export interface InvalidTaxonomyEntry {
  tag: string;
  count: number;
  jdIds: string[];
  classification: 'generic_soft_skill' | 'ambiguous_alias' | 'other_non_taxonomy';
}

export interface UnsupportedTaxonomyEntry {
  tag: string;
  count: number;
  jdIds: string[];
  companies: string[];
}

export interface AmbiguousAliasSummary {
  jd_id: string;
  rawTag: string;
  currentOutcome: string;
  status: 'pending_review' | 'resolved';
  rationale: string;
}

export interface ValidationSummary {
  totalProcessed: number;
  recordsRequiringHumanReview: number;
  resolvedReviewRecords: number;
  ambiguousAliasDecisions: AmbiguousAliasSummary[];
  approvedAliasApplications: {
    rule: string;
    count: number;
    jdIds: string[];
  }[];
  invalidTaxonomyEntries: InvalidTaxonomyEntry[];
  unsupportedTaxonomyHallucinations: UnsupportedTaxonomyEntry[];
  invariants: InvariantCheck[];
  allInvariantsPassed: boolean;
}

export interface RoleMetricRow {
  role: string;
  jdCount: number;
  tp: number;
  fp: number;
  fn: number;
  optionalMatches: number;
  precision: number;
  recall: number;
  f1: number;
}

export interface AggregateMetrics {
  totalTP: number;
  totalFP: number;
  totalFN: number;
  totalRequired: number;
  totalOptional: number;
  totalOptionalMatches: number;
  microPrecision: number;
  microRecall: number;
  microF1: number;
  macroPrecision: number;
  macroRecall: number;
  macroF1: number;
  optionalCaptureRate: number;
  exactMatchRecords: number;
  fpByCategory: {
    inTaxonomyUnsupported: number;
    outOfTaxonomyGeneric: number;
    outOfTaxonomyAmbiguous: number;
  };
  byRole: RoleMetricRow[];
}

export type WorkspaceView = 'audit' | 'review' | 'validation' | 'metrics' | 'report';
export type AuditFilter = 'all' | 'review' | 'aliases' | 'errors' | 'optional' | 'perfect';
