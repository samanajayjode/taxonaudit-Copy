import { useMemo, useState } from 'react';
import { CheckCircle2, Lock, LockOpen } from 'lucide-react';
import {
  calculateAggregateMetrics,
  isMetricsGateUnlocked,
  isReadyForDatasetSignOff,
} from '../engine/evaluator';
import type {
  DatasetSignOff,
  EvaluatedJobRecord,
  ValidationSummary,
} from '../types/audit';

interface MetricsViewProps {
  records: EvaluatedJobRecord[];
  summary: ValidationSummary;
  datasetSignOff: DatasetSignOff;
  onSignOffDataset: (statement: string) => void;
  onRelockMetrics: () => void;
  onNavigateToReview: () => void;
  onNavigateToValidation: () => void;
}

function fmtPct(value: number): string {
  return `${(value * 100).toFixed(1)}%`;
}

function fmtTimestamp(iso?: string): string {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleString(undefined, {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
  } catch {
    return iso;
  }
}

export function MetricsView({
  records,
  summary,
  datasetSignOff,
  onSignOffDataset,
  onRelockMetrics,
  onNavigateToReview,
  onNavigateToValidation,
}: MetricsViewProps) {
  const [attestationChecked, setAttestationChecked] = useState(false);

  const readyForSignOff = isReadyForDatasetSignOff(summary);
  const canShowMetrics = isMetricsGateUnlocked(summary, datasetSignOff);

  // Strictly compute aggregate metrics ONLY after all validation checks pass AND explicit dataset-level sign-off
  const metrics = useMemo(
    () => (canShowMetrics ? calculateAggregateMetrics(records) : null),
    [canShowMetrics, records]
  );

  if (!canShowMetrics || !metrics) {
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
                  ? 'All Record Reviews Complete · Explicit Dataset-Level Sign-Off Required'
                  : 'Review Gate Active · Metrics Withheld'}
              </div>
              <h2 className="text-2xl font-semibold tracking-tight text-[#111827]">
                {readyForSignOff
                  ? 'Ready for final dataset sign-off'
                  : 'Aggregate Precision, Recall, and F1 are locked'}
              </h2>
              <p className="text-sm text-[#52525B] leading-relaxed max-w-xl">
                {readyForSignOff
                  ? 'All 50 job descriptions are audited, 0 pending record reviews remain, and 6/6 schema invariants pass. Aggregate metrics stay locked until a reviewer explicitly signs off on the finalized dataset.'
                  : 'Per evaluation policy, final aggregate Precision, Recall, and F1 scores are withheld until all 50 records pass schema invariants, every flagged record is reviewed, and an analyst signs off on the dataset.'}
              </p>
            </div>

            {/* Gate Prerequisites Checklist */}
            <div className="py-4 border-y border-[#E5E7EB] grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
              <div>
                <div className="text-[#52525B]">Schema Invariants</div>
                <div
                  className={`font-mono tabular-nums text-base font-semibold mt-1 ${
                    summary.allInvariantsPassed ? 'text-[#15803D]' : 'text-[#B91C1C]'
                  }`}
                >
                  {summary.invariants.filter((i) => i.passed).length} /{' '}
                  {summary.invariants.length} passed
                </div>
              </div>
              <div>
                <div className="text-[#52525B]">Pending Record Reviews</div>
                <div
                  className={`font-mono tabular-nums text-base font-semibold mt-1 ${
                    summary.recordsRequiringHumanReview > 0
                      ? 'text-[#B45309]'
                      : 'text-[#15803D]'
                  }`}
                >
                  {summary.recordsRequiringHumanReview}
                </div>
              </div>
              <div>
                <div className="text-[#52525B]">Dataset-Level Sign-Off</div>
                <div className="text-sm font-medium text-[#111827] mt-1.5">
                  {readyForSignOff ? 'Awaiting confirmation' : 'Blocked by prerequisites'}
                </div>
              </div>
            </div>

            {readyForSignOff ? (
              <div className="space-y-4">
                <label className="flex items-start gap-3 p-4 bg-[#FFFFFF] border border-[#E5E7EB] rounded-md cursor-pointer">
                  <input
                    type="checkbox"
                    checked={attestationChecked}
                    onChange={(e) => setAttestationChecked(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-[#D4D4D8] text-[#1D4ED8] focus:ring-[#1D4ED8]"
                  />
                  <span className="text-sm text-[#111827] leading-relaxed">
                    I confirm that all 50 job description annotations, signed-off alias
                    decisions (including JD023 and JD045), and 6/6 validation invariants
                    have been audited, and I authorize final aggregate Precision, Recall,
                    and F1 calculation.
                  </span>
                </label>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    disabled={!attestationChecked}
                    onClick={() => {
                      onSignOffDataset(
                        'Verified all 50 records, 0 pending reviews, and 6/6 schema invariants prior to unlocking aggregate metrics.'
                      );
                      setAttestationChecked(false);
                    }}
                    className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium text-[#FFFFFF] bg-[#1D4ED8] hover:bg-[#1E40AF] disabled:bg-[#93C5FD] disabled:cursor-not-allowed rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <LockOpen className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Sign Off Dataset & Unlock Metrics</span>
                  </button>

                  <button
                    type="button"
                    onClick={onNavigateToValidation}
                    className="px-3.5 py-2.5 text-xs font-medium text-[#52525B] bg-[#FFFFFF] hover:bg-[#F3F3F1] border border-[#E5E7EB] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Inspect Validation & JSON First
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-3">
                {summary.recordsRequiringHumanReview > 0 && (
                  <button
                    type="button"
                    onClick={onNavigateToReview}
                    className="px-4 py-2.5 text-xs font-medium text-[#FFFFFF] bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Open Human Review Queue ({summary.recordsRequiringHumanReview}{' '}
                    remaining)
                  </button>
                )}
                {!summary.allInvariantsPassed && (
                  <button
                    type="button"
                    onClick={onNavigateToValidation}
                    className="px-4 py-2.5 text-xs font-medium text-[#FFFFFF] bg-[#B91C1C] hover:bg-[#991B1B] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Inspect Failed Invariants
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto bg-[#FFFFFF]">
      <div className="max-w-5xl mx-auto px-6 lg:px-10 py-8 space-y-10">
        {/* Header */}
        <header className="pb-6 border-b border-[#E5E7EB] flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#15803D]">
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Dataset Signed Off</span>
              <span aria-hidden="true" className="text-[#A1A1AA]">
                ·
              </span>
              <span>50 Records Verified</span>
              {datasetSignOff.signedOffAt && (
                <>
                  <span aria-hidden="true" className="text-[#A1A1AA]">
                    ·
                  </span>
                  <span className="font-mono text-[#52525B] font-normal">
                    {fmtTimestamp(datasetSignOff.signedOffAt)}
                  </span>
                </>
              )}
            </div>
            <h2 className="text-2xl font-semibold tracking-tight text-[#111827]">
              Aggregate Evaluation Metrics
            </h2>
            <p className="text-sm text-[#52525B]">
              Required-skill classification performance across JD001–JD050. Optional skill
              matches are excluded from Precision, Recall, and F1 and reported separately.
            </p>
          </div>

          <button
            type="button"
            onClick={onRelockMetrics}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#52525B] bg-[#F8F8F7] hover:bg-[#F3F3F1] border border-[#E5E7EB] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Lock className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Re-lock Metrics</span>
          </button>
        </header>

        {/* Primary KPI Grid (Flat hairline grid, zero nested cards) */}
        <section aria-label="Primary Aggregate Metrics">
          <div className="grid grid-cols-2 lg:grid-cols-4 border border-[#E5E7EB] rounded-md divide-y lg:divide-y-0 lg:divide-x divide-[#E5E7EB] bg-[#FFFFFF]">
            <div className="p-5 space-y-1">
              <div className="text-xs text-[#52525B]">Micro Precision</div>
              <div className="font-mono tabular-nums text-3xl font-semibold text-[#111827]">
                {fmtPct(metrics.microPrecision)}
              </div>
              <div className="font-mono tabular-nums text-xs text-[#52525B]">
                {metrics.totalTP} TP / {metrics.totalTP + metrics.totalFP} pred
              </div>
            </div>

            <div className="p-5 space-y-1">
              <div className="text-xs text-[#52525B]">Micro Recall</div>
              <div className="font-mono tabular-nums text-3xl font-semibold text-[#111827]">
                {fmtPct(metrics.microRecall)}
              </div>
              <div className="font-mono tabular-nums text-xs text-[#52525B]">
                {metrics.totalTP} TP / {metrics.totalRequired} req
              </div>
            </div>

            <div className="p-5 space-y-1">
              <div className="text-xs text-[#52525B]">Micro F1 Score</div>
              <div className="font-mono tabular-nums text-3xl font-semibold text-[#1D4ED8]">
                {fmtPct(metrics.microF1)}
              </div>
              <div className="font-mono tabular-nums text-xs text-[#52525B]">
                Macro F1: {fmtPct(metrics.macroF1)}
              </div>
            </div>

            <div className="p-5 space-y-1 bg-[#FFFBEB]/40">
              <div className="text-xs text-[#B45309] font-medium">
                Optional Capture Rate
              </div>
              <div className="font-mono tabular-nums text-3xl font-semibold text-[#B45309]">
                {fmtPct(metrics.optionalCaptureRate)}
              </div>
              <div className="font-mono tabular-nums text-xs text-[#52525B]">
                {metrics.totalOptionalMatches} / {metrics.totalOptional} optional
              </div>
            </div>
          </div>
        </section>

        {/* Secondary Ledger & False Positive Root Causes */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-[#111827]">
              Corpus Prediction Counts
            </h3>
            <div className="border border-[#E5E7EB] rounded-md overflow-hidden">
              <table className="w-full text-sm border-collapse">
                <tbody className="divide-y divide-[#E5E7EB]">
                  <tr>
                    <td className="py-2.5 px-4 text-[#52525B]">
                      Ground-truth required skills
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums font-medium text-[#111827]">
                      {metrics.totalRequired}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2.5 px-4 text-[#15803D] font-medium">
                      True Positives (TP)
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums font-medium text-[#15803D]">
                      {metrics.totalTP}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2.5 px-4 text-[#B91C1C] font-medium">
                      False Positives (FP)
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums font-medium text-[#B91C1C]">
                      {metrics.totalFP}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2.5 px-4 text-[#B91C1C] font-medium">
                      False Negatives (FN)
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums font-medium text-[#B91C1C]">
                      {metrics.totalFN}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2.5 px-4 text-[#52525B]">
                      Exact-match JDs (0 FP and 0 FN)
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums font-medium text-[#111827]">
                      {metrics.exactMatchRecords} / 50
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2.5 px-4 text-[#52525B]">
                      Macro Precision / Macro Recall
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums text-[#111827]">
                      {fmtPct(metrics.macroPrecision)} / {fmtPct(metrics.macroRecall)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-[#111827]">
              False Positive Root-Cause Breakdown
            </h3>
            <div className="border border-[#E5E7EB] rounded-md overflow-hidden">
              <table className="w-full text-sm border-collapse">
                <tbody className="divide-y divide-[#E5E7EB]">
                  <tr>
                    <td className="py-3 px-4">
                      <div className="font-medium text-[#111827]">
                        Out-of-taxonomy generic soft skills
                      </div>
                      <div className="text-xs text-[#52525B] mt-0.5">
                        Leadership, Teamwork, Problem Solving, Communication, Time Management
                      </div>
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-[#B91C1C] align-top">
                      {metrics.fpByCategory.outOfTaxonomyGeneric}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-3 px-4">
                      <div className="font-medium text-[#111827]">
                        In-taxonomy unsupported hallucinations
                      </div>
                      <div className="text-xs text-[#52525B] mt-0.5">
                        SAP, Kubernetes, Blockchain, Machine Learning (company-name bias)
                      </div>
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-[#B91C1C] align-top">
                      {metrics.fpByCategory.inTaxonomyUnsupported}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-3 px-4">
                      <div className="font-medium text-[#111827]">
                        Unnormalized ambiguous aliases
                      </div>
                      <div className="text-xs text-[#52525B] mt-0.5">
                        Non-equivalent tags kept unnormalized per Rule 4 (e.g., API)
                      </div>
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-[#B91C1C] align-top">
                      {metrics.fpByCategory.outOfTaxonomyAmbiguous}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* Per-Role Breakdown Table */}
        <section className="space-y-3">
          <h3 className="text-sm font-semibold text-[#111827]">
            Performance by Internship Role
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
        </section>
      </div>
    </div>
  );
}
