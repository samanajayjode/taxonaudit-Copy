import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Lock,
  LockOpen,
} from 'lucide-react';
import {
  isMetricsGateUnlocked,
  isReadyForDatasetSignOff,
  serializeAnnotationsJson,
} from '../engine/evaluator';
import type {
  DatasetSignOff,
  EvaluatedJobRecord,
  ValidationSummary,
} from '../types/audit';

interface ValidationJsonViewProps {
  records: EvaluatedJobRecord[];
  summary: ValidationSummary;
  datasetSignOff: DatasetSignOff;
  onDownloadJson: () => void;
  onCopyJson: () => void;
  onInspectJd: (jdId: string) => void;
  onSignOffDataset: (statement: string) => void;
  onOpenMetrics: () => void;
  onOpenReviewQueue: () => void;
}

export function ValidationJsonView({
  records,
  summary,
  datasetSignOff,
  onDownloadJson,
  onCopyJson,
  onInspectJd,
  onSignOffDataset,
  onOpenMetrics,
  onOpenReviewQueue,
}: ValidationJsonViewProps) {
  const [copiedLocal, setCopiedLocal] = useState(false);
  const [attestationChecked, setAttestationChecked] = useState(false);

  const jsonString = useMemo(() => serializeAnnotationsJson(records), [records]);
  const readyForSignOff = isReadyForDatasetSignOff(summary);
  const metricsUnlocked = isMetricsGateUnlocked(summary, datasetSignOff);

  const handleCopy = () => {
    onCopyJson();
    setCopiedLocal(true);
    window.setTimeout(() => setCopiedLocal(false), 1800);
  };

  return (
    <div className="flex-1 overflow-y-auto bg-[#FFFFFF]">
      <div className="max-w-5xl mx-auto px-6 lg:px-10 py-8 space-y-10">
        {/* Header */}
        <header className="pb-6 border-b border-[#E5E7EB] flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#52525B]">
              <span className="font-mono tabular-nums">
                {summary.totalProcessed} records processed
              </span>
              <span aria-hidden="true">·</span>
              <span
                className={
                  summary.allInvariantsPassed
                    ? 'text-[#15803D] font-medium'
                    : 'text-[#B91C1C] font-medium'
                }
              >
                {summary.allInvariantsPassed
                  ? 'All schema invariants passed'
                  : 'Invariant check failed'}
              </span>
            </div>
            <h2 className="text-2xl font-semibold tracking-tight text-[#111827]">
              Validation Summary & JSON Output
            </h2>
            <p className="text-sm text-[#52525B]">
              Pre-metric integrity report, alias transformation audit, taxonomy findings,
              and complete 50-record schema-compliant JSON export.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#111827] bg-[#F8F8F7] hover:bg-[#F3F3F1] border border-[#E5E7EB] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copiedLocal ? (
                <Check className="w-3.5 h-3.5 text-[#15803D]" aria-hidden="true" />
              ) : (
                <Copy className="w-3.5 h-3.5 text-[#52525B]" aria-hidden="true" />
              )}
              <span>{copiedLocal ? 'Copied JSON' : 'Copy JSON'}</span>
            </button>
            <button
              type="button"
              onClick={onDownloadJson}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-[#FFFFFF] bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Download annotations.json</span>
            </button>
          </div>
        </header>

        {/* Summary Strip */}
        <section aria-label="Validation Summary Totals">
          <div className="grid grid-cols-2 lg:grid-cols-4 border border-[#E5E7EB] rounded-md divide-y lg:divide-y-0 lg:divide-x divide-[#E5E7EB]">
            <div className="p-4 space-y-1">
              <div className="text-xs text-[#52525B]">Total Records Processed</div>
              <div className="font-mono tabular-nums text-2xl font-semibold text-[#111827]">
                {summary.totalProcessed}
              </div>
              <div className="text-xs text-[#71717A]">JD001 through JD050</div>
            </div>
            <div className="p-4 space-y-1">
              <div className="text-xs text-[#52525B]">Human Review Required</div>
              <div
                className={`font-mono tabular-nums text-2xl font-semibold ${
                  summary.recordsRequiringHumanReview > 0
                    ? 'text-[#B45309]'
                    : 'text-[#15803D]'
                }`}
              >
                {summary.recordsRequiringHumanReview}
              </div>
              <div className="text-xs text-[#71717A]">
                {summary.resolvedReviewRecords} signed off
              </div>
            </div>
            <div className="p-4 space-y-1">
              <div className="text-xs text-[#52525B]">Invalid Taxonomy Tags</div>
              <div className="font-mono tabular-nums text-2xl font-semibold text-[#B91C1C]">
                {summary.invalidTaxonomyEntries.length}
              </div>
              <div className="text-xs text-[#71717A]">Distinct non-taxonomy terms</div>
            </div>
            <div className="p-4 space-y-1">
              <div className="text-xs text-[#52525B]">Approved Aliases Applied</div>
              <div className="font-mono tabular-nums text-2xl font-semibold text-[#111827]">
                {summary.approvedAliasApplications.reduce((acc, a) => acc + a.count, 0)}
              </div>
              <div className="text-xs text-[#71717A]">
                Across {summary.approvedAliasApplications.length} Rule 4 mappings
              </div>
            </div>
          </div>
        </section>

        {/* Dataset-Level Sign-Off Gate */}
        <section
          aria-label="Dataset-Level Sign-Off"
          className="p-5 border border-[#E5E7EB] rounded-md bg-[#F8F8F7] space-y-4"
        >
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div className="flex items-center gap-2">
              {metricsUnlocked ? (
                <LockOpen className="w-4 h-4 text-[#15803D] shrink-0" aria-hidden="true" />
              ) : (
                <Lock className="w-4 h-4 text-[#111827] shrink-0" aria-hidden="true" />
              )}
              <h3 className="text-sm font-semibold text-[#111827]">
                Dataset-Level Sign-Off & Metrics Gate
              </h3>
            </div>
            <span
              className={`text-xs font-medium ${
                metricsUnlocked
                  ? 'text-[#15803D]'
                  : readyForSignOff
                  ? 'text-[#1D4ED8]'
                  : 'text-[#B45309]'
              }`}
            >
              {metricsUnlocked
                ? 'Signed Off · Metrics Unlocked'
                : readyForSignOff
                ? 'Prerequisites Met · Awaiting Dataset Sign-Off'
                : 'Locked · Pending Record Review'}
            </span>
          </div>

          {metricsUnlocked ? (
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <p className="text-xs text-[#52525B]">
                Dataset sign-off is complete. Final aggregate Precision, Recall, and F1
                metrics are unlocked and ready to inspect.
              </p>
              <button
                type="button"
                onClick={onOpenMetrics}
                className="px-4 py-2 text-xs font-medium text-[#FFFFFF] bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                View Aggregate Metrics
              </button>
            </div>
          ) : readyForSignOff ? (
            <div className="space-y-3">
              <p className="text-xs text-[#52525B] leading-relaxed">
                All 50 records are audited, 0 pending reviews remain, and 6/6 invariants
                pass. Confirm dataset-level sign-off below to unlock aggregate Precision,
                Recall, and F1 calculations.
              </p>
              <label className="flex items-start gap-2.5 p-3 bg-[#FFFFFF] border border-[#E5E7EB] rounded-md cursor-pointer">
                <input
                  type="checkbox"
                  checked={attestationChecked}
                  onChange={(e) => setAttestationChecked(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-[#D4D4D8] text-[#1D4ED8] focus:ring-[#1D4ED8]"
                />
                <span className="text-xs text-[#111827] leading-relaxed">
                  I confirm that the validation summary, all 50 annotations, and resolved
                  ambiguous alias decisions have been audited and authorize unlocking
                  aggregate metrics.
                </span>
              </label>
              <button
                type="button"
                disabled={!attestationChecked}
                onClick={() => {
                  onSignOffDataset(
                    'Signed off from Validation Summary after verifying 50/50 records, 0 pending reviews, and 6/6 passed invariants.'
                  );
                  setAttestationChecked(false);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-[#FFFFFF] bg-[#1D4ED8] hover:bg-[#1E40AF] disabled:bg-[#93C5FD] disabled:cursor-not-allowed rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <LockOpen className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Sign Off Dataset & Unlock Metrics</span>
              </button>
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <p className="text-xs text-[#52525B]">
                Resolve the {summary.recordsRequiringHumanReview} remaining flagged{' '}
                {summary.recordsRequiringHumanReview === 1 ? 'record' : 'records'} before
                dataset-level sign-off can be granted.
              </p>
              <button
                type="button"
                onClick={onOpenReviewQueue}
                className="px-4 py-2 text-xs font-medium text-[#FFFFFF] bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Open Human Review Queue
              </button>
            </div>
          )}
        </section>

        {/* Automated Invariants Checklist */}
        <section className="space-y-3">
          <h3 className="text-sm font-semibold text-[#111827]">
            Automated Validation Checks
          </h3>
          <div className="border border-[#E5E7EB] rounded-md divide-y divide-[#E5E7EB]">
            {summary.invariants.map((check) => (
              <div
                key={check.id}
                className="px-4 py-3 flex items-start justify-between gap-4 bg-[#FFFFFF]"
              >
                <div className="flex items-start gap-2.5">
                  {check.passed ? (
                    <CheckCircle2
                      className="w-4 h-4 text-[#15803D] shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                  ) : (
                    <AlertTriangle
                      className="w-4 h-4 text-[#B91C1C] shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                  )}
                  <div>
                    <div className="text-sm font-medium text-[#111827]">
                      {check.label}
                    </div>
                    <div className="text-xs text-[#52525B] mt-0.5">{check.detail}</div>
                  </div>
                </div>
                <span
                  className={`text-xs font-mono font-medium shrink-0 ${
                    check.passed ? 'text-[#15803D]' : 'text-[#B91C1C]'
                  }`}
                >
                  {check.passed ? 'PASS' : 'FAIL'}
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* Ambiguous Alias Decisions */}
        <section className="space-y-3">
          <h3 className="text-sm font-semibold text-[#111827]">
            Ambiguous & Context-Dependent Alias Decisions
          </h3>
          <div className="border border-[#E5E7EB] rounded-md overflow-x-auto">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="bg-[#F8F8F7] border-b border-[#E5E7EB] text-xs font-medium text-[#52525B]">
                  <th className="py-2.5 px-4 text-left w-24">JD ID</th>
                  <th className="py-2.5 px-4 text-left w-36">Raw Tag</th>
                  <th className="py-2.5 px-4 text-left w-52">Current Decision</th>
                  <th className="py-2.5 px-4 text-left">Rationale</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB]">
                {summary.ambiguousAliasDecisions.map((item, idx) => (
                  <tr key={`${item.jd_id}-${item.rawTag}-${idx}`}>
                    <td className="py-3 px-4 align-top">
                      <button
                        type="button"
                        onClick={() => onInspectJd(item.jd_id)}
                        className="font-mono tabular-nums text-xs font-semibold text-[#1D4ED8] hover:underline cursor-pointer"
                      >
                        {item.jd_id}
                      </button>
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-[#111827] align-top">
                      {item.rawTag}
                    </td>
                    <td className="py-3 px-4 align-top">
                      <div className="text-xs font-medium text-[#111827]">
                        {item.currentOutcome}
                      </div>
                      <div
                        className={`text-[11px] mt-0.5 ${
                          item.status === 'pending_review'
                            ? 'text-[#B45309]'
                            : 'text-[#15803D]'
                        }`}
                      >
                        {item.status === 'pending_review'
                          ? 'Pending review'
                          : 'Signed off'}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-xs text-[#52525B] leading-relaxed align-top">
                      {item.rationale}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Invalid / Out-of-Taxonomy & Unsupported Hallucinations */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-[#111827]">
              Invalid / Out-of-Taxonomy Model Predictions
            </h3>
            <p className="text-xs text-[#52525B]">
              Predicted tags absent from skill-list.csv (classified as False Positives).
            </p>
            <div className="border border-[#E5E7EB] rounded-md overflow-hidden">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="bg-[#F8F8F7] border-b border-[#E5E7EB] text-xs font-medium text-[#52525B]">
                    <th className="py-2 px-4 text-left">Tag</th>
                    <th className="py-2 px-3 text-right font-mono">Count</th>
                    <th className="py-2 px-4 text-left">Affected JDs</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E7EB]">
                  {summary.invalidTaxonomyEntries.map((entry) => (
                    <tr key={entry.tag}>
                      <td className="py-2.5 px-4 align-top">
                        <div className="font-medium text-[#B91C1C]">{entry.tag}</div>
                        <div className="text-[11px] text-[#71717A]">
                          {entry.classification === 'generic_soft_skill'
                            ? 'Generic soft skill (Rule 5)'
                            : 'Ambiguous alias (Rule 4)'}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[#111827] align-top">
                        {entry.count}
                      </td>
                      <td className="py-2.5 px-4 text-xs font-mono text-[#52525B] align-top leading-relaxed">
                        {entry.jdIds.join(', ')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-[#111827]">
              In-Taxonomy Unsupported Hallucinations
            </h3>
            <p className="text-xs text-[#52525B]">
              Valid canonical skills predicted without textual support (company-name bias).
            </p>
            <div className="border border-[#E5E7EB] rounded-md overflow-hidden">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="bg-[#F8F8F7] border-b border-[#E5E7EB] text-xs font-medium text-[#52525B]">
                    <th className="py-2 px-4 text-left">Skill</th>
                    <th className="py-2 px-3 text-right font-mono">Count</th>
                    <th className="py-2 px-4 text-left">Companies & JDs</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E7EB]">
                  {summary.unsupportedTaxonomyHallucinations.map((entry) => (
                    <tr key={entry.tag}>
                      <td className="py-2.5 px-4 font-medium text-[#B91C1C] align-top">
                        {entry.tag}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[#111827] align-top">
                        {entry.count}
                      </td>
                      <td className="py-2.5 px-4 text-xs text-[#52525B] align-top space-y-0.5">
                        <div className="text-[#111827]">
                          {entry.companies.join(', ')}
                        </div>
                        <div className="font-mono text-[#71717A]">
                          {entry.jdIds.join(', ')}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* Approved Alias Normalization Ledger */}
        <section className="space-y-3">
          <h3 className="text-sm font-semibold text-[#111827]">
            Approved Rule 4 Alias Normalizations Applied
          </h3>
          <div className="border border-[#E5E7EB] rounded-md overflow-x-auto">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="bg-[#F8F8F7] border-b border-[#E5E7EB] text-xs font-medium text-[#52525B]">
                  <th className="py-2 px-4 text-left">Transformation</th>
                  <th className="py-2 px-3 text-right font-mono">Occurrences</th>
                  <th className="py-2 px-4 text-left">Records</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB]">
                {summary.approvedAliasApplications.map((item) => (
                  <tr key={item.rule}>
                    <td className="py-2.5 px-4 font-mono text-xs font-medium text-[#111827]">
                      {item.rule}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[#111827]">
                      {item.count}
                    </td>
                    <td className="py-2.5 px-4 font-mono text-xs text-[#52525B]">
                      {item.jdIds.join(', ')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Full JSON Output */}
        <section className="space-y-3 pt-2 border-t border-[#E5E7EB]">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h3 className="text-sm font-semibold text-[#111827]">
                Complete Structured JSON Payload (50 Records)
              </h3>
              <p className="text-xs text-[#52525B] mt-0.5">
                Valid JSON strictly matching the required annotation schema in JD001–JD050
                order.
              </p>
            </div>
            <span className="font-mono text-xs tabular-nums text-[#71717A]">
              {(new Blob([jsonString]).size / 1024).toFixed(1)} KB
            </span>
          </div>

          <pre className="p-5 bg-[#F8F8F7] border border-[#E5E7EB] rounded-md text-xs font-mono text-[#111827] overflow-auto max-h-[560px] leading-relaxed">
            {jsonString}
          </pre>
        </section>
      </div>
    </div>
  );
}
