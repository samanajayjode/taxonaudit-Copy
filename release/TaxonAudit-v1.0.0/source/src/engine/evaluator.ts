import { JOB_DESCRIPTIONS_DATASET } from '../data/dataset';
import {
  APPROVED_ALIAS_MAP,
  APPROVED_TAXONOMY_SET,
  GENERIC_SOFT_SKILLS,
} from '../data/taxonomy';
import type {
  AggregateMetrics,
  AliasTransformation,
  AmbiguousAliasSummary,
  AnnotationRecord,
  DatasetSignOff,
  EvaluatedJobRecord,
  FalsePositiveDetail,
  InvalidTaxonomyEntry,
  InvariantCheck,
  RawJobDescription,
  ReviewDecision,
  RoleMetricRow,
  UnsupportedTaxonomyEntry,
  ValidationSummary,
} from '../types/audit';

export function getDefaultDecision(): ReviewDecision {
  return {
    resolved: false,
    manualFlag: false,
    aliasOverrides: {},
    reviewerNote: '',
  };
}

export function evaluateRecord(
  raw: RawJobDescription,
  decisionInput?: ReviewDecision
): EvaluatedJobRecord {
  const decision: ReviewDecision = decisionInput
    ? {
        resolved: decisionInput.resolved,
        manualFlag: decisionInput.manualFlag,
        aliasOverrides: { ...decisionInput.aliasOverrides },
        reviewerNote: decisionInput.reviewerNote,
        resolvedAt: decisionInput.resolvedAt,
      }
    : getDefaultDecision();

  const needsReview =
    (raw.initial_human_review_required || decision.manualFlag) && !decision.resolved;
  const isSignedOff =
    (raw.initial_human_review_required || decision.manualFlag) && decision.resolved;

  const aliasTransformations: AliasTransformation[] = [];
  const normalizationNotes: string[] = [];
  const normalizedTagsOrdered: string[] = [];
  const seenNormalized = new Set<string>();

  const ambiguousLookup = new Map(
    (raw.ambiguous_tags ?? []).map((spec) => [spec.rawTag, spec])
  );

  for (const rawTag of raw.raw_model_tags) {
    let finalTag = rawTag;

    const hasOverride = Object.prototype.hasOwnProperty.call(
      decision.aliasOverrides,
      rawTag
    );

    if (hasOverride) {
      const overrideVal = decision.aliasOverrides[rawTag];
      const spec = ambiguousLookup.get(rawTag);
      if (overrideVal && overrideVal !== rawTag) {
        finalTag = overrideVal;
        const isContextualDefault =
          spec && spec.defaultMapped && spec.candidateCanonical === finalTag;
        const note = isSignedOff
          ? isContextualDefault
            ? `Signed-off contextual alias (Rule 4): "${rawTag}" -> "${finalTag}" confirmed based on explicit job context.`
            : `Signed-off reviewer override: normalized "${rawTag}" -> "${finalTag}".`
          : isContextualDefault
          ? `Contextual alias normalization (Rule 4): "${rawTag}" -> "${finalTag}" based on explicit job context. Pending human review sign-off.`
          : `Staged reviewer override: normalizing "${rawTag}" -> "${finalTag}". Pending human review sign-off.`;
        aliasTransformations.push({
          rawTag,
          normalizedTag: finalTag,
          kind: isContextualDefault ? 'contextual_alias' : 'reviewer_override',
          note,
        });
        normalizationNotes.push(note);
      } else {
        finalTag = rawTag;
        const candidateSuffix = spec
          ? ` rather than mapping to "${spec.candidateCanonical}"`
          : '';
        const note = isSignedOff
          ? `Signed-off reviewer decision (Rule 4): kept "${rawTag}" unnormalized${candidateSuffix} (classified as False Positive).`
          : `Ambiguous alias not auto-normalized (Rule 4): "${rawTag}" kept unnormalized${candidateSuffix} (classified as False Positive). Pending human review sign-off.`;
        aliasTransformations.push({
          rawTag,
          normalizedTag: rawTag,
          kind: 'unnormalized_ambiguous',
          note,
        });
        normalizationNotes.push(note);
      }
    } else if (APPROVED_ALIAS_MAP[rawTag]) {
      const mapping = APPROVED_ALIAS_MAP[rawTag];
      finalTag = mapping.canonical;
      aliasTransformations.push({
        rawTag,
        normalizedTag: finalTag,
        kind: 'approved_alias',
        note: mapping.rationale,
      });
      normalizationNotes.push(mapping.rationale);
    } else if (ambiguousLookup.has(rawTag)) {
      const spec = ambiguousLookup.get(rawTag)!;
      if (spec.defaultMapped) {
        finalTag = spec.candidateCanonical;
        const note = isSignedOff
          ? `Signed-off contextual alias (Rule 4): "${rawTag}" -> "${finalTag}" confirmed based on explicit marketing campaign context.`
          : `Contextual alias normalization (Rule 4): "${rawTag}" -> "${finalTag}". ${spec.explanation}`;
        aliasTransformations.push({
          rawTag,
          normalizedTag: finalTag,
          kind: 'contextual_alias',
          note,
        });
        normalizationNotes.push(note);
      } else {
        finalTag = rawTag;
        const note = isSignedOff
          ? `Signed-off reviewer decision (Rule 4): "${rawTag}" kept unnormalized rather than mapped to "${spec.candidateCanonical}" (counted as False Positive; "${spec.candidateCanonical}" counted as False Negative).`
          : `Ambiguous alias not auto-normalized (Rule 4): "${rawTag}" kept as-is rather than mapped to "${spec.candidateCanonical}". ${spec.explanation}`;
        aliasTransformations.push({
          rawTag,
          normalizedTag: rawTag,
          kind: 'unnormalized_ambiguous',
          note,
        });
        normalizationNotes.push(note);
      }
    }

    if (!seenNormalized.has(finalTag)) {
      seenNormalized.add(finalTag);
      normalizedTagsOrdered.push(finalTag);
    }
  }

  const requiredSet = new Set(raw.required_skills);
  const optionalSet = new Set(raw.optional_skills);

  const truePositives: string[] = [];
  const falsePositives: string[] = [];
  const optionalMatches: string[] = [];
  const fpDetails: FalsePositiveDetail[] = [];

  for (const tag of normalizedTagsOrdered) {
    if (requiredSet.has(tag)) {
      truePositives.push(tag);
    } else if (optionalSet.has(tag)) {
      // Strictly tracked separately; excluded from TP, FP, FN
      optionalMatches.push(tag);
    } else {
      falsePositives.push(tag);
      if (APPROVED_TAXONOMY_SET.has(tag)) {
        fpDetails.push({
          tag,
          category: 'in_taxonomy_unsupported',
          reason: `Valid taxonomy skill, but unsupported by the ${raw.company} job description.`,
        });
      } else if (GENERIC_SOFT_SKILLS.has(tag)) {
        fpDetails.push({
          tag,
          category: 'out_of_taxonomy_generic',
          reason:
            'Generic soft-skill statement excluded under Rule 5 and absent from skill-list.csv.',
        });
      } else {
        fpDetails.push({
          tag,
          category: 'out_of_taxonomy_ambiguous',
          reason: isSignedOff
            ? 'Outside approved taxonomy; confirmed unnormalized under Rule 4 by reviewer sign-off.'
            : 'Outside approved taxonomy; not auto-normalized under Rule 4 pending human review sign-off.',
        });
      }
    }
  }

  const tpSet = new Set(truePositives);
  const falseNegatives = raw.required_skills.filter((skill) => !tpSet.has(skill));

  const annotation: AnnotationRecord = {
    jd_id: raw.jd_id,
    required_skills: [...raw.required_skills],
    optional_skills: [...raw.optional_skills],
    normalized_model_tags: normalizedTagsOrdered,
    true_positives: truePositives,
    false_positives: falsePositives,
    false_negatives: falseNegatives,
    optional_matches: optionalMatches,
    evidence: [raw.required_evidence, raw.optional_evidence],
    normalization_notes: normalizationNotes,
    human_review_required: needsReview,
  };

  return {
    raw,
    annotation,
    aliasTransformations,
    fpDetails,
    decision,
    needsReview,
  };
}

export function evaluateAllRecords(
  decisions: Record<string, ReviewDecision>
): EvaluatedJobRecord[] {
  return JOB_DESCRIPTIONS_DATASET.map((raw) =>
    evaluateRecord(raw, decisions[raw.jd_id])
  );
}

export function buildValidationSummary(
  records: EvaluatedJobRecord[]
): ValidationSummary {
  const totalProcessed = records.length;
  const recordsRequiringHumanReview = records.filter((r) => r.needsReview).length;
  const resolvedReviewRecords = records.filter(
    (r) => (r.raw.initial_human_review_required || r.decision.manualFlag) && r.decision.resolved
  ).length;

  // Approved alias counts
  const approvedMap = new Map<string, string[]>();
  const ambiguousAliasDecisions: AmbiguousAliasSummary[] = [];

  // Taxonomy & hallucination tracking
  const invalidMap = new Map<
    string,
    { jdIds: string[]; classification: InvalidTaxonomyEntry['classification'] }
  >();
  const unsupportedMap = new Map<
    string,
    { jdIds: string[]; companies: Set<string> }
  >();

  let taxonomyValid = true;
  let evidenceValid = true;
  let mutualExclusivityValid = true;
  let noDoubleCountingValid = true;
  let optionalSeparatedValid = true;

  for (const rec of records) {
    const ann = rec.annotation;

    // Invariant: all required & optional skills in approved taxonomy
    for (const sk of [...ann.required_skills, ...ann.optional_skills]) {
      if (!APPROVED_TAXONOMY_SET.has(sk)) {
        taxonomyValid = false;
      }
    }

    // Invariant: exact evidence quotes
    for (const quote of ann.evidence) {
      if (!rec.raw.description.includes(quote)) {
        evidenceValid = false;
      }
    }

    // Invariant: mutual exclusivity between TP, FP, FN, Optional Matches
    const buckets = [
      ann.true_positives,
      ann.false_positives,
      ann.false_negatives,
      ann.optional_matches,
    ];
    const seenAcrossBuckets = new Set<string>();
    for (const bucket of buckets) {
      const uniqueBucket = new Set(bucket);
      if (uniqueBucket.size !== bucket.length) {
        noDoubleCountingValid = false;
      }
      for (const item of bucket) {
        if (seenAcrossBuckets.has(item)) {
          mutualExclusivityValid = false;
        }
        seenAcrossBuckets.add(item);
      }
    }

    // Invariant: TP + FN must partition required_skills exactly
    if (
      ann.true_positives.length + ann.false_negatives.length !==
      ann.required_skills.length
    ) {
      noDoubleCountingValid = false;
    }

    // Invariant: no optional skill appears in TP, FP, or FN
    const optSet = new Set(ann.optional_skills);
    for (const item of [
      ...ann.true_positives,
      ...ann.false_positives,
      ...ann.false_negatives,
    ]) {
      if (optSet.has(item)) {
        optionalSeparatedValid = false;
      }
    }

    // Alias summaries
    for (const tr of rec.aliasTransformations) {
      if (tr.kind === 'approved_alias') {
        const key = `${tr.rawTag} -> ${tr.normalizedTag}`;
        const list = approvedMap.get(key) ?? [];
        list.push(rec.raw.jd_id);
        approvedMap.set(key, list);
      } else {
        ambiguousAliasDecisions.push({
          jd_id: rec.raw.jd_id,
          rawTag: tr.rawTag,
          currentOutcome:
            tr.rawTag === tr.normalizedTag
              ? `Kept as "${tr.rawTag}" (FP)`
              : `Mapped to "${tr.normalizedTag}"`,
          status: rec.needsReview ? 'pending_review' : 'resolved',
          rationale: tr.note,
        });
      }
    }

    // False positive taxonomy auditing
    for (const fp of rec.fpDetails) {
      if (fp.category === 'in_taxonomy_unsupported') {
        const existing = unsupportedMap.get(fp.tag) ?? {
          jdIds: [],
          companies: new Set<string>(),
        };
        existing.jdIds.push(rec.raw.jd_id);
        existing.companies.add(rec.raw.company);
        unsupportedMap.set(fp.tag, existing);
      } else {
        const classification: InvalidTaxonomyEntry['classification'] =
          fp.category === 'out_of_taxonomy_generic'
            ? 'generic_soft_skill'
            : 'ambiguous_alias';
        const existing = invalidMap.get(fp.tag) ?? {
          jdIds: [],
          classification,
        };
        existing.jdIds.push(rec.raw.jd_id);
        invalidMap.set(fp.tag, existing);
      }
    }
  }

  // Order preservation check
  const orderValid =
    totalProcessed === 50 &&
    records.every(
      (r, idx) => r.annotation.jd_id === `JD${String(idx + 1).padStart(3, '0')}`
    );

  const invariants: InvariantCheck[] = [
    {
      id: 'count_order',
      label: 'All 50 records processed in original jd_id order',
      passed: orderValid,
      detail: `${totalProcessed}/50 records verified (JD001 through JD050).`,
    },
    {
      id: 'taxonomy_compliance',
      label: 'Every required and optional skill belongs to skill-list.csv',
      passed: taxonomyValid,
      detail: `Checked against all ${APPROVED_TAXONOMY_SET.size} canonical taxonomy entries.`,
    },
    {
      id: 'evidence_verbatim',
      label: 'Every evidence quotation is an exact verbatim substring',
      passed: evidenceValid,
      detail: 'Zero paraphrased or invented evidence strings across 100 quotations.',
    },
    {
      id: 'mutual_exclusivity',
      label: 'TP, FP, FN, and Optional Matches are mutually exclusive',
      passed: mutualExclusivityValid,
      detail: 'No predicted or ground-truth skill appears in more than one evaluation bucket.',
    },
    {
      id: 'no_double_counting',
      label: 'No required skill is counted twice (TP + FN = Required)',
      passed: noDoubleCountingValid,
      detail: 'Exact partition verified for every job description.',
    },
    {
      id: 'optional_isolation',
      label: 'Optional skills strictly excluded from primary TP, FP, and FN',
      passed: optionalSeparatedValid,
      detail: 'All optional matches isolated in optional_matches array.',
    },
  ];

  const approvedAliasApplications = Array.from(approvedMap.entries())
    .map(([rule, jdIds]) => ({ rule, count: jdIds.length, jdIds }))
    .sort((a, b) => b.count - a.count);

  const invalidTaxonomyEntries: InvalidTaxonomyEntry[] = Array.from(
    invalidMap.entries()
  )
    .map(([tag, info]) => ({
      tag,
      count: info.jdIds.length,
      jdIds: info.jdIds,
      classification: info.classification,
    }))
    .sort((a, b) => b.count - a.count);

  const unsupportedTaxonomyHallucinations: UnsupportedTaxonomyEntry[] = Array.from(
    unsupportedMap.entries()
  )
    .map(([tag, info]) => ({
      tag,
      count: info.jdIds.length,
      jdIds: info.jdIds,
      companies: Array.from(info.companies),
    }))
    .sort((a, b) => b.count - a.count);

  return {
    totalProcessed,
    recordsRequiringHumanReview,
    resolvedReviewRecords,
    ambiguousAliasDecisions,
    approvedAliasApplications,
    invalidTaxonomyEntries,
    unsupportedTaxonomyHallucinations,
    invariants,
    allInvariantsPassed: invariants.every((c) => c.passed),
  };
}

export function calculateAggregateMetrics(
  records: EvaluatedJobRecord[]
): AggregateMetrics {
  let totalTP = 0;
  let totalFP = 0;
  let totalFN = 0;
  let totalRequired = 0;
  let totalOptional = 0;
  let totalOptionalMatches = 0;
  let exactMatchRecords = 0;

  let macroPrecisionSum = 0;
  let macroRecallSum = 0;
  let macroF1Sum = 0;

  let inTaxonomyUnsupported = 0;
  let outOfTaxonomyGeneric = 0;
  let outOfTaxonomyAmbiguous = 0;

  const roleMap = new Map<
    string,
    {
      jdCount: number;
      tp: number;
      fp: number;
      fn: number;
      optionalMatches: number;
    }
  >();

  for (const rec of records) {
    const tp = rec.annotation.true_positives.length;
    const fp = rec.annotation.false_positives.length;
    const fn = rec.annotation.false_negatives.length;
    const req = rec.annotation.required_skills.length;
    const opt = rec.annotation.optional_skills.length;
    const optMatch = rec.annotation.optional_matches.length;

    totalTP += tp;
    totalFP += fp;
    totalFN += fn;
    totalRequired += req;
    totalOptional += opt;
    totalOptionalMatches += optMatch;

    if (fp === 0 && fn === 0) {
      exactMatchRecords += 1;
    }

    const p = tp + fp > 0 ? tp / (tp + fp) : 0;
    const r = tp + fn > 0 ? tp / (tp + fn) : 0;
    const f1 = p + r > 0 ? (2 * p * r) / (p + r) : 0;

    macroPrecisionSum += p;
    macroRecallSum += r;
    macroF1Sum += f1;

    for (const detail of rec.fpDetails) {
      if (detail.category === 'in_taxonomy_unsupported') {
        inTaxonomyUnsupported += 1;
      } else if (detail.category === 'out_of_taxonomy_generic') {
        outOfTaxonomyGeneric += 1;
      } else {
        outOfTaxonomyAmbiguous += 1;
      }
    }

    const roleEntry = roleMap.get(rec.raw.title) ?? {
      jdCount: 0,
      tp: 0,
      fp: 0,
      fn: 0,
      optionalMatches: 0,
    };
    roleEntry.jdCount += 1;
    roleEntry.tp += tp;
    roleEntry.fp += fp;
    roleEntry.fn += fn;
    roleEntry.optionalMatches += optMatch;
    roleMap.set(rec.raw.title, roleEntry);
  }

  const microPrecision = totalTP + totalFP > 0 ? totalTP / (totalTP + totalFP) : 0;
  const microRecall = totalTP + totalFN > 0 ? totalTP / (totalTP + totalFN) : 0;
  const microF1 =
    microPrecision + microRecall > 0
      ? (2 * microPrecision * microRecall) / (microPrecision + microRecall)
      : 0;

  const n = records.length || 1;
  const macroPrecision = macroPrecisionSum / n;
  const macroRecall = macroRecallSum / n;
  const macroF1 = macroF1Sum / n;
  const optionalCaptureRate =
    totalOptional > 0 ? totalOptionalMatches / totalOptional : 0;

  const byRole: RoleMetricRow[] = Array.from(roleMap.entries())
    .map(([role, stats]) => {
      const precision = stats.tp + stats.fp > 0 ? stats.tp / (stats.tp + stats.fp) : 0;
      const recall = stats.tp + stats.fn > 0 ? stats.tp / (stats.tp + stats.fn) : 0;
      const f1 =
        precision + recall > 0 ? (2 * precision * recall) / (precision + recall) : 0;
      return {
        role,
        jdCount: stats.jdCount,
        tp: stats.tp,
        fp: stats.fp,
        fn: stats.fn,
        optionalMatches: stats.optionalMatches,
        precision,
        recall,
        f1,
      };
    })
    .sort((a, b) => b.f1 - a.f1);

  return {
    totalTP,
    totalFP,
    totalFN,
    totalRequired,
    totalOptional,
    totalOptionalMatches,
    microPrecision,
    microRecall,
    microF1,
    macroPrecision,
    macroRecall,
    macroF1,
    optionalCaptureRate,
    exactMatchRecords,
    fpByCategory: {
      inTaxonomyUnsupported,
      outOfTaxonomyGeneric,
      outOfTaxonomyAmbiguous,
    },
    byRole,
  };
}

export function isReadyForDatasetSignOff(summary: ValidationSummary): boolean {
  return (
    summary.totalProcessed === 50 &&
    summary.recordsRequiringHumanReview === 0 &&
    summary.allInvariantsPassed
  );
}

export function isMetricsGateUnlocked(
  summary: ValidationSummary,
  signOff: DatasetSignOff
): boolean {
  return isReadyForDatasetSignOff(summary) && signOff.signedOff === true;
}

export function serializeAnnotationsJson(records: EvaluatedJobRecord[]): string {
  const payload = {
    annotations: records.map((r) => r.annotation),
  };
  return JSON.stringify(payload, null, 2);
}
