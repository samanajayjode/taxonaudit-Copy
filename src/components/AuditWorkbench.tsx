import { useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ChevronRight,
  Flag,
  Search,
  X,
} from 'lucide-react';
import type { AuditFilter, EvaluatedJobRecord } from '../types/audit';
import { HighlightedDescription } from './HighlightedDescription';

interface AuditWorkbenchProps {
  records: EvaluatedJobRecord[];
  selectedJdId: string;
  onSelectJd: (jdId: string) => void;
  onToggleManualFlag: (jdId: string) => void;
  onOpenInReviewQueue: (jdId: string) => void;
}

const FILTER_OPTIONS: { id: AuditFilter; label: string }[] = [
  { id: 'all', label: 'All 50' },
  { id: 'review', label: 'Needs Review' },
  { id: 'aliases', label: 'Has Alias' },
  { id: 'errors', label: 'Has Errors' },
  { id: 'optional', label: 'Optional Match' },
  { id: 'perfect', label: 'Zero Error' },
];

export function AuditWorkbench({
  records,
  selectedJdId,
  onSelectJd,
  onToggleManualFlag,
  onOpenInReviewQueue,
}: AuditWorkbenchProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<AuditFilter>('all');
  const [showRecordJson, setShowRecordJson] = useState(false);

  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return records.filter((rec) => {
      if (activeFilter === 'review' && !rec.needsReview) return false;
      if (activeFilter === 'aliases' && rec.aliasTransformations.length === 0) return false;
      if (
        activeFilter === 'errors' &&
        rec.annotation.false_positives.length === 0 &&
        rec.annotation.false_negatives.length === 0
      ) {
        return false;
      }
      if (activeFilter === 'optional' && rec.annotation.optional_matches.length === 0) {
        return false;
      }
      if (
        activeFilter === 'perfect' &&
        (rec.annotation.false_positives.length > 0 ||
          rec.annotation.false_negatives.length > 0)
      ) {
        return false;
      }

      if (!q) return true;
      return (
        rec.raw.jd_id.toLowerCase().includes(q) ||
        rec.raw.title.toLowerCase().includes(q) ||
        rec.raw.company.toLowerCase().includes(q) ||
        rec.raw.description.toLowerCase().includes(q) ||
        rec.raw.raw_model_tags.some((t) => t.toLowerCase().includes(q)) ||
        rec.annotation.required_skills.some((s) => s.toLowerCase().includes(q)) ||
        rec.annotation.optional_skills.some((s) => s.toLowerCase().includes(q))
      );
    });
  }, [records, searchQuery, activeFilter]);

  const filterCounts = useMemo(
    () => ({
      all: records.length,
      review: records.filter((r) => r.needsReview).length,
      aliases: records.filter((r) => r.aliasTransformations.length > 0).length,
      errors: records.filter(
        (r) =>
          r.annotation.false_positives.length > 0 ||
          r.annotation.false_negatives.length > 0
      ).length,
      optional: records.filter((r) => r.annotation.optional_matches.length > 0).length,
      perfect: records.filter(
        (r) =>
          r.annotation.false_positives.length === 0 &&
          r.annotation.false_negatives.length === 0
      ).length,
    }),
    [records]
  );

  const selectedRecord = useMemo(
    () =>
      filteredRecords.find((r) => r.raw.jd_id === selectedJdId) ??
      records.find((r) => r.raw.jd_id === selectedJdId) ??
      records[0],
    [filteredRecords, records, selectedJdId]
  );

  const selectedIndex = filteredRecords.findIndex(
    (r) => r.raw.jd_id === selectedRecord.raw.jd_id
  );

  // Keyboard stepping through filtered JD list
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (filteredRecords.length === 0) return;

      if (e.key === 'ArrowDown') {
        e.preventDefault();
        const nextIdx =
          selectedIndex < filteredRecords.length - 1 ? selectedIndex + 1 : 0;
        onSelectJd(filteredRecords[nextIdx].raw.jd_id);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        const prevIdx =
          selectedIndex > 0 ? selectedIndex - 1 : filteredRecords.length - 1;
        onSelectJd(filteredRecords[prevIdx].raw.jd_id);
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [filteredRecords, selectedIndex, onSelectJd]);

  const stepRecord = (delta: number) => {
    if (filteredRecords.length === 0) return;
    const baseIdx = selectedIndex === -1 ? 0 : selectedIndex;
    const nextIdx =
      (baseIdx + delta + filteredRecords.length) % filteredRecords.length;
    onSelectJd(filteredRecords[nextIdx].raw.jd_id);
  };

  return (
    <div className="flex flex-col lg:flex-row flex-1 min-h-0">
      {/* Left Master List Pane */}
      <section
        aria-label="Job Descriptions Index"
        className="w-full lg:w-[430px] xl:w-[460px] shrink-0 border-b lg:border-b-0 lg:border-r border-[#E5E7EB] flex flex-col min-h-0 bg-[#FFFFFF]"
      >
        <div className="p-4 border-b border-[#E5E7EB] space-y-3 bg-[#F8F8F7]">
          <div className="relative">
            <Search
              className="w-4 h-4 text-[#71717A] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search JD ID, role, company, or skill..."
              aria-label="Search job descriptions"
              className="w-full pl-9 pr-8 py-2 text-sm bg-[#FFFFFF] border border-[#E5E7EB] rounded-md text-[#111827] placeholder:text-[#71717A] focus:outline-none focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/15"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#71717A] hover:text-[#111827] p-0.5"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div
            role="tablist"
            aria-label="Filter job descriptions"
            className="flex flex-wrap items-center gap-1"
          >
            {FILTER_OPTIONS.map((opt) => {
              const active = activeFilter === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveFilter(opt.id)}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[#111827] text-[#FFFFFF]'
                      : 'bg-transparent text-[#52525B] hover:bg-[#E5E7EB]/60 hover:text-[#111827]'
                  }`}
                >
                  {opt.label}{' '}
                  <span
                    className={`font-mono tabular-nums ml-0.5 ${
                      active ? 'text-[#D4D4D8]' : 'text-[#71717A]'
                    }`}
                  >
                    {filterCounts[opt.id]}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Dense Table Header */}
        <div className="grid grid-cols-[64px_1fr_116px] gap-2 px-4 py-2 border-b border-[#E5E7EB] text-xs font-medium text-[#52525B] bg-[#FFFFFF]">
          <span>ID</span>
          <span>Role & Company</span>
          <span className="text-right font-mono">TP / FP / FN</span>
        </div>

        {/* Scrollable Rows */}
        <div className="flex-1 overflow-y-auto divide-y divide-[#E5E7EB]">
          {filteredRecords.length === 0 ? (
            <div className="p-8 text-center space-y-3">
              <p className="text-sm font-medium text-[#111827]">
                No job descriptions match the current filter.
              </p>
              <p className="text-xs text-[#52525B]">
                Adjust your search term or reset filters to inspect all 50 records.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setActiveFilter('all');
                }}
                className="px-4 py-2 text-xs font-medium text-[#FFFFFF] bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-md transition-colors cursor-pointer"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            filteredRecords.map((rec) => {
              const isSelected = rec.raw.jd_id === selectedRecord.raw.jd_id;
              const ann = rec.annotation;
              const isResolvedItem =
                (rec.raw.initial_human_review_required || rec.decision.manualFlag) &&
                rec.decision.resolved;

              return (
                <button
                  key={rec.raw.jd_id}
                  type="button"
                  onClick={() => onSelectJd(rec.raw.jd_id)}
                  className={`w-full text-left grid grid-cols-[64px_1fr_116px] gap-2 items-center px-4 py-2.5 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#1D4ED8] ${
                    isSelected
                      ? 'bg-[#EFF6FF]'
                      : 'bg-[#FFFFFF] hover:bg-[#F8F8F7]'
                  }`}
                >
                  <span
                    className={`font-mono text-xs tabular-nums font-medium ${
                      isSelected ? 'text-[#1D4ED8]' : 'text-[#111827]'
                    }`}
                  >
                    {rec.raw.jd_id}
                  </span>

                  <div className="min-w-0">
                    <div className="text-sm font-medium text-[#111827] truncate">
                      {rec.raw.title}
                    </div>
                    <div className="flex items-center gap-1.5 text-xs text-[#52525B] truncate">
                      <span className="truncate">{rec.raw.company}</span>
                      {rec.needsReview && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#B45309] font-medium shrink-0">
                            Review required
                          </span>
                        </>
                      )}
                      {isResolvedItem && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#15803D] font-medium shrink-0">
                            Reviewed
                          </span>
                        </>
                      )}
                      {!rec.needsReview &&
                        !isResolvedItem &&
                        rec.aliasTransformations.length > 0 && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-[#52525B] shrink-0">Alias</span>
                          </>
                        )}
                    </div>
                  </div>

                  <div className="text-right font-mono text-xs tabular-nums">
                    <span className="text-[#15803D] font-medium">
                      {ann.true_positives.length}
                    </span>
                    <span className="text-[#A1A1AA] mx-1">/</span>
                    <span
                      className={
                        ann.false_positives.length > 0
                          ? 'text-[#B91C1C] font-medium'
                          : 'text-[#71717A]'
                      }
                    >
                      {ann.false_positives.length}
                    </span>
                    <span className="text-[#A1A1AA] mx-1">/</span>
                    <span
                      className={
                        ann.false_negatives.length > 0
                          ? 'text-[#B91C1C] font-medium'
                          : 'text-[#71717A]'
                      }
                    >
                      {ann.false_negatives.length}
                    </span>
                    {ann.optional_matches.length > 0 && (
                      <div className="text-[11px] text-[#B45309] mt-0.5">
                        +{ann.optional_matches.length} opt
                      </div>
                    )}
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Footer index helper */}
        <div className="px-4 py-2 border-t border-[#E5E7EB] bg-[#F8F8F7] flex items-center justify-between text-xs text-[#52525B]">
          <span className="font-mono tabular-nums">
            Showing {filteredRecords.length} of {records.length}
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => stepRecord(-1)}
              aria-label="Previous job description"
              className="p-1 rounded hover:bg-[#E5E7EB]/70 text-[#52525B] hover:text-[#111827] cursor-pointer"
            >
              <ArrowUp className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => stepRecord(1)}
              aria-label="Next job description"
              className="p-1 rounded hover:bg-[#E5E7EB]/70 text-[#52525B] hover:text-[#111827] cursor-pointer"
            >
              <ArrowDown className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </section>

      {/* Right Editorial Inspection Pane */}
      <article
        aria-label={`Inspection details for ${selectedRecord.raw.jd_id}`}
        className="flex-1 overflow-y-auto bg-[#FFFFFF]"
      >
        <div className="max-w-4xl mx-auto px-6 lg:px-10 py-8 space-y-8">
          {/* Header Block */}
          <header className="pb-6 border-b border-[#E5E7EB] flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#52525B]">
                <span className="font-mono font-semibold text-[#111827] tabular-nums">
                  {selectedRecord.raw.jd_id}
                </span>
                <span aria-hidden="true">·</span>
                <span>{selectedRecord.raw.company}</span>
                <span aria-hidden="true">·</span>
                {selectedRecord.needsReview ? (
                  <span className="text-[#B45309] font-medium">
                    Human review required
                  </span>
                ) : selectedRecord.decision.resolved &&
                  (selectedRecord.raw.initial_human_review_required ||
                    selectedRecord.decision.manualFlag) ? (
                  <span className="text-[#15803D] font-medium">
                    Human review signed off
                  </span>
                ) : (
                  <span>Independently audited</span>
                )}
              </div>
              <h2 className="text-2xl font-semibold tracking-tight text-[#111827]">
                {selectedRecord.raw.title}
              </h2>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {selectedRecord.needsReview ? (
                <button
                  type="button"
                  onClick={() => onOpenInReviewQueue(selectedRecord.raw.jd_id)}
                  className="px-4 py-2 text-xs font-medium text-[#FFFFFF] bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Resolve in Review Queue
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onToggleManualFlag(selectedRecord.raw.jd_id)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#111827] bg-[#F8F8F7] hover:bg-[#F3F3F1] border border-[#E5E7EB] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Flag className="w-3.5 h-3.5 text-[#52525B]" aria-hidden="true" />
                  <span>Flag for Review</span>
                </button>
              )}
            </div>
          </header>

          {/* Flagged Review Notice (Flat hairline surface, zero thick left accent border) */}
          {selectedRecord.needsReview && (
            <div className="p-4 bg-[#FFFBEB] border border-[#FDE68A] rounded-md space-y-1.5">
              <div className="text-xs font-semibold text-[#B45309]">
                Pending Human Review
              </div>
              <p className="text-sm text-[#111827] leading-relaxed">
                {selectedRecord.raw.review_reason ??
                  'Manually flagged by reviewer for secondary audit before metrics sign-off.'}
              </p>
            </div>
          )}

          {/* Source Description & Highlighted Evidence */}
          <section className="space-y-3">
            <h3 className="text-sm font-semibold text-[#111827]">
              Source Job Description & Evidence Quotations
            </h3>
            <div className="p-5 bg-[#F8F8F7] border border-[#E5E7EB] rounded-md">
              <HighlightedDescription
                description={selectedRecord.raw.description}
                requiredEvidence={selectedRecord.raw.required_evidence}
                optionalEvidence={selectedRecord.raw.optional_evidence}
              />
            </div>

            {selectedRecord.raw.policy_notes && (
              <p className="text-xs text-[#52525B] leading-relaxed">
                Policy note: {selectedRecord.raw.policy_notes}
              </p>
            )}
          </section>

          {/* Ground Truth vs Model Predictions Table */}
          <section className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-2 border-t border-[#E5E7EB]">
            <div className="space-y-4">
              <h3 className="text-sm font-semibold text-[#111827]">
                Ground-Truth Taxonomy Labels
              </h3>
              <dl className="space-y-4 text-sm">
                <div>
                  <dt className="text-xs font-medium text-[#52525B] mb-1.5">
                    Required canonical skills (
                    <span className="font-mono tabular-nums">
                      {selectedRecord.annotation.required_skills.length}
                    </span>
                    )
                  </dt>
                  <dd className="text-[#111827] leading-relaxed">
                    {selectedRecord.annotation.required_skills.join(' · ')}
                  </dd>
                </div>

                <div>
                  <dt className="text-xs font-medium text-[#52525B] mb-1.5">
                    Optional canonical skills — excluded from primary TP/FP/FN (
                    <span className="font-mono tabular-nums">
                      {selectedRecord.annotation.optional_skills.length}
                    </span>
                    )
                  </dt>
                  <dd className="text-[#B45309] font-medium leading-relaxed">
                    {selectedRecord.annotation.optional_skills.length > 0
                      ? selectedRecord.annotation.optional_skills.join(' · ')
                      : 'None'}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="space-y-4">
              <h3 className="text-sm font-semibold text-[#111827]">
                Model Predictions (Raw vs Normalized)
              </h3>
              <dl className="space-y-4 text-sm">
                <div>
                  <dt className="text-xs font-medium text-[#52525B] mb-1.5">
                    Original model_tags (
                    <span className="font-mono tabular-nums">
                      {selectedRecord.raw.raw_model_tags.length}
                    </span>
                    )
                  </dt>
                  <dd className="font-mono text-[13px] text-[#52525B] leading-relaxed">
                    {selectedRecord.raw.raw_model_tags.join('; ')}
                  </dd>
                </div>

                <div>
                  <dt className="text-xs font-medium text-[#52525B] mb-1.5">
                    Normalized model tags (
                    <span className="font-mono tabular-nums">
                      {selectedRecord.annotation.normalized_model_tags.length}
                    </span>
                    )
                  </dt>
                  <dd className="text-[#111827] leading-relaxed">
                    {selectedRecord.annotation.normalized_model_tags.join(' · ')}
                  </dd>
                </div>
              </dl>
            </div>
          </section>

          {/* Mutually Exclusive Evaluation Breakdown */}
          <section className="space-y-3 pt-2 border-t border-[#E5E7EB]">
            <h3 className="text-sm font-semibold text-[#111827]">
              Classification Audit Breakdown
            </h3>

            <div className="border border-[#E5E7EB] rounded-md overflow-hidden">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-[#F8F8F7] border-b border-[#E5E7EB] text-xs font-medium text-[#52525B]">
                    <th className="py-2.5 px-4 w-44">Category</th>
                    <th className="py-2.5 px-4 w-20 text-right font-mono">Count</th>
                    <th className="py-2.5 px-4">Evaluated Skills & Justification</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E7EB]">
                  <tr>
                    <td className="py-3 px-4 font-medium text-[#15803D] align-top">
                      True Positives (TP)
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-[#15803D] font-medium align-top">
                      {selectedRecord.annotation.true_positives.length}
                    </td>
                    <td className="py-3 px-4 text-[#111827]">
                      {selectedRecord.annotation.true_positives.length > 0
                        ? selectedRecord.annotation.true_positives.join(' · ')
                        : 'None'}
                    </td>
                  </tr>

                  <tr>
                    <td className="py-3 px-4 font-medium text-[#B91C1C] align-top">
                      False Positives (FP)
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-[#B91C1C] font-medium align-top">
                      {selectedRecord.annotation.false_positives.length}
                    </td>
                    <td className="py-3 px-4 text-[#111827]">
                      {selectedRecord.fpDetails.length > 0 ? (
                        <ul className="space-y-1.5">
                          {selectedRecord.fpDetails.map((fp) => (
                            <li key={fp.tag} className="leading-snug">
                              <span className="font-medium text-[#B91C1C]">
                                {fp.tag}
                              </span>
                              <span className="text-[#52525B] text-xs ml-2">
                                — {fp.reason}
                              </span>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <span className="text-[#71717A]">None</span>
                      )}
                    </td>
                  </tr>

                  <tr>
                    <td className="py-3 px-4 font-medium text-[#B91C1C] align-top">
                      False Negatives (FN)
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-[#B91C1C] font-medium align-top">
                      {selectedRecord.annotation.false_negatives.length}
                    </td>
                    <td className="py-3 px-4 text-[#111827]">
                      {selectedRecord.annotation.false_negatives.length > 0 ? (
                        <span>
                          {selectedRecord.annotation.false_negatives.join(' · ')}
                        </span>
                      ) : (
                        <span className="text-[#71717A]">None</span>
                      )}
                    </td>
                  </tr>

                  <tr className="bg-[#FFFBEB]/40">
                    <td className="py-3 px-4 font-medium text-[#B45309] align-top">
                      Optional Matches
                      <div className="text-[11px] font-normal text-[#52525B] mt-0.5">
                        Tracked separately
                      </div>
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-[#B45309] font-medium align-top">
                      {selectedRecord.annotation.optional_matches.length}
                    </td>
                    <td className="py-3 px-4 text-[#111827]">
                      {selectedRecord.annotation.optional_matches.length > 0 ? (
                        <span>
                          {selectedRecord.annotation.optional_matches.join(' · ')}
                        </span>
                      ) : (
                        <span className="text-[#71717A]">None</span>
                      )}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          {/* Alias Normalization Notes */}
          <section className="space-y-3 pt-2 border-t border-[#E5E7EB]">
            <h3 className="text-sm font-semibold text-[#111827]">
              Alias Normalization Log
            </h3>
            {selectedRecord.annotation.normalization_notes.length === 0 ? (
              <p className="text-sm text-[#71717A]">
                No alias transformations applied on this record.
              </p>
            ) : (
              <ul className="space-y-2 text-sm text-[#111827]">
                {selectedRecord.annotation.normalization_notes.map((note, idx) => (
                  <li
                    key={idx}
                    className="py-2.5 px-4 bg-[#F8F8F7] border border-[#E5E7EB] rounded-md leading-relaxed"
                  >
                    {note}
                  </li>
                ))}
              </ul>
            )}

            {selectedRecord.decision.reviewerNote && (
              <div className="py-2.5 px-4 bg-[#EFF6FF] border border-[#BFDBFE] rounded-md text-sm text-[#1E3A8A]">
                <span className="font-medium">Reviewer note: </span>
                {selectedRecord.decision.reviewerNote}
              </div>
            )}
          </section>

          {/* Single-Record JSON Output Toggle */}
          <section className="pt-2 border-t border-[#E5E7EB]">
            <button
              type="button"
              onClick={() => setShowRecordJson((prev) => !prev)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#52525B] hover:text-[#111827] cursor-pointer"
            >
              {showRecordJson ? (
                <ChevronDown className="w-4 h-4" />
              ) : (
                <ChevronRight className="w-4 h-4" />
              )}
              <span>
                {showRecordJson ? 'Hide' : 'Inspect'} Schema JSON for{' '}
                {selectedRecord.raw.jd_id}
              </span>
            </button>

            {showRecordJson && (
              <pre className="mt-3 p-4 bg-[#F8F8F7] border border-[#E5E7EB] rounded-md text-xs font-mono text-[#111827] overflow-x-auto leading-relaxed">
                {JSON.stringify(selectedRecord.annotation, null, 2)}
              </pre>
            )}
          </section>
        </div>
      </article>
    </div>
  );
}
