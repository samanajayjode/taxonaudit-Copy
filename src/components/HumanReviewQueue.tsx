import { CheckCircle2, LockOpen, RotateCcw } from 'lucide-react';
import type { EvaluatedJobRecord } from '../types/audit';
import { HighlightedDescription } from './HighlightedDescription';

interface HumanReviewQueueProps {
  records: EvaluatedJobRecord[];
  focusedJdId: string | null;
  isMetricsUnlocked: boolean;
  onSetAliasOverride: (jdId: string, rawTag: string, canonical: string | null) => void;
  onSetReviewerNote: (jdId: string, note: string) => void;
  onResolveRecord: (jdId: string, resolved: boolean) => void;
  onRemoveManualFlag: (jdId: string) => void;
  onUnlockMetrics: () => void;
  onInspectRecord: (jdId: string) => void;
}

export function HumanReviewQueue({
  records,
  focusedJdId,
  isMetricsUnlocked,
  onSetAliasOverride,
  onSetReviewerNote,
  onResolveRecord,
  onRemoveManualFlag,
  onUnlockMetrics,
  onInspectRecord,
}: HumanReviewQueueProps) {
  const pendingRecords = records.filter((r) => r.needsReview);
  const resolvedRecords = records.filter(
    (r) =>
      (r.raw.initial_human_review_required || r.decision.manualFlag) &&
      r.decision.resolved
  );

  const orderedPending = [...pendingRecords].sort((a, b) => {
    if (a.raw.jd_id === focusedJdId) return -1;
    if (b.raw.jd_id === focusedJdId) return 1;
    return a.raw.jd_id.localeCompare(b.raw.jd_id);
  });

  return (
    <div className="flex-1 overflow-y-auto bg-[#FFFFFF]">
      <div className="max-w-5xl mx-auto px-6 lg:px-10 py-8 space-y-8">
        {/* Header & Sign-Off Bar */}
        <header className="pb-6 border-b border-[#E5E7EB] flex flex-col md:flex-row md:items-end md:justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-xs text-[#52525B]">
              <span className="font-mono tabular-nums">
                {pendingRecords.length} pending
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                {resolvedRecords.length} signed off
              </span>
            </div>
            <h2 className="text-2xl font-semibold tracking-tight text-[#111827]">
              Human Review Queue
            </h2>
            <p className="text-sm text-[#52525B] max-w-2xl">
              Review ambiguous alias predictions and flagged descriptions before signing off
              on the dataset and unlocking aggregate Precision, Recall, and F1 calculations.
            </p>
          </div>

          <div className="shrink-0">
            {pendingRecords.length === 0 ? (
              <button
                type="button"
                onClick={onUnlockMetrics}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium text-[#FFFFFF] bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <LockOpen className="w-3.5 h-3.5" aria-hidden="true" />
                <span>
                  {isMetricsUnlocked
                    ? 'View Unlocked Aggregate Metrics'
                    : 'Proceed to Dataset Sign-Off'}
                </span>
              </button>
            ) : (
              <div className="text-xs text-[#B45309] font-medium py-2 px-3 bg-[#FFFBEB] border border-[#FDE68A] rounded-md whitespace-nowrap">
                Resolve {pendingRecords.length} remaining{' '}
                {pendingRecords.length === 1 ? 'record' : 'records'} to enable dataset
                sign-off
              </div>
            )}
          </div>
        </header>

        {/* Pending Queue */}
        <section className="space-y-6">
          <h3 className="text-sm font-semibold text-[#111827]">
            Pending Sign-Off ({pendingRecords.length})
          </h3>

          {orderedPending.length === 0 ? (
            <div className="p-8 border border-[#E5E7EB] bg-[#F8F8F7] rounded-md text-center space-y-2">
              <CheckCircle2
                className="w-6 h-6 text-[#15803D] mx-auto"
                aria-hidden="true"
              />
              <p className="text-sm font-medium text-[#111827]">
                All record-level human reviews have been signed off.
              </p>
              <p className="text-xs text-[#52525B]">
                {isMetricsUnlocked
                  ? 'Dataset-level sign-off is complete and aggregate metrics are unlocked.'
                  : 'Complete the explicit Dataset-Level Sign-Off in Aggregate Metrics or Validation & JSON to unlock Precision, Recall, and F1.'}
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              {orderedPending.map((rec) => {
                const ann = rec.annotation;
                return (
                  <article
                    key={rec.raw.jd_id}
                    className="border border-[#E5E7EB] rounded-md bg-[#FFFFFF] divide-y divide-[#E5E7EB]"
                  >
                    {/* Card Header */}
                    <div className="px-6 py-4 bg-[#F8F8F7] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2 text-sm">
                        <span className="font-mono font-semibold text-[#111827] tabular-nums">
                          {rec.raw.jd_id}
                        </span>
                        <span aria-hidden="true" className="text-[#A1A1AA]">
                          ·
                        </span>
                        <span className="font-medium text-[#111827]">
                          {rec.raw.title}
                        </span>
                        <span aria-hidden="true" className="text-[#A1A1AA]">
                          ·
                        </span>
                        <span className="text-[#52525B]">{rec.raw.company}</span>
                      </div>

                      <div className="flex items-center gap-3 text-xs">
                        <span className="text-[#B45309] font-medium">
                          Human review required
                        </span>
                        <button
                          type="button"
                          onClick={() => onInspectRecord(rec.raw.jd_id)}
                          className="text-[#1D4ED8] hover:underline font-medium cursor-pointer"
                        >
                          Open in Audit View
                        </button>
                      </div>
                    </div>

                    {/* Context & Description */}
                    <div className="p-6 space-y-5">
                      <div className="text-sm text-[#111827]">
                        <span className="font-semibold text-[#B45309]">
                          Review trigger:{' '}
                        </span>
                        <span>
                          {rec.raw.review_reason ??
                            'Manually flagged for reviewer verification.'}
                        </span>
                      </div>

                      <div className="p-4 bg-[#F8F8F7] border border-[#E5E7EB] rounded-md">
                        <HighlightedDescription
                          description={rec.raw.description}
                          requiredEvidence={rec.raw.required_evidence}
                          optionalEvidence={rec.raw.optional_evidence}
                        />
                      </div>

                      {/* Ambiguous Alias Controls */}
                      {rec.raw.ambiguous_tags && rec.raw.ambiguous_tags.length > 0 && (
                        <div className="space-y-4">
                          {rec.raw.ambiguous_tags.map((spec) => {
                            const hasOverride = Object.prototype.hasOwnProperty.call(
                              rec.decision.aliasOverrides,
                              spec.rawTag
                            );
                            const currentMapped = hasOverride
                              ? rec.decision.aliasOverrides[spec.rawTag] ===
                                spec.candidateCanonical
                              : spec.defaultMapped;

                            return (
                              <div key={spec.rawTag} className="space-y-3">
                                <div className="space-y-1">
                                  <div className="text-xs font-semibold text-[#111827]">
                                    Ambiguous prediction decision:{' '}
                                    <span className="font-mono">
                                      &ldquo;{spec.rawTag}&rdquo;
                                    </span>{' '}
                                    vs canonical{' '}
                                    <span className="font-mono">
                                      &ldquo;{spec.candidateCanonical}&rdquo;
                                    </span>
                                  </div>
                                  <p className="text-xs text-[#52525B]">
                                    {spec.ruleReference}
                                  </p>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      onSetAliasOverride(rec.raw.jd_id, spec.rawTag, null)
                                    }
                                    className={`text-left p-3.5 rounded-md border transition-colors cursor-pointer ${
                                      !currentMapped
                                        ? 'border-[#1D4ED8] bg-[#EFF6FF] text-[#111827]'
                                        : 'border-[#E5E7EB] bg-[#FFFFFF] text-[#52525B] hover:bg-[#F8F8F7]'
                                    }`}
                                  >
                                    <div className="text-xs font-semibold text-[#111827]">
                                      Keep &ldquo;{spec.rawTag}&rdquo; unnormalized (FP)
                                      {!spec.defaultMapped && ' · Policy default'}
                                    </div>
                                    <p className="text-xs text-[#52525B] mt-1">
                                      Classifies &ldquo;{spec.rawTag}&rdquo; as a False
                                      Positive and &ldquo;{spec.candidateCanonical}&rdquo;
                                      as a False Negative.
                                    </p>
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() =>
                                      onSetAliasOverride(
                                        rec.raw.jd_id,
                                        spec.rawTag,
                                        spec.candidateCanonical
                                      )
                                    }
                                    className={`text-left p-3.5 rounded-md border transition-colors cursor-pointer ${
                                      currentMapped
                                        ? 'border-[#1D4ED8] bg-[#EFF6FF] text-[#111827]'
                                        : 'border-[#E5E7EB] bg-[#FFFFFF] text-[#52525B] hover:bg-[#F8F8F7]'
                                    }`}
                                  >
                                    <div className="text-xs font-semibold text-[#111827]">
                                      Normalize &ldquo;{spec.rawTag}&rdquo; to &ldquo;
                                      {spec.candidateCanonical}&rdquo; (TP)
                                      {spec.defaultMapped && ' · Policy default'}
                                    </div>
                                    <p className="text-xs text-[#52525B] mt-1">
                                      Maps to canonical &ldquo;{spec.candidateCanonical}
                                      &rdquo; and counts it as a True Positive.
                                    </p>
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}

                      {/* Live Resulting Classification Preview */}
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-3 border-y border-[#E5E7EB] text-xs">
                        <div>
                          <div className="text-[#52525B]">True Positives</div>
                          <div className="font-mono tabular-nums text-sm font-semibold text-[#15803D] mt-0.5">
                            {ann.true_positives.length}
                          </div>
                          <div className="text-[#52525B] mt-0.5 truncate">
                            {ann.true_positives.join(', ') || 'None'}
                          </div>
                        </div>
                        <div>
                          <div className="text-[#52525B]">False Positives</div>
                          <div className="font-mono tabular-nums text-sm font-semibold text-[#B91C1C] mt-0.5">
                            {ann.false_positives.length}
                          </div>
                          <div className="text-[#52525B] mt-0.5 truncate">
                            {ann.false_positives.join(', ') || 'None'}
                          </div>
                        </div>
                        <div>
                          <div className="text-[#52525B]">False Negatives</div>
                          <div className="font-mono tabular-nums text-sm font-semibold text-[#B91C1C] mt-0.5">
                            {ann.false_negatives.length}
                          </div>
                          <div className="text-[#52525B] mt-0.5 truncate">
                            {ann.false_negatives.join(', ') || 'None'}
                          </div>
                        </div>
                        <div>
                          <div className="text-[#52525B]">Optional Matches</div>
                          <div className="font-mono tabular-nums text-sm font-semibold text-[#B45309] mt-0.5">
                            {ann.optional_matches.length}
                          </div>
                          <div className="text-[#52525B] mt-0.5 truncate">
                            {ann.optional_matches.join(', ') || 'None'}
                          </div>
                        </div>
                      </div>

                      {/* Reviewer Note & Confirm Action */}
                      <div className="flex flex-col sm:flex-row sm:items-end gap-3">
                        <div className="flex-1 space-y-1.5">
                          <label
                            htmlFor={`note-${rec.raw.jd_id}`}
                            className="block text-xs font-medium text-[#52525B]"
                          >
                            Reviewer audit note (optional)
                          </label>
                          <input
                            id={`note-${rec.raw.jd_id}`}
                            type="text"
                            value={rec.decision.reviewerNote}
                            onChange={(e) =>
                              onSetReviewerNote(rec.raw.jd_id, e.target.value)
                            }
                            placeholder="Document rationale for this review decision..."
                            className="w-full px-3 py-2 text-sm bg-[#FFFFFF] border border-[#E5E7EB] rounded-md text-[#111827] placeholder:text-[#71717A] focus:outline-none focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/15"
                          />
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          {!rec.raw.initial_human_review_required &&
                            rec.decision.manualFlag && (
                              <button
                                type="button"
                                onClick={() => onRemoveManualFlag(rec.raw.jd_id)}
                                className="px-3.5 py-2 text-xs font-medium text-[#52525B] bg-[#F8F8F7] hover:bg-[#F3F3F1] border border-[#E5E7EB] rounded-md transition-colors cursor-pointer"
                              >
                                Remove Flag
                              </button>
                            )}
                          <button
                            type="button"
                            onClick={() => onResolveRecord(rec.raw.jd_id, true)}
                            className="px-4 py-2 text-xs font-medium text-[#FFFFFF] bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            Confirm & Mark Reviewed
                          </button>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* Resolved Queue */}
        {resolvedRecords.length > 0 && (
          <section className="space-y-4 pt-6 border-t border-[#E5E7EB]">
            <h3 className="text-sm font-semibold text-[#111827]">
              Signed-Off Records ({resolvedRecords.length})
            </h3>
            <div className="border border-[#E5E7EB] rounded-md divide-y divide-[#E5E7EB]">
              {resolvedRecords.map((rec) => (
                <div
                  key={rec.raw.jd_id}
                  className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-[#FFFFFF]"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-sm">
                      <span className="font-mono font-semibold text-[#111827] tabular-nums">
                        {rec.raw.jd_id}
                      </span>
                      <span aria-hidden="true" className="text-[#A1A1AA]">
                        ·
                      </span>
                      <span className="font-medium text-[#111827]">
                        {rec.raw.title}
                      </span>
                      <span aria-hidden="true" className="text-[#A1A1AA]">
                        ·
                      </span>
                      <span className="text-xs text-[#15803D] font-medium">
                        Signed off
                      </span>
                    </div>
                    <p className="text-xs text-[#52525B] truncate">
                      {rec.annotation.normalization_notes[
                        rec.annotation.normalization_notes.length - 1
                      ] ?? 'Reviewed and confirmed.'}
                    </p>
                    {rec.decision.reviewerNote && (
                      <p className="text-xs text-[#1E3A8A]">
                        Note: {rec.decision.reviewerNote}
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => onResolveRecord(rec.raw.jd_id, false)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#52525B] bg-[#F8F8F7] hover:bg-[#F3F3F1] border border-[#E5E7EB] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Reopen</span>
                  </button>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
