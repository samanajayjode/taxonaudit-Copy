import { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  ClipboardCheck,
  Download,
  FileJson,
  FileText,
  Lock,
  Menu,
  RotateCcw,
  Scale,
  X,
} from 'lucide-react';
import { AuditWorkbench } from './components/AuditWorkbench';
import { FinalReportView } from './components/FinalReportView';
import { HumanReviewQueue } from './components/HumanReviewQueue';
import { MetricsView } from './components/MetricsView';
import { TaxonomyDrawer } from './components/TaxonomyDrawer';
import { ValidationJsonView } from './components/ValidationJsonView';
import {
  buildValidationSummary,
  evaluateAllRecords,
  getDefaultDecision,
  isMetricsGateUnlocked,
  isReadyForDatasetSignOff,
  serializeAnnotationsJson,
} from './engine/evaluator';
import type { DatasetSignOff, ReviewDecision, WorkspaceView } from './types/audit';

const STORAGE_KEY = 'taxonaudit_review_state_v1';

interface PersistedState {
  decisions: Record<string, ReviewDecision>;
  isMetricsUnlocked: boolean;
  datasetSignOff?: DatasetSignOff;
}

function loadPersistedState(): {
  decisions: Record<string, ReviewDecision>;
  datasetSignOff: DatasetSignOff;
} {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return { decisions: {}, datasetSignOff: { signedOff: false } };
    }
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    const decisions =
      parsed.decisions && typeof parsed.decisions === 'object' ? parsed.decisions : {};
    const datasetSignOff: DatasetSignOff =
      parsed.datasetSignOff && typeof parsed.datasetSignOff === 'object'
        ? {
            signedOff: Boolean(parsed.datasetSignOff.signedOff),
            signedOffAt: parsed.datasetSignOff.signedOffAt,
            reviewerStatement: parsed.datasetSignOff.reviewerStatement,
          }
        : { signedOff: Boolean(parsed.isMetricsUnlocked) };
    return { decisions, datasetSignOff };
  } catch {
    return { decisions: {}, datasetSignOff: { signedOff: false } };
  }
}

const VIEW_LABELS: Record<WorkspaceView, string> = {
  audit: 'Annotation Audit (50 Records)',
  review: 'Human Review Queue',
  validation: 'Validation & JSON Output',
  metrics: 'Aggregate Metrics',
  report: 'Final Evaluation Report',
};

export default function App() {
  const initial = useMemo(() => loadPersistedState(), []);

  const [activeView, setActiveView] = useState<WorkspaceView>('audit');
  const [selectedJdId, setSelectedJdId] = useState<string>('JD001');
  const [focusedReviewJdId, setFocusedReviewJdId] = useState<string | null>(null);
  const [decisions, setDecisions] = useState<Record<string, ReviewDecision>>(
    initial.decisions
  );
  const [datasetSignOff, setDatasetSignOff] = useState<DatasetSignOff>(
    initial.datasetSignOff
  );
  const [isTaxonomyOpen, setIsTaxonomyOpen] = useState<boolean>(false);
  const [isMobileNavOpen, setIsMobileNavOpen] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    try {
      const payload: PersistedState = {
        decisions,
        isMetricsUnlocked: datasetSignOff.signedOff,
        datasetSignOff,
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }, [decisions, datasetSignOff]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((curr) => (curr === msg ? null : curr));
    }, 2400);
  };

  const evaluatedRecords = useMemo(() => evaluateAllRecords(decisions), [decisions]);
  const validationSummary = useMemo(
    () => buildValidationSummary(evaluatedRecords),
    [evaluatedRecords]
  );

  const pendingReviewCount = validationSummary.recordsRequiringHumanReview;
  const readyForSignOff = isReadyForDatasetSignOff(validationSummary);
  const metricsUnlocked = isMetricsGateUnlocked(validationSummary, datasetSignOff);

  // Automatically revoke dataset sign-off if prerequisites become unsatisfied
  useEffect(() => {
    if (!readyForSignOff && datasetSignOff.signedOff) {
      setDatasetSignOff({ signedOff: false });
    }
  }, [readyForSignOff, datasetSignOff.signedOff]);

  const updateDecision = (
    jdId: string,
    updater: (prev: ReviewDecision) => ReviewDecision
  ) => {
    setDecisions((prev) => {
      const current = prev[jdId] ?? getDefaultDecision();
      return {
        ...prev,
        [jdId]: updater(current),
      };
    });
  };

  const handleSetAliasOverride = (
    jdId: string,
    rawTag: string,
    canonical: string | null
  ) => {
    updateDecision(jdId, (prev) => ({
      ...prev,
      aliasOverrides: {
        ...prev.aliasOverrides,
        [rawTag]: canonical,
      },
    }));
  };

  const handleSetReviewerNote = (jdId: string, note: string) => {
    updateDecision(jdId, (prev) => ({
      ...prev,
      reviewerNote: note,
    }));
  };

  const handleResolveRecord = (jdId: string, resolved: boolean) => {
    updateDecision(jdId, (prev) => ({
      ...prev,
      resolved,
      resolvedAt: resolved ? new Date().toISOString() : undefined,
    }));
    showToast(
      resolved ? `${jdId} signed off as reviewed.` : `${jdId} reopened for review.`
    );
  };

  const handleToggleManualFlag = (jdId: string) => {
    updateDecision(jdId, (prev) => ({
      ...prev,
      manualFlag: true,
      resolved: false,
    }));
    setFocusedReviewJdId(jdId);
    showToast(`${jdId} flagged for human review.`);
  };

  const handleRemoveManualFlag = (jdId: string) => {
    updateDecision(jdId, (prev) => ({
      ...prev,
      manualFlag: false,
      resolved: false,
    }));
    showToast(`Manual flag removed from ${jdId}.`);
  };

  const handleOpenInReviewQueue = (jdId: string) => {
    setFocusedReviewJdId(jdId);
    setActiveView('review');
  };

  const handleInspectJd = (jdId: string) => {
    setSelectedJdId(jdId);
    setActiveView('audit');
  };

  const handleSignOffDataset = (statement: string) => {
    if (!isReadyForDatasetSignOff(validationSummary)) {
      showToast('Cannot sign off: all 50 records and 6/6 invariants must pass first.');
      setActiveView(pendingReviewCount > 0 ? 'review' : 'validation');
      return;
    }
    setDatasetSignOff({
      signedOff: true,
      signedOffAt: new Date().toISOString(),
      reviewerStatement: statement,
    });
    setActiveView('metrics');
    showToast('Dataset sign-off recorded. Aggregate metrics unlocked.');
  };

  const handleGoToDatasetSignOff = () => {
    setActiveView('metrics');
  };

  const handleRelockMetrics = () => {
    setDatasetSignOff({ signedOff: false });
    showToast('Dataset sign-off revoked. Aggregate metrics locked.');
  };

  const handleDownloadJson = () => {
    const json = serializeAnnotationsJson(evaluatedRecords);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'skill-extraction-annotations-50.json';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast('Downloaded skill-extraction-annotations-50.json');
  };

  const handleCopyJson = () => {
    const json = serializeAnnotationsJson(evaluatedRecords);
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(json).then(
        () => showToast('Copied 50-record JSON payload to clipboard.'),
        () => showToast('Clipboard write unavailable in this context.')
      );
    }
  };

  const handleResetAudit = () => {
    setDecisions({});
    setDatasetSignOff({ signedOff: false });
    setFocusedReviewJdId(null);
    showToast('Reset all review decisions to initial independent audit.');
  };

  const navItems: {
    id: WorkspaceView;
    label: string;
    icon: typeof ClipboardCheck;
    meta?: string;
    locked?: boolean;
  }[] = [
    {
      id: 'audit',
      label: 'Annotation Audit',
      icon: ClipboardCheck,
      meta: '50',
    },
    {
      id: 'review',
      label: 'Human Review',
      icon: Scale,
      meta: pendingReviewCount > 0 ? String(pendingReviewCount) : 'Done',
    },
    {
      id: 'validation',
      label: 'Validation & JSON',
      icon: FileJson,
    },
    {
      id: 'metrics',
      label: 'Aggregate Metrics',
      icon: BarChart3,
      locked: !metricsUnlocked,
      meta: !metricsUnlocked && readyForSignOff ? 'Sign off' : undefined,
    },
    {
      id: 'report',
      label: 'Final Report',
      icon: FileText,
      locked: !metricsUnlocked,
    },
  ];

  const hasCustomDecisions =
    Object.keys(decisions).length > 0 || datasetSignOff.signedOff;

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#F8F8F7] border-r border-[#E5E7EB]">
      {/* Brand Wordmark */}
      <div className="h-14 px-5 flex items-center justify-between border-b border-[#E5E7EB] shrink-0">
        <button
          type="button"
          onClick={() => {
            setActiveView('audit');
            setIsMobileNavOpen(false);
          }}
          className="text-base font-bold tracking-tight text-[#111827] whitespace-nowrap shrink-0 cursor-pointer"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          TaxonAudit
        </button>
        <button
          type="button"
          onClick={() => setIsMobileNavOpen(false)}
          aria-label="Close navigation menu"
          className="md:hidden p-1 text-[#52525B] hover:text-[#111827]"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Primary Workspace Navigation */}
      <nav aria-label="Workspace Views" className="p-3 space-y-1 flex-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setActiveView(item.id);
                setIsMobileNavOpen(false);
              }}
              className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                active
                  ? 'bg-[#FFFFFF] text-[#1D4ED8] border border-[#E5E7EB]'
                  : 'text-[#52525B] hover:text-[#111827] hover:bg-[#F3F3F1] border border-transparent'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="truncate">{item.label}</span>
              </span>
              {item.meta ? (
                <span
                  className={`font-mono text-xs tabular-nums shrink-0 ${
                    item.id === 'review' && pendingReviewCount > 0
                      ? 'text-[#B45309] font-semibold'
                      : item.id === 'review'
                      ? 'text-[#15803D]'
                      : item.id === 'metrics'
                      ? 'text-[#1D4ED8] font-medium'
                      : 'text-[#71717A]'
                  }`}
                >
                  {item.meta}
                </span>
              ) : item.locked ? (
                <Lock className="w-3.5 h-3.5 text-[#71717A] shrink-0" aria-label="Locked" />
              ) : null}
            </button>
          );
        })}

        <div className="pt-4 mt-4 border-t border-[#E5E7EB] space-y-1">
          <button
            type="button"
            onClick={() => {
              setIsTaxonomyOpen(true);
              setIsMobileNavOpen(false);
            }}
            className="w-full flex items-center justify-between gap-2 px-3 py-2 text-sm font-medium text-[#52525B] hover:text-[#111827] hover:bg-[#F3F3F1] rounded-md transition-colors whitespace-nowrap cursor-pointer"
          >
            <span className="flex items-center gap-2.5">
              <BookOpen className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Skill Taxonomy</span>
            </span>
            <span className="font-mono text-xs tabular-nums text-[#71717A]">54</span>
          </button>

          {hasCustomDecisions && (
            <button
              type="button"
              onClick={handleResetAudit}
              className="w-full flex items-center gap-2.5 px-3 py-2 text-sm font-medium text-[#52525B] hover:text-[#B91C1C] hover:bg-[#FEF2F2] rounded-md transition-colors whitespace-nowrap cursor-pointer"
            >
              <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Reset Review State</span>
            </button>
          )}
        </div>
      </nav>

      {/* Quiet Corpus Summary Footer */}
      <div className="p-4 border-t border-[#E5E7EB] text-xs text-[#52525B] space-y-1.5">
        <div className="flex items-center justify-between">
          <span>Corpus</span>
          <span className="font-mono tabular-nums text-[#111827]">50 JDs</span>
        </div>
        <div className="flex items-center justify-between">
          <span>Invariants</span>
          <span
            className={`font-medium ${
              validationSummary.allInvariantsPassed
                ? 'text-[#15803D]'
                : 'text-[#B91C1C]'
            }`}
          >
            {validationSummary.allInvariantsPassed ? '6/6 Passed' : 'Check Needed'}
          </span>
        </div>
        <div className="flex items-center justify-between">
          <span>Metrics Gate</span>
          {metricsUnlocked ? (
            <span className="font-medium text-[#15803D]">Unlocked</span>
          ) : readyForSignOff ? (
            <button
              type="button"
              onClick={() => {
                setActiveView('metrics');
                setIsMobileNavOpen(false);
              }}
              className="font-medium text-[#1D4ED8] hover:underline cursor-pointer"
            >
              Awaiting Sign-Off
            </button>
          ) : (
            <span className="text-[#111827]">Locked</span>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="h-screen w-full flex overflow-hidden bg-[#FFFFFF] text-[#111827]">
      {/* Desktop Sidebar */}
      <aside className="hidden md:block w-[252px] shrink-0 h-full">
        {sidebarContent}
      </aside>

      {/* Mobile Sidebar Drawer */}
      {isMobileNavOpen && (
        <div className="fixed inset-0 z-40 flex md:hidden">
          <div
            className="fixed inset-0 bg-[#111827]/25"
            onClick={() => setIsMobileNavOpen(false)}
            aria-hidden="true"
          />
          <div className="relative z-10 w-[264px] max-w-[82vw] h-full">
            {sidebarContent}
          </div>
        </div>
      )}

      {/* Main Workspace Column */}
      <div className="flex-1 flex flex-col min-w-0 h-full">
        {/* Clean Top Header Bar (Breadcrumb left, 1 primary action right) */}
        <header className="h-14 px-4 lg:px-6 border-b border-[#E5E7EB] bg-[#FFFFFF] flex items-center justify-between gap-6 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setIsMobileNavOpen(true)}
              aria-label="Open navigation menu"
              className="md:hidden p-1.5 -ml-1 text-[#52525B] hover:text-[#111827]"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-[#71717A] hidden sm:inline whitespace-nowrap">
                Evaluation Workbench
              </span>
              <span className="text-[#D4D4D8] hidden sm:inline" aria-hidden="true">
                /
              </span>
              <h1 className="font-semibold text-[#111827] truncate">
                {VIEW_LABELS[activeView]}
              </h1>
            </div>
          </div>

          <button
            type="button"
            onClick={handleDownloadJson}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-[#FFFFFF] bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Export JSON</span>
          </button>
        </header>

        {/* Active View Viewport */}
        <main className="flex-1 flex min-h-0 overflow-hidden">
          {activeView === 'audit' && (
            <AuditWorkbench
              records={evaluatedRecords}
              selectedJdId={selectedJdId}
              onSelectJd={setSelectedJdId}
              onToggleManualFlag={handleToggleManualFlag}
              onOpenInReviewQueue={handleOpenInReviewQueue}
            />
          )}

          {activeView === 'review' && (
            <HumanReviewQueue
              records={evaluatedRecords}
              focusedJdId={focusedReviewJdId}
              isMetricsUnlocked={metricsUnlocked}
              onSetAliasOverride={handleSetAliasOverride}
              onSetReviewerNote={handleSetReviewerNote}
              onResolveRecord={handleResolveRecord}
              onRemoveManualFlag={handleRemoveManualFlag}
              onUnlockMetrics={handleGoToDatasetSignOff}
              onInspectRecord={handleInspectJd}
            />
          )}

          {activeView === 'validation' && (
            <ValidationJsonView
              records={evaluatedRecords}
              summary={validationSummary}
              datasetSignOff={datasetSignOff}
              onDownloadJson={handleDownloadJson}
              onCopyJson={handleCopyJson}
              onInspectJd={handleInspectJd}
              onSignOffDataset={handleSignOffDataset}
              onOpenMetrics={() => setActiveView('metrics')}
              onOpenReviewQueue={() => setActiveView('review')}
            />
          )}

          {activeView === 'metrics' && (
            <MetricsView
              records={evaluatedRecords}
              summary={validationSummary}
              datasetSignOff={datasetSignOff}
              onSignOffDataset={handleSignOffDataset}
              onRelockMetrics={handleRelockMetrics}
              onNavigateToReview={() => setActiveView('review')}
              onNavigateToValidation={() => setActiveView('validation')}
            />
          )}

          {activeView === 'report' && (
            <FinalReportView
              records={evaluatedRecords}
              summary={validationSummary}
              datasetSignOff={datasetSignOff}
              onInspectJd={handleInspectJd}
              onNavigateToMetrics={() => setActiveView('metrics')}
              onNavigateToReview={() => setActiveView('review')}
              onNotify={showToast}
            />
          )}
        </main>
      </div>

      {/* Skill Taxonomy Reference Drawer */}
      <TaxonomyDrawer
        isOpen={isTaxonomyOpen}
        onClose={() => setIsTaxonomyOpen(false)}
        records={evaluatedRecords}
      />

      {/* Quiet Editorial Confirmation Toast */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 px-4 py-2.5 bg-[#111827] text-[#FFFFFF] text-xs font-medium rounded-md shadow-sm"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}
