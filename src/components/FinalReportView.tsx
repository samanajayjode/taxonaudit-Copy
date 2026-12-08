import { useMemo, useState } from 'react';
import { Check, CheckCircle2, Copy, Download, Lock } from 'lucide-react';
import { isMetricsGateUnlocked, isReadyForDatasetSignOff } from '../engine/evaluator';
import {
  buildEvaluationReportData,
  serializeReportMarkdown,
} from '../engine/reportGenerator';
import type {
  DatasetSignOff,
  EvaluatedJobRecord,
  ValidationSummary,
} from '../types/audit';

interface FinalReportViewProps {
  records: EvaluatedJobRecord[];
  summary: ValidationSummary;
  datasetSignOff: DatasetSignOff;
  onInspectJd: (jdId: string) => void;
  onNavigateToMetrics: () => void;
  onNavigateToReview: () => void;
  onNotify: (message: string) => void;
}

function fmtPct(value: number, decimals = 1): string {
  return `${(value * 100).toFixed(decimals)}%`;
}

function fmtTimestamp(iso?: string): string {
  if (!iso) return 'Not recorded';
  try {
    return new Date(iso).toLocaleString(undefined, {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
  } catch {
    return iso;
  }
}

export function FinalReportView({
  records,
  summary,
  datasetSignOff,
  onInspectJd,
  onNavigateToMetrics,
  onNavigateToReview,
  onNotify,
}: FinalReportViewProps) {
  const [copiedLocal, setCopiedLocal] = useState(false);

  const readyForSignOff = isReadyForDatasetSignOff(summary);
  const canViewReport = isMetricsGateUnlocked(summary, datasetSignOff);

  const reportData = useMemo(
    () =>
      canViewReport
        ? buildEvaluationReportData(records, summary, datasetSignOff)
        : null,
    [canViewReport, records, summary, datasetSignOff]
  );

  const handleDownloadMarkdown = () => {
    if (!reportData) return;
    const md = serializeReportMarkdown(reportData);
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'taxonaudit-final-evaluation-report.md';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    onNotify('Downloaded taxonaudit-final-evaluation-report.md');
  };

  const handleCopyMarkdown = () => {
    if (!reportData) return;
    const md = serializeReportMarkdown(reportData);
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(md).then(
        () => {
          setCopiedLocal(true);
          onNotify('Copied Final Evaluation Report (Markdown) to clipboard.');
          window.setTimeout(() => setCopiedLocal(false), 1800);
        },
        () => onNotify('Clipboard write unavailable in this context.')
      );
    }
  };

  if (!canViewReport || !reportData) {
    return (
      <div className="flex-1 overflow-y-auto bg-[#FFFFFF]">
        <div className="max-w-3xl mx-auto px-6 lg:px-10 py-14">
          <div className="border border-[#E5E7EB] rounded-md p-8 lg:p-10 bg-[#F8F8F7] space-y-6">
            <div className="w-10 h-10 rounded-md border border-[#E5E7EB] bg-[#FFFFFF] flex items-center justify-center">
              <Lock className="w-5 h-5 text-[#111827]" aria-hidden="true" />
            </div>

            <div className="space-y-2">
              <div
                className={`text-xs font-medium ${
                  readyForSignOff ? 'text-[#1D4ED8]' : 'text-[#B45309]'
                }`}
              >
                {readyForSignOff
                  ? 'Prerequisites Met · Awaiting Dataset-Level Sign-Off'
                  : 'Review Gate Active · Final Report Withheld'}
              </div>
              <h2 className="text-2xl font-semibold tracking-tight text-[#111827]">
                Final Evaluation Report requires dataset sign-off
              </h2>
              <p className="text-sm text-[#52525B] leading-relaxed max-w-xl">
                Because the Final Evaluation Report publishes aggregate Precision, Recall,
                and F1 metrics, it remains locked under the same review gate until all
                flagged records are reviewed, 6/6 invariants pass, and dataset-level
                sign-off is recorded.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {readyForSignOff ? (
                <button
                  type="button"
                  onClick={onNavigateToMetrics}
                  className="px-4 py-2.5 text-xs font-medium text-[#FFFFFF] bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Complete Dataset Sign-Off
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onNavigateToReview}
                  className="px-4 py-2.5 text-xs font-medium text-[#FFFFFF] bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Open Human Review Queue ({summary.recordsRequiringHumanReview}{' '}
                  remaining)
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  const { metrics, errorPatterns, roleHighlights } = reportData;
  const invariantsPassed = summary.invariants.filter((i) => i.passed).length;

  return (
    <div className="flex-1 overflow-y-auto bg-[#FFFFFF]">
      <article className="max-w-5xl mx-auto px-6 lg:px-10 py-8 space-y-10">
        {/* Report Masthead */}
        <header className="pb-6 border-b border-[#E5E7EB] flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#52525B]">
              <span className="inline-flex items-center gap-1.5 font-medium text-[#15803D]">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>
                  {invariantsPassed}/{summary.invariants.length} Invariants Passed
                </span>
              </span>
              <span aria-hidden="true">·</span>
              <span>Dataset Signed Off</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                {fmtTimestamp(datasetSignOff.signedOffAt)}
              </span>
            </div>

            <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#111827]">
              Final Skill Extraction Evaluation Report
            </h2>

            <p className="text-sm text-[#52525B] max-w-2xl leading-relaxed">
              Reproducible audit report computed directly from the 50 signed-off job
              description annotations (JD001–JD050) against the 54-skill canonical
              taxonomy.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleCopyMarkdown}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#111827] bg-[#F8F8F7] hover:bg-[#F3F3F1] border border-[#E5E7EB] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copiedLocal ? (
                <Check className="w-3.5 h-3.5 text-[#15803D]" aria-hidden="true" />
              ) : (
                <Copy className="w-3.5 h-3.5 text-[#52525B]" aria-hidden="true" />
              )}
              <span>{copiedLocal ? 'Copied Markdown' : 'Copy Markdown'}</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadMarkdown}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-[#FFFFFF] bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Download Report (.md)</span>
            </button>
          </div>
        </header>

        {/* 01. Project Overview */}
        <section className="space-y-3">
          <h3 className="text-base font-semibold text-[#111827]">
            01. Project Overview
          </h3>
          <p className="text-sm text-[#111827] leading-[1.7] max-w-[78ch]">
            TaxonAudit independently establishes rule-governed ground-truth skill labels
            for 50 synthetic internship job descriptions (JD001–JD050) and evaluates an AI
            skill-tagging model against an approved 54-skill canonical taxonomy
            (skill-list.csv). Every figure below is deterministically derived from the
            audited 50-record annotation dataset after human-review sign-off of all
            flagged ambiguous records (JD023 and JD045) and explicit dataset-level
            attestation.
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-4 border border-[#E5E7EB] rounded-md divide-y sm:divide-y-0 sm:divide-x divide-[#E5E7EB] bg-[#F8F8F7] text-xs">
            <div className="p-3.5">
              <div className="text-[#52525B]">Validation Status</div>
              <div className="font-medium text-[#15803D] mt-1">
                {summary.allInvariantsPassed ? 'Passed (6/6)' : 'Check Required'}
              </div>
            </div>
            <div className="p-3.5">
              <div className="text-[#52525B]">Human Reviews</div>
              <div className="font-mono tabular-nums font-medium text-[#111827] mt-1">
                {summary.resolvedReviewRecords} signed off · 0 pending
              </div>
            </div>
            <div className="p-3.5">
              <div className="text-[#52525B]">Dataset Sign-Off</div>
              <div className="font-mono tabular-nums font-medium text-[#111827] mt-1 truncate">
                {fmtTimestamp(datasetSignOff.signedOffAt)}
              </div>
            </div>
            <div className="p-3.5">
              <div className="text-[#52525B]">Corpus & Taxonomy</div>
              <div className="font-mono tabular-nums font-medium text-[#111827] mt-1">
                {summary.totalProcessed} JDs · {reportData.taxonomyCount} skills
              </div>
            </div>
          </div>
        </section>

        {/* 02. Dataset & Annotation Methodology */}
        <section className="space-y-3 pt-6 border-t border-[#E5E7EB]">
          <h3 className="text-base font-semibold text-[#111827]">
            02. Dataset & Annotation Methodology
          </h3>
          <dl className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm leading-relaxed">
            <div className="space-y-1">
              <dt className="font-medium text-[#111827]">
                Required vs. Optional Separation (Rules 1 & 2)
              </dt>
              <dd className="text-[#52525B]">
                Only explicitly mandatory or daily-use skills count as ground-truth
                required skills ({metrics.totalRequired} total). Optional qualifiers
                (&ldquo;Nice to have&rdquo;, &ldquo;Bonus if you have used&rdquo;,
                &ldquo;is a plus, not a must&rdquo;) are annotated separately (
                {metrics.totalOptional} total, 1 per JD) and excluded from primary TP, FP,
                and FN counts.
              </dd>
            </div>
            <div className="space-y-1">
              <dt className="font-medium text-[#111827]">
                Closed Taxonomy & Non-Inference (Rules 3 & 5)
              </dt>
              <dd className="text-[#52525B]">
                Ground truth uses exclusively canonical entries from skill-list.csv (54
                skills). Skills are never inferred from job titles or general
                responsibilities (e.g., JD013, JD033), and generic soft-skill boilerplate
                is excluded.
              </dd>
            </div>
            <div className="space-y-1">
              <dt className="font-medium text-[#111827]">
                Alias Normalization & Human Escalation (Rule 4)
              </dt>
              <dd className="text-[#52525B]">
                {reportData.approvedAliasTotal} approved aliases (Excel → Microsoft Excel,
                Node → Node.js, Financial Modeling → Financial Modelling, JS → JavaScript,
                Postgres → PostgreSQL, ML → Machine Learning) and{' '}
                {reportData.contextualAliasCount} signed-off contextual alias (Social
                Media → Social Media Marketing in JD045) were normalized. In JD023,
                &ldquo;API&rdquo; was kept unnormalized as a False Positive after human
                review.
              </dd>
            </div>
            <div className="space-y-1">
              <dt className="font-medium text-[#111827]">
                Macro Averaging & Zero-Denominator Policy
              </dt>
              <dd className="text-[#52525B]">
                Macro Precision, Recall, and F1 are arithmetic means across all 50 JDs.
                Per-JD Precision and Recall evaluate to 0 if their denominator is 0; on
                this corpus, zero-denominator cases occurred 0 times.
              </dd>
            </div>
          </dl>
        </section>

        {/* 03. Verified Evaluation Metrics */}
        <section className="space-y-4 pt-6 border-t border-[#E5E7EB]">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="text-base font-semibold text-[#111827]">
              03. Verified Evaluation Metrics
            </h3>
            <span className="text-xs text-[#52525B]">
              Measured results · Optional matches excluded from primary P/R/F1
            </span>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-5 border border-[#E5E7EB] rounded-md divide-y lg:divide-y-0 lg:divide-x divide-[#E5E7EB]">
            <div className="p-4 space-y-1">
              <div className="text-xs text-[#52525B]">Micro Precision</div>
              <div className="font-mono tabular-nums text-2xl font-semibold text-[#111827]">
                {fmtPct(metrics.microPrecision)}
              </div>
              <div className="font-mono tabular-nums text-xs text-[#71717A]">
                {metrics.totalTP} / {metrics.totalTP + metrics.totalFP}
              </div>
            </div>
            <div className="p-4 space-y-1">
              <div className="text-xs text-[#52525B]">Micro Recall</div>
              <div className="font-mono tabular-nums text-2xl font-semibold text-[#111827]">
                {fmtPct(metrics.microRecall)}
              </div>
              <div className="font-mono tabular-nums text-xs text-[#71717A]">
                {metrics.totalTP} / {metrics.totalRequired}
              </div>
            </div>
            <div className="p-4 space-y-1">
              <div className="text-xs text-[#52525B]">Micro F1</div>
              <div className="font-mono tabular-nums text-2xl font-semibold text-[#1D4ED8]">
                {fmtPct(metrics.microF1)}
              </div>
              <div className="font-mono tabular-nums text-xs text-[#71717A]">
                {fmtPct(metrics.microF1, 2)} exact
              </div>
            </div>
            <div className="p-4 space-y-1">
              <div className="text-xs text-[#52525B]">Macro F1</div>
              <div className="font-mono tabular-nums text-2xl font-semibold text-[#111827]">
                {fmtPct(metrics.macroF1)}
              </div>
              <div className="font-mono tabular-nums text-xs text-[#71717A]">
                P {fmtPct(metrics.macroPrecision)} · R {fmtPct(metrics.macroRecall)}
              </div>
            </div>
            <div className="p-4 space-y-1 bg-[#FFFBEB]/40">
              <div className="text-xs font-medium text-[#B45309]">
                Optional Capture
              </div>
              <div className="font-mono tabular-nums text-2xl font-semibold text-[#B45309]">
                {fmtPct(metrics.optionalCaptureRate)}
              </div>
              <div className="font-mono tabular-nums text-xs text-[#71717A]">
                {metrics.totalOptionalMatches} / {metrics.totalOptional} optional
              </div>
            </div>
          </div>

          <div className="border border-[#E5E7EB] rounded-md overflow-x-auto">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="bg-[#F8F8F7] border-b border-[#E5E7EB] text-xs font-medium text-[#52525B]">
                  <th className="py-2.5 px-4 text-left">Count Reconciliation</th>
                  <th className="py-2.5 px-4 text-right font-mono">Total</th>
                  <th className="py-2.5 px-4 text-left">Identity / Verification</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB]">
                <tr>
                  <td className="py-2.5 px-4 font-medium text-[#15803D]">
                    True Positives (TP)
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums font-medium text-[#15803D]">
                    {metrics.totalTP}
                  </td>
                  <td className="py-2.5 px-4 text-xs text-[#52525B]">
                    Required canonical skills matched by normalized model predictions
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 px-4 font-medium text-[#B91C1C]">
                    False Positives (FP)
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums font-medium text-[#B91C1C]">
                    {metrics.totalFP}
                  </td>
                  <td className="py-2.5 px-4 text-xs text-[#52525B]">
                    {metrics.fpByCategory.outOfTaxonomyGeneric} soft skills +{' '}
                    {metrics.fpByCategory.inTaxonomyUnsupported} hallucinations +{' '}
                    {metrics.fpByCategory.outOfTaxonomyAmbiguous} ambiguous alias
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 px-4 font-medium text-[#B91C1C]">
                    False Negatives (FN)
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums font-medium text-[#B91C1C]">
                    {metrics.totalFN}
                  </td>
                  <td className="py-2.5 px-4 text-xs text-[#52525B]">
                    Required partition: {metrics.totalTP} TP + {metrics.totalFN} FN ={' '}
                    {metrics.totalRequired} required ground-truth skills
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 px-4 font-medium text-[#B45309]">
                    Optional Matches (Separate)
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums font-medium text-[#B45309]">
                    {metrics.totalOptionalMatches}
                  </td>
                  <td className="py-2.5 px-4 text-xs text-[#52525B]">
                    Prediction partition: {metrics.totalTP} TP + {metrics.totalFP} FP +{' '}
                    {metrics.totalOptionalMatches} Opt ={' '}
                    {reportData.normalizedPredictionCount} normalized predictions
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 px-4 text-[#111827]">
                    Exact-Match JDs (0 FP & 0 FN)
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums text-[#111827]">
                    {metrics.exactMatchRecords} / {summary.totalProcessed}
                  </td>
                  <td className="py-2.5 px-4 text-xs text-[#52525B]">
                    {fmtPct(metrics.exactMatchRecords / summary.totalProcessed)} of job
                    descriptions matched required skills with zero errors
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        {/* 04. Error Analysis */}
        <section className="space-y-6 pt-6 border-t border-[#E5E7EB]">
          <div className="space-y-1">
            <h3 className="text-base font-semibold text-[#111827]">
              04. Error Analysis
            </h3>
            <p className="text-sm text-[#52525B]">
              All {metrics.totalFP} False Positives decompose cleanly into three
              mutually exclusive error patterns. Measured evidence is presented first,
              followed by advisory recommendations.
            </p>
          </div>

          <div className="space-y-6">
            {errorPatterns.map((pattern, idx) => (
              <div
                key={pattern.id}
                className="border border-[#E5E7EB] rounded-md overflow-hidden divide-y divide-[#E5E7EB]"
              >
                <div className="px-5 py-3.5 bg-[#F8F8F7] flex flex-wrap items-center justify-between gap-2">
                  <h4 className="text-sm font-semibold text-[#111827]">
                    4.{idx + 1} {pattern.title}
                  </h4>
                  <div className="flex items-center gap-2 text-xs font-mono tabular-nums">
                    <span className="font-semibold text-[#B91C1C]">
                      {pattern.occurrences}{' '}
                      {pattern.occurrences === 1 ? 'occurrence' : 'occurrences'}
                    </span>
                    <span className="text-[#A1A1AA]" aria-hidden="true">
                      ·
                    </span>
                    <span className="text-[#52525B]">
                      {fmtPct(pattern.shareOfFalsePositives)} of FPs
                    </span>
                  </div>
                </div>

                <div className="p-5 space-y-4 text-sm">
                  {/* Breakdown */}
                  <div className="space-y-1.5">
                    <div className="text-xs font-medium text-[#52525B]">
                      Breakdown & Affected JDs ({pattern.affectedJdIds.length} records)
                    </div>
                    <ul className="space-y-1 text-xs text-[#111827]">
                      {pattern.breakdown.map((item) => (
                        <li key={item.label} className="leading-relaxed">
                          <span className="font-semibold text-[#B91C1C]">
                            {item.label}
                          </span>
                          <span className="font-mono tabular-nums text-[#52525B] ml-1.5">
                            ({item.count})
                          </span>
                          {item.companies && item.companies.length > 0 && (
                            <span className="text-[#52525B]">
                              {' '}
                              · {item.companies.join(', ')}
                            </span>
                          )}
                          <span className="text-[#52525B]"> — </span>
                          {item.jdIds.map((id, i) => (
                            <span key={id}>
                              {i > 0 && ', '}
                              <button
                                type="button"
                                onClick={() => onInspectJd(id)}
                                className="font-mono text-[#1D4ED8] hover:underline cursor-pointer"
                              >
                                {id}
                              </button>
                            </span>
                          ))}
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Example Verbatim Evidence */}
                  <div className="space-y-1.5">
                    <div className="text-xs font-medium text-[#52525B]">
                      Example Verbatim Evidence
                    </div>
                    <ul className="space-y-2 text-xs text-[#111827]">
                      {pattern.exampleEvidence.map((ex) => (
                        <li
                          key={`${ex.jd_id}-${ex.predictedTag}`}
                          className="p-3 bg-[#F8F8F7] border border-[#E5E7EB] rounded-md space-y-1"
                        >
                          <div className="flex flex-wrap items-center gap-1.5 text-[#52525B]">
                            <button
                              type="button"
                              onClick={() => onInspectJd(ex.jd_id)}
                              className="font-mono font-semibold text-[#1D4ED8] hover:underline cursor-pointer"
                            >
                              {ex.jd_id}
                            </button>
                            <span aria-hidden="true">·</span>
                            <span>{ex.context}</span>
                            <span aria-hidden="true">·</span>
                            <span>
                              Predicted{' '}
                              <span className="font-mono font-medium text-[#B91C1C]">
                                {ex.predictedTag}
                              </span>
                            </span>
                          </div>
                          <p className="text-[#111827] italic">
                            &ldquo;{ex.quote}&rdquo;
                          </p>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Root Cause vs Recommended Improvement */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-[#E5E7EB]">
                    <div className="space-y-1">
                      <div className="text-xs font-semibold text-[#111827]">
                        Measured Root Cause
                      </div>
                      <p className="text-xs text-[#52525B] leading-relaxed">
                        {pattern.rootCause}
                      </p>
                    </div>
                    <div className="space-y-1">
                      <div className="text-xs font-semibold text-[#1D4ED8]">
                        Recommended Improvement (Advisory)
                      </div>
                      <p className="text-xs text-[#52525B] leading-relaxed">
                        {pattern.recommendedImprovement}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="p-4 bg-[#F8F8F7] border border-[#E5E7EB] rounded-md text-xs text-[#52525B] leading-relaxed">
            <span className="font-semibold text-[#111827]">
              Recall Gaps ({metrics.totalFN} False Negatives across{' '}
              {reportData.jdsWithFalseNegatives} JDs):{' '}
            </span>
            Most frequently omitted required skills were{' '}
            {reportData.topMissingSkills
              .slice(0, 5)
              .map((s) => `${s.skill} (${s.count}: ${s.jdIds.join(', ')})`)
              .join('; ')}
            .
          </div>
        </section>

        {/* 05. Per-Role Observations */}
        <section className="space-y-4 pt-6 border-t border-[#E5E7EB]">
          <h3 className="text-base font-semibold text-[#111827]">
            05. Per-Role Observations
          </h3>

          <div className="border border-[#E5E7EB] rounded-md overflow-x-auto">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="bg-[#F8F8F7] border-b border-[#E5E7EB] text-xs font-medium text-[#52525B]">
                  <th className="py-2.5 px-4 text-left">Role Title</th>
                  <th className="py-2.5 px-3 text-right font-mono">JDs</th>
                  <th className="py-2.5 px-3 text-right font-mono">TP</th>
                  <th className="py-2.5 px-3 text-right font-mono">FP</th>
                  <th className="py-2.5 px-3 text-right font-mono">FN</th>
                  <th className="py-2.5 px-3 text-right font-mono">Opt</th>
                  <th className="py-2.5 px-4 text-right font-mono">Precision</th>
                  <th className="py-2.5 px-4 text-right font-mono">Recall</th>
                  <th className="py-2.5 px-4 text-right font-mono">F1</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB]">
                {metrics.byRole.map((row) => (
                  <tr key={row.role} className="hover:bg-[#F8F8F7]">
                    <td className="py-2.5 px-4 font-medium text-[#111827]">
                      {row.role}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[#52525B]">
                      {row.jdCount}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[#15803D]">
                      {row.tp}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[#B91C1C]">
                      {row.fp}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[#B91C1C]">
                      {row.fn}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[#B45309]">
                      {row.optionalMatches}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums text-[#111827]">
                      {fmtPct(row.precision)}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums text-[#111827]">
                      {fmtPct(row.recall)}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums font-semibold text-[#1D4ED8]">
                      {fmtPct(row.f1)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <ul className="space-y-1.5 text-sm text-[#52525B] leading-relaxed">
            <li>
              <span className="font-medium text-[#111827]">Highest F1:</span>{' '}
              {roleHighlights.highestF1.role} ({fmtPct(roleHighlights.highestF1.f1)} F1,{' '}
              {fmtPct(roleHighlights.highestF1.precision)} precision,{' '}
              {fmtPct(roleHighlights.highestF1.recall)} recall) and{' '}
              {metrics.byRole[1]?.role} ({fmtPct(metrics.byRole[1]?.f1 ?? 0)} F1).
            </li>
            <li>
              <span className="font-medium text-[#111827]">
                Lowest Recall & F1:
              </span>{' '}
              {roleHighlights.lowestF1.role} ({fmtPct(roleHighlights.lowestF1.f1)} F1,{' '}
              {fmtPct(roleHighlights.lowestRecall.recall)} recall with{' '}
              {roleHighlights.lowestRecall.fn} missed required skills), while capturing{' '}
              {roleHighlights.highestOptionalCapture.optionalMatches}/5 optional skills.
            </li>
            <li>
              <span className="font-medium text-[#111827]">Lowest Precision:</span>{' '}
              {roleHighlights.lowestPrecision.role} (
              {fmtPct(roleHighlights.lowestPrecision.precision)} precision,{' '}
              {roleHighlights.lowestPrecision.fp} FP), driven by company-name
              hallucinations and generic soft-skill tags.
            </li>
          </ul>
        </section>

        {/* 06. Limitations */}
        <section className="space-y-3 pt-6 border-t border-[#E5E7EB]">
          <h3 className="text-base font-semibold text-[#111827]">
            06. Limitations
          </h3>
          <ul className="space-y-2 text-sm text-[#52525B] leading-relaxed list-disc pl-5">
            <li>
              <span className="font-medium text-[#111827]">
                Synthetic Corpus & Small Per-Role Samples:
              </span>{' '}
              With 50 templated job descriptions (5 per role, 15–22 required skills per
              role), per-role rankings have wide confidence intervals and are diagnostic
              rather than statistically generalizable to unstructured real-world postings.
            </li>
            <li>
              <span className="font-medium text-[#111827]">
                Uniform Optional Structure:
              </span>{' '}
              Every description contains exactly one optional skill sentence, simplifying
              optional-skill boundary detection relative to production job boards.
            </li>
            <li>
              <span className="font-medium text-[#111827]">
                Alias Policy Sensitivity:
              </span>{' '}
              {reportData.approvedAliasTotal + reportData.contextualAliasCount} predicted
              tags relied on Rule 4 alias normalization prior to scoring; strict raw
              string matching would materially lower headline scores.
            </li>
            <li>
              <span className="font-medium text-[#111827]">
                Single-Audit Ground Truth:
              </span>{' '}
              Annotations and human-review sign-offs reflect a single analyst workflow
              without multi-annotator inter-rater reliability (Cohen&rsquo;s kappa).
            </li>
          </ul>
        </section>

        {/* 07. Recommendations & Conclusion */}
        <section className="space-y-4 pt-6 border-t border-[#E5E7EB]">
          <div className="space-y-1">
            <h3 className="text-base font-semibold text-[#111827]">
              07. Recommendations & Conclusion
            </h3>
            <p className="text-xs text-[#52525B]">
              Advisory engineering recommendations derived from measured error patterns
              (distinct from the measured metrics in Sections 3–5).
            </p>
          </div>

          <ol className="space-y-2.5 text-sm text-[#111827] leading-relaxed list-decimal pl-5">
            <li>
              <span className="font-semibold">
                Enforce Closed-Taxonomy Decoding / Filtering:
              </span>{' '}
              Restricting predictions to the 54 canonical entries in skill-list.csv
              directly targets all {errorPatterns[0].occurrences} out-of-taxonomy
              soft-skill false positives ({fmtPct(errorPatterns[0].shareOfFalsePositives)}{' '}
              of FPs) with zero recall impact.
            </li>
            <li>
              <span className="font-semibold">
                Require Extractive Span Grounding & De-Bias Company Names:
              </span>{' '}
              Requiring verbatim evidence spans and masking employer names prior to
              extraction targets all {errorPatterns[1].occurrences} company-associated
              hallucinations ({fmtPct(errorPatterns[1].shareOfFalsePositives)} of FPs:
              SAP, Kubernetes, Blockchain, Machine Learning).
            </li>
            <li>
              <span className="font-semibold">
                Add Taxonomy-Aware Alias Disambiguation:
              </span>{' '}
              Preferring full canonical phrase matches (&ldquo;REST APIs&rdquo;) over
              abbreviated umbrella terms (&ldquo;API&rdquo;) addresses the JD023
              ambiguous-alias error while preserving human escalation for underspecified
              tags.
            </li>
            <li>
              <span className="font-semibold">
                Classify Required vs. Optional Modality:
              </span>{' '}
              With {fmtPct(metrics.optionalCaptureRate)} of optional skills predicted
              alongside mandatory skills, explicit requirement-modality tagging is needed
              before using model output for automated candidate filtering.
            </li>
          </ol>

          <div className="p-5 bg-[#F8F8F7] border border-[#E5E7EB] rounded-md text-sm text-[#111827] leading-relaxed">
            <span className="font-semibold">Conclusion: </span>
            At{' '}
            <span className="font-mono font-semibold tabular-nums text-[#1D4ED8]">
              {fmtPct(metrics.microF1)} Micro F1
            </span>{' '}
            ({fmtPct(metrics.microPrecision)} Micro Precision,{' '}
            {fmtPct(metrics.microRecall)} Micro Recall; {fmtPct(metrics.macroF1)} Macro
            F1), the evaluated model recovers most explicitly requested technical skills
            but loses precision primarily to two systematic failure modes—unconstrained
            soft-skill tags and company-name hallucinations—which together account for{' '}
            <span className="font-mono font-semibold tabular-nums">
              {errorPatterns[0].occurrences + errorPatterns[1].occurrences} of{' '}
              {metrics.totalFP} False Positives (
              {fmtPct(
                (errorPatterns[0].occurrences + errorPatterns[1].occurrences) /
                  (metrics.totalFP || 1)
              )}
              )
            </span>
            .
          </div>
        </section>
      </article>
    </div>
  );
}
