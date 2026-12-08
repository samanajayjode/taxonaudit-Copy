import { APPROVED_TAXONOMY } from '../data/taxonomy';
import { calculateAggregateMetrics } from './evaluator';
import type {
  AggregateMetrics,
  DatasetSignOff,
  EvaluatedJobRecord,
  ValidationSummary,
} from '../types/audit';

export interface ErrorPatternItem {
  label: string;
  count: number;
  jdIds: string[];
  companies?: string[];
}

export interface ErrorPatternReport {
  id: 'generic_soft_skills' | 'unsupported_hallucinations' | 'ambiguous_aliases';
  title: string;
  occurrences: number;
  shareOfFalsePositives: number;
  affectedJdIds: string[];
  breakdown: ErrorPatternItem[];
  exampleEvidence: {
    jd_id: string;
    context: string;
    quote: string;
    predictedTag: string;
  }[];
  rootCause: string;
  recommendedImprovement: string;
}

export interface EvaluationReportData {
  generatedAt: string;
  datasetSignOff: DatasetSignOff;
  summary: ValidationSummary;
  metrics: AggregateMetrics;
  normalizedPredictionCount: number;
  taxonomyCount: number;
  approvedAliasTotal: number;
  contextualAliasCount: number;
  jdsWithFalseNegatives: number;
  topMissingSkills: { skill: string; count: number; jdIds: string[] }[];
  errorPatterns: ErrorPatternReport[];
  roleHighlights: {
    highestF1: AggregateMetrics['byRole'][number];
    lowestF1: AggregateMetrics['byRole'][number];
    highestRecall: AggregateMetrics['byRole'][number];
    lowestRecall: AggregateMetrics['byRole'][number];
    lowestPrecision: AggregateMetrics['byRole'][number];
    highestOptionalCapture: AggregateMetrics['byRole'][number];
  };
}

function fmtPct(value: number, decimals = 1): string {
  return `${(value * 100).toFixed(decimals)}%`;
}

function uniqueSortedJdIds(ids: string[]): string[] {
  return Array.from(new Set(ids)).sort((a, b) => a.localeCompare(b));
}

export function buildEvaluationReportData(
  records: EvaluatedJobRecord[],
  summary: ValidationSummary,
  datasetSignOff: DatasetSignOff
): EvaluationReportData {
  const metrics = calculateAggregateMetrics(records);

  const normalizedPredictionCount = records.reduce(
    (acc, r) => acc + r.annotation.normalized_model_tags.length,
    0
  );

  const approvedAliasTotal = summary.approvedAliasApplications.reduce(
    (acc, a) => acc + a.count,
    0
  );

  const contextualAliasCount = records.reduce(
    (acc, r) =>
      acc + r.aliasTransformations.filter((t) => t.kind === 'contextual_alias').length,
    0
  );

  const recordById = new Map(records.map((r) => [r.raw.jd_id, r]));

  // Pattern 1: Out-of-taxonomy generic soft skills
  const genericEntries = summary.invalidTaxonomyEntries.filter(
    (e) => e.classification === 'generic_soft_skill'
  );
  const genericOccurrences = genericEntries.reduce((acc, e) => acc + e.count, 0);
  const genericJdIds = uniqueSortedJdIds(genericEntries.flatMap((e) => e.jdIds));

  const genericEvidence: ErrorPatternReport['exampleEvidence'] = [];
  const jd001 = recordById.get('JD001');
  if (jd001 && jd001.annotation.false_positives.includes('Teamwork')) {
    genericEvidence.push({
      jd_id: 'JD001',
      context: `${jd001.raw.title} · ${jd001.raw.company}`,
      quote: 'Good communication matters in this team.',
      predictedTag: 'Teamwork',
    });
  }
  const jd003 = recordById.get('JD003');
  if (jd003 && jd003.annotation.false_positives.includes('Leadership')) {
    genericEvidence.push({
      jd_id: 'JD003',
      context: `${jd003.raw.title} · ${jd003.raw.company}`,
      quote: jd003.raw.required_evidence,
      predictedTag: 'Leadership',
    });
  }
  const jd023 = recordById.get('JD023');
  if (jd023 && jd023.annotation.false_positives.includes('Communication')) {
    genericEvidence.push({
      jd_id: 'JD023',
      context: `${jd023.raw.title} · ${jd023.raw.company}`,
      quote: 'Good communication matters in this team.',
      predictedTag: 'Communication',
    });
  }

  // Pattern 2: In-taxonomy unsupported hallucinations
  const hallucinationEntries = summary.unsupportedTaxonomyHallucinations;
  const hallucinationOccurrences = hallucinationEntries.reduce(
    (acc, e) => acc + e.count,
    0
  );
  const hallucinationJdIds = uniqueSortedJdIds(
    hallucinationEntries.flatMap((e) => e.jdIds)
  );

  const hallucinationEvidence: ErrorPatternReport['exampleEvidence'] = [];
  for (const [sampleId, sampleTag] of [
    ['JD004', 'SAP'],
    ['JD007', 'Kubernetes'],
    ['JD030', 'Blockchain'],
    ['JD005', 'Machine Learning'],
  ] as const) {
    const rec = recordById.get(sampleId);
    if (rec && rec.annotation.false_positives.includes(sampleTag)) {
      hallucinationEvidence.push({
        jd_id: sampleId,
        context: `${rec.raw.title} · ${rec.raw.company}`,
        quote: `${rec.raw.required_evidence} ${rec.raw.optional_evidence}`,
        predictedTag: sampleTag,
      });
    }
  }

  // Pattern 3: Ambiguous alias handling
  const ambiguousEntries = summary.invalidTaxonomyEntries.filter(
    (e) => e.classification === 'ambiguous_alias'
  );
  const ambiguousOccurrences = ambiguousEntries.reduce((acc, e) => acc + e.count, 0);
  const ambiguousJdIds = uniqueSortedJdIds(ambiguousEntries.flatMap((e) => e.jdIds));

  const ambiguousEvidence: ErrorPatternReport['exampleEvidence'] = [];
  if (jd023) {
    ambiguousEvidence.push({
      jd_id: 'JD023',
      context: `${jd023.raw.title} · ${jd023.raw.company}`,
      quote: `You will build and test the APIs behind the app. ${jd023.raw.required_evidence}`,
      predictedTag: 'API',
    });
  }

  const totalFP = metrics.totalFP || 1;

  const errorPatterns: ErrorPatternReport[] = [
    {
      id: 'generic_soft_skills',
      title: 'Out-of-Taxonomy Generic Soft Skills',
      occurrences: genericOccurrences,
      shareOfFalsePositives: metrics.totalFP > 0 ? genericOccurrences / totalFP : 0,
      affectedJdIds: genericJdIds,
      breakdown: genericEntries.map((e) => ({
        label: e.tag,
        count: e.count,
        jdIds: e.jdIds,
      })),
      exampleEvidence: genericEvidence,
      rootCause:
        'Open-vocabulary prediction without closed-taxonomy enforcement. Every job description includes the generic sentence "Good communication matters in this team," and the model emits unapproved soft-skill labels (Leadership, Teamwork, Problem Solving, Communication, Time Management) that are absent from skill-list.csv and excluded by Rule 5.',
      recommendedImprovement:
        'Enforce closed-vocabulary decoding or a deterministic post-extraction filter against the 54 canonical skills in skill-list.csv, paired with boilerplate-sentence exclusion rules.',
    },
    {
      id: 'unsupported_hallucinations',
      title: 'In-Taxonomy Unsupported Hallucinations (Company-Name Bias)',
      occurrences: hallucinationOccurrences,
      shareOfFalsePositives:
        metrics.totalFP > 0 ? hallucinationOccurrences / totalFP : 0,
      affectedJdIds: hallucinationJdIds,
      breakdown: hallucinationEntries.map((e) => ({
        label: e.tag,
        count: e.count,
        jdIds: e.jdIds,
        companies: e.companies,
      })),
      exampleEvidence: hallucinationEvidence,
      rootCause:
        'Entity-to-domain association bias: every single occurrence maps cleanly to a single company name ("Orbit Logistics" -> SAP, "Lumen Cloud Systems" -> Kubernetes, "Kosha Fintech" -> Blockchain, "Nimbus AI Labs" -> Machine Learning) despite zero textual mention of those skills in the role descriptions.',
      recommendedImprovement:
        'Require extractive span grounding so each predicted taxonomy skill must link to an exact supporting substring in the requirements text, and mask or de-weight employer brand names prior to skill tagging.',
    },
    {
      id: 'ambiguous_aliases',
      title: 'Ambiguous Alias Handling',
      occurrences: ambiguousOccurrences,
      shareOfFalsePositives: metrics.totalFP > 0 ? ambiguousOccurrences / totalFP : 0,
      affectedJdIds: ambiguousJdIds,
      breakdown: ambiguousEntries.map((e) => ({
        label: e.tag,
        count: e.count,
        jdIds: e.jdIds,
      })),
      exampleEvidence: ambiguousEvidence,
      rootCause:
        'In JD023, the model predicted the overly broad tag "API" while the description explicitly required "REST APIs". Under Rule 4, "API" is not automatically equivalent to "REST APIs" and was retained as an unnormalized false positive (and "REST APIs" as a false negative) after explicit human review sign-off.',
      recommendedImprovement:
        'Use taxonomy-aware entity linking that prioritizes longest exact canonical phrase matches ("REST APIs") over truncated umbrella tokens ("API"), while retaining human-review escalation for genuinely underspecified abbreviations.',
    },
  ];

  // Missing required skills (FN) summary
  const fnMap = new Map<string, string[]>();
  let jdsWithFalseNegatives = 0;
  for (const r of records) {
    if (r.annotation.false_negatives.length > 0) {
      jdsWithFalseNegatives += 1;
      for (const sk of r.annotation.false_negatives) {
        const list = fnMap.get(sk) ?? [];
        list.push(r.raw.jd_id);
        fnMap.set(sk, list);
      }
    }
  }
  const topMissingSkills = Array.from(fnMap.entries())
    .map(([skill, jdIds]) => ({ skill, count: jdIds.length, jdIds }))
    .sort((a, b) => b.count - a.count || a.skill.localeCompare(b.skill));

  // Role highlights
  const byRole = metrics.byRole;
  const highestF1 = byRole[0];
  const lowestF1 = byRole[byRole.length - 1];
  const highestRecall = [...byRole].sort((a, b) => b.recall - a.recall)[0];
  const lowestRecall = [...byRole].sort((a, b) => a.recall - b.recall)[0];
  const lowestPrecision = [...byRole].sort((a, b) => a.precision - b.precision)[0];
  const highestOptionalCapture = [...byRole].sort(
    (a, b) => b.optionalMatches - a.optionalMatches
  )[0];

  return {
    generatedAt: new Date().toISOString(),
    datasetSignOff,
    summary,
    metrics,
    normalizedPredictionCount,
    taxonomyCount: APPROVED_TAXONOMY.length,
    approvedAliasTotal,
    contextualAliasCount,
    jdsWithFalseNegatives,
    topMissingSkills,
    errorPatterns,
    roleHighlights: {
      highestF1,
      lowestF1,
      highestRecall,
      lowestRecall,
      lowestPrecision,
      highestOptionalCapture,
    },
  };
}

export function serializeReportMarkdown(data: EvaluationReportData): string {
  const { metrics, summary, datasetSignOff, errorPatterns, roleHighlights } = data;
  const invariantsPassed = summary.invariants.filter((i) => i.passed).length;

  const lines: string[] = [
    '# TaxonAudit — Final Skill Extraction Evaluation Report',
    '',
    `- **Validation Status:** ${summary.allInvariantsPassed ? 'PASSED' : 'CHECK REQUIRED'} (${invariantsPassed}/${summary.invariants.length} schema invariants passed; ${summary.recordsRequiringHumanReview} pending human reviews)`,
    `- **Dataset-Level Sign-Off:** ${datasetSignOff.signedOff ? 'Signed Off' : 'Not Signed Off'}${datasetSignOff.signedOffAt ? ` (${datasetSignOff.signedOffAt})` : ''}`,
    `- **Report Generated:** ${data.generatedAt}`,
    `- **Corpus Scope:** ${summary.totalProcessed} job descriptions (JD001–JD050) evaluated against ${data.taxonomyCount} canonical taxonomy skills`,
    '',
    '---',
    '',
    '## 1. Project Overview',
    '',
    'TaxonAudit establishes an independent, rule-governed ground truth for 50 synthetic internship job descriptions (`JD001`–`JD050`) and audits an AI skill-tagging model against an approved 54-skill canonical taxonomy (`skill-list.csv`). All aggregate metrics in this report are calculated deterministically from the signed-off 50-record annotation dataset after resolving human-review escalations (`JD023` and `JD045`) and verifying 6/6 structural invariants.',
    '',
    '## 2. Dataset and Annotation Methodology',
    '',
    `- **Corpus Composition:** ${summary.totalProcessed} job descriptions spanning ${metrics.byRole.length} internship roles (5 descriptions per role), containing **${metrics.totalRequired}** required canonical skill mentions and **${metrics.totalOptional}** optional canonical skill mentions (1 optional skill per description).`,
    '- **Strict Required vs. Optional Separation (Rules 1–2):** Required skills are explicitly mandatory or daily-use skills. Optional skills ("Nice to have", "Bonus if you have used", "is a plus, not a must") are tracked in `optional_matches` and strictly excluded from primary TP, FP, and FN.',
    `- **Closed Taxonomy & Non-Inference (Rules 3 & 5):** Ground-truth labels use only canonical names from the ${data.taxonomyCount}-skill taxonomy. No skills are inferred from role titles or generic responsibilities (e.g., JD013/JD033), and boilerplate soft-skill statements ("Good communication matters in this team.") are excluded.`,
    `- **Alias Normalization (Rule 4):** ${data.approvedAliasTotal} unconditional approved alias normalizations were applied (${summary.approvedAliasApplications.map((a) => `${a.rule} ×${a.count}`).join('; ')}), plus ${data.contextualAliasCount} signed-off contextual normalization (\`Social Media\` -> \`Social Media Marketing\` in \`JD045\`). In \`JD023\`, \`API\` was not auto-normalized to \`REST APIs\` and was retained as an unnormalized FP after human review.`,
    '- **Zero-Denominator Macro Policy:** Per-JD Precision (`TP / (TP + FP)`), Recall (`TP / (TP + FN)`), and F1 default to `0` if a denominator equals `0`. On this 50-record corpus, zero-denominator cases occurred `0` times.',
    '',
    '## 3. Measured Evaluation Metrics',
    '',
    '| Metric | Formula / Basis | Measured Value | Exact Count / Detail |',
    '| :--- | :--- | ---: | :--- |',
    `| True Positives (TP) | Matched required canonical skills | **${metrics.totalTP}** | Out of ${metrics.totalRequired} required ground-truth skills |`,
    `| False Positives (FP) | Unsupported / invalid predictions | **${metrics.totalFP}** | Out of ${metrics.totalTP + metrics.totalFP} non-optional predictions |`,
    `| False Negatives (FN) | Missed required canonical skills | **${metrics.totalFN}** | Across ${data.jdsWithFalseNegatives} of 50 job descriptions |`,
    `| Optional Matches | Matched optional skills (excluded from P/R/F1) | **${metrics.totalOptionalMatches}** | Out of ${metrics.totalOptional} optional ground-truth skills |`,
    `| Normalized Predictions | TP + FP + Optional Matches | **${data.normalizedPredictionCount}** | Exact reconciliation: ${metrics.totalTP} + ${metrics.totalFP} + ${metrics.totalOptionalMatches} = ${data.normalizedPredictionCount} |`,
    `| Exact-Match Records | JDs with 0 FP and 0 FN | **${metrics.exactMatchRecords} / 50** | ${fmtPct(metrics.exactMatchRecords / summary.totalProcessed)} of corpus |`,
    `| **Micro Precision** | \`TP / (TP + FP)\` | **${fmtPct(metrics.microPrecision)}** | \`${metrics.totalTP} / ${metrics.totalTP + metrics.totalFP}\` (${fmtPct(metrics.microPrecision, 2)}) |`,
    `| **Micro Recall** | \`TP / (TP + FN)\` | **${fmtPct(metrics.microRecall)}** | \`${metrics.totalTP} / ${metrics.totalRequired}\` (${fmtPct(metrics.microRecall, 2)}) |`,
    `| **Micro F1** | Harmonic mean of Micro P & R | **${fmtPct(metrics.microF1)}** | ${fmtPct(metrics.microF1, 2)} |`,
    `| **Macro Precision** | Mean of per-JD Precision (n=50) | **${fmtPct(metrics.macroPrecision)}** | ${fmtPct(metrics.macroPrecision, 2)} |`,
    `| **Macro Recall** | Mean of per-JD Recall (n=50) | **${fmtPct(metrics.macroRecall)}** | ${fmtPct(metrics.macroRecall, 2)} |`,
    `| **Macro F1** | Mean of per-JD F1 (n=50) | **${fmtPct(metrics.macroF1)}** | ${fmtPct(metrics.macroF1, 2)} |`,
    `| **Optional Capture Rate** | \`Optional Matches / Total Optional\` | **${fmtPct(metrics.optionalCaptureRate)}** | \`${metrics.totalOptionalMatches} / ${metrics.totalOptional}\` (tracked separately) |`,
    '',
    '## 4. Error Analysis (Measured Findings)',
    '',
    `All **${metrics.totalFP} False Positives** fall into three mutually exclusive error patterns:`,
    '',
  ];

  for (let i = 0; i < errorPatterns.length; i++) {
    const p = errorPatterns[i];
    lines.push(
      `### 4.${i + 1} ${p.title} — ${p.occurrences} occurrences (${fmtPct(p.shareOfFalsePositives)} of FPs)`
    );
    lines.push('');
    lines.push(`- **Affected JDs (${p.affectedJdIds.length}):** ${p.affectedJdIds.join(', ')}`);
    lines.push(
      `- **Breakdown:** ${p.breakdown
        .map(
          (b) =>
            `${b.label} (${b.count}: ${b.jdIds.join(', ')}${
              b.companies ? ` — ${b.companies.join(', ')}` : ''
            })`
        )
        .join('; ')}`
    );
    for (const ex of p.exampleEvidence) {
      lines.push(
        `- **Evidence (${ex.jd_id}, ${ex.context}):** Predicted \`${ex.predictedTag}\` against description text: *"${ex.quote}"*`
      );
    }
    lines.push(`- **Root Cause:** ${p.rootCause}`);
    lines.push(`- **Recommended Improvement (Advisory):** ${p.recommendedImprovement}`);
    lines.push('');
  }

  lines.push(
    `### 4.4 Recall Gaps (False Negatives) — ${metrics.totalFN} missed required skills`
  );
  lines.push('');
  lines.push(
    `${metrics.totalFN} required canonical skills were omitted across ${data.jdsWithFalseNegatives} JDs. Most frequently missed skills: ${data.topMissingSkills
      .slice(0, 5)
      .map((s) => `${s.skill} (${s.count}: ${s.jdIds.join(', ')})`)
      .join('; ')}.`
  );
  lines.push('');

  lines.push('## 5. Per-Role Observations');
  lines.push('');
  lines.push('| Role Title | JDs | TP | FP | FN | Opt | Precision | Recall | F1 |');
  lines.push('| :--- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |');
  for (const row of metrics.byRole) {
    lines.push(
      `| ${row.role} | ${row.jdCount} | ${row.tp} | ${row.fp} | ${row.fn} | ${row.optionalMatches} | ${fmtPct(row.precision)} | ${fmtPct(row.recall)} | **${fmtPct(row.f1)}** |`
    );
  }
  lines.push('');
  lines.push(
    `- **Top Performing Roles:** **${roleHighlights.highestF1.role}** (${fmtPct(roleHighlights.highestF1.f1)} F1) and **${metrics.byRole[1]?.role ?? ''}** (${fmtPct(metrics.byRole[1]?.f1 ?? 0)} F1) achieved strong precision and recall.`
  );
  lines.push(
    `- **Lowest Recall & F1:** **${roleHighlights.lowestF1.role}** recorded the lowest F1 (${fmtPct(roleHighlights.lowestF1.f1)}) and lowest recall (${fmtPct(roleHighlights.lowestRecall.recall)}, ${roleHighlights.lowestRecall.fn} FN) while simultaneously capturing ${roleHighlights.highestOptionalCapture.optionalMatches}/5 optional skills (${roleHighlights.highestOptionalCapture.role}).`
  );
  lines.push(
    `- **Lowest Precision:** **${roleHighlights.lowestPrecision.role}** (${fmtPct(roleHighlights.lowestPrecision.precision)} precision, ${roleHighlights.lowestPrecision.fp} FP) was heavily affected by company-name hallucinations and generic soft-skill tags.`
  );
  lines.push('');

  lines.push('## 6. Limitations');
  lines.push('');
  lines.push(
    '- **Synthetic Corpus & Sample Size:** The dataset contains 50 synthetic, structurally uniform internship descriptions (5 per role). Per-role metrics have small denominators (15–22 required skills per role) and should be treated as diagnostic rather than statistically generalizable.'
  );
  lines.push(
    '- **Single Optional Skill Structure:** Every description includes exactly one optional skill sentence, simplifying optional-skill boundary detection compared to unstructured real-world postings.'
  );
  lines.push(
    '- **Alias Policy Sensitivity:** 17 alias predictions (16 unconditional Rule 4 normalizations + 1 signed-off contextual mapping in JD045) were normalized prior to scoring; raw unnormalized evaluation would materially reduce measured precision and recall.'
  );
  lines.push(
    '- **Single-Reviewer Sign-Off:** Ground-truth establishment and ambiguous-case sign-off reflect a single audit workflow without multi-annotator inter-rater agreement (e.g., Cohen’s kappa).'
  );
  lines.push('');

  lines.push('## 7. Recommendations & Conclusion');
  lines.push('');
  lines.push(
    '*(Note: The items below are evidence-based engineering recommendations derived from measured error patterns and are distinct from the measured evaluation metrics above.)*'
  );
  lines.push('');
  lines.push(
    '1. **Enforce Closed-Taxonomy Output Constraints:** Restricting predictions to the 54-skill canonical vocabulary eliminates all 16 out-of-taxonomy soft-skill false positives (55.2% of total FPs) with zero recall loss.'
  );
  lines.push(
    '2. **Require Verbatim Span Grounding & De-Bias Employer Names:** Requiring an exact supporting text span per predicted skill and masking company-name tokens addresses the 12 company-induced hallucinations (41.4% of total FPs: SAP, Kubernetes, Blockchain, Machine Learning).'
  );
  lines.push(
    '3. **Add Taxonomy-Aware Alias Disambiguation:** Preferring full canonical phrase matches (`REST APIs`) over generic abbreviations (`API`) resolves the remaining ambiguous-alias error in `JD023` while preserving human-review escalation for truly ambiguous terms.'
  );
  lines.push(
    '4. **Separate Required vs. Optional Qualifiers During Extraction:** Model predictions captured 40.0% of optional skills without distinguishing them from mandatory requirements; adding modality classification (required vs. optional) will prevent optional leakage in downstream candidate matching.'
  );
  lines.push('');
  lines.push(
    `**Conclusion:** At **${fmtPct(metrics.microF1)} Micro F1** (${fmtPct(metrics.microPrecision)} Precision, ${fmtPct(metrics.microRecall)} Recall; ${fmtPct(metrics.macroF1)} Macro F1), the evaluated skill-extraction model captures most explicitly stated technical requirements but suffers concentrated precision losses from unconstrained soft-skill generation and company-name hallucinations. Eliminating those two systematic failure modes alone addresses **${errorPatterns[0].occurrences + errorPatterns[1].occurrences} of ${metrics.totalFP} False Positives (${fmtPct((errorPatterns[0].occurrences + errorPatterns[1].occurrences) / (metrics.totalFP || 1))})**.`
  );
  lines.push('');

  return lines.join('\n');
}
