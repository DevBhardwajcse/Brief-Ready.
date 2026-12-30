'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckSquare,
  FileSearch,
  GitCompare,
  MessageSquare,
  ArrowRight,
} from 'lucide-react';
import { TopBar } from './TopBar';
import { SourceEvidencePane } from './SourceEvidencePane';
import { AuditTab } from './AuditTab';
import { ChecklistTab } from './ChecklistTab';
import { QuestionsTab } from './QuestionsTab';
import { GenericCompareTab } from './GenericCompareTab';
import { HistoryDrawer } from './HistoryDrawer';
import { PrintBriefView } from './PrintBriefView';
import { STRESS_TEST_PRESETS, findPresetById } from '@/lib/data/presets';
import {
  rehydrateAuditState,
  scrubPiiLocally,
} from '@/lib/utils/piiScrubber';
import {
  recomputeOffsetsAfterRehydration,
  verifyAuditQuotes,
} from '@/lib/utils/quoteVerifier';
import { computeReadinessScore } from '@/lib/utils/readinessScore';
import {
  downloadMarkdownFile,
  formatClientQuestionsPlainText,
  formatFullBriefMarkdown,
} from '@/lib/utils/exporters';
import {
  deleteDraft,
  deriveDraftTitle,
  loadDrafts,
  purgeAllLocalData,
  saveDraft,
} from '@/lib/utils/storage';
import type {
  AuditedBriefState,
  AuditResponse,
  DeliverableStatus,
  KickoffPillar,
  LeftPaneMode,
  ProjectType,
  QuestionTone,
  SavedDraft,
  ScopeDelta,
  WorkspaceTab,
} from '@/lib/types/brief';

function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function BriefReadyWorkspace() {
  const [hydrated, setHydrated] = useState(false);
  const [drafts, setDrafts] = useState<SavedDraft[]>([]);
  const [draftId, setDraftId] = useState<string>(() => makeId('draft'));
  const [createdAt, setCreatedAt] = useState<string>(() =>
    new Date().toISOString()
  );

  const [activePresetId, setActivePresetId] = useState<string | null>(null);
  const [rawText, setRawText] = useState('');
  const [followUpText, setFollowUpText] = useState('');
  const [projectType, setProjectType] = useState<ProjectType>('General');
  const [tone, setTone] = useState<QuestionTone>('Direct Agency');
  const [deepAudit, setDeepAudit] = useState(false);
  const [piiScrubEnabled, setPiiScrubEnabled] = useState(true);

  const [leftPaneMode, setLeftPaneMode] = useState<LeftPaneMode>('edit');
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('audit');
  const [selectedPillar, setSelectedPillar] = useState<KickoffPillar | null>(
    null
  );
  const [activeHighlightId, setActiveHighlightId] = useState<string | null>(
    null
  );
  const [followUpOpen, setFollowUpOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);

  const [audit, setAudit] = useState<AuditedBriefState | null>(null);
  const [scopeDelta, setScopeDelta] = useState<ScopeDelta | null>(null);
  const [genericText, setGenericText] = useState<string | null>(null);
  const [compareLoading, setCompareLoading] = useState(false);
  const [compareError, setCompareError] = useState<string | null>(null);

  const [isAuditing, setIsAuditing] = useState(false);
  const [auditElapsedSec, setAuditElapsedSec] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Memory-only token map — NEVER persisted to localStorage
  const tokenMapRef = useRef<Map<string, string>>(new Map());
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToastMsg(null);
    }, 3200);
  }, []);

  // Load latest draft from localStorage on client mount
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const loaded = loadDrafts();
      setDrafts(loaded);
      if (loaded.length > 0) {
        const latest = loaded[0];
        setDraftId(latest.id);
        setCreatedAt(latest.createdAt);
        setActivePresetId(latest.presetId);
        setProjectType(latest.projectType);
        setTone(latest.tone);
        setDeepAudit(latest.deepAudit);
        setRawText(latest.rawText);
        setFollowUpText(latest.followUpText);
        setAudit(latest.audit);
        setGenericText(latest.genericComparisonText);
        setScopeDelta(latest.scopeDelta);
        if (latest.audit) {
          setLeftPaneMode('evidence');
        }
        if (latest.followUpText.trim()) {
          setFollowUpOpen(true);
        }
      }
      setHydrated(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  // Live elapsed timer while auditing
  useEffect(() => {
    if (!isAuditing) return;
    const start = performance.now();
    const id = window.setInterval(() => {
      setAuditElapsedSec((performance.now() - start) / 1000);
    }, 100);
    return () => window.clearInterval(id);
  }, [isAuditing]);

  // Live local PII mask preview report
  const privacyReport = useMemo(() => {
    if (!piiScrubEnabled || (!rawText.trim() && !followUpText.trim())) {
      return null;
    }
    return scrubPiiLocally(rawText, followUpText).report;
  }, [piiScrubEnabled, rawText, followUpText]);

  // Deterministic live readiness calculation
  const readiness = useMemo(() => {
    if (!audit) return null;
    return computeReadinessScore({
      confirmedRequirements: audit.confirmedRequirements,
      unclearWording: audit.unclearWording,
      missingDecisions: audit.missingDecisions,
    });
  }, [audit]);

  // Persist current draft to localStorage (debounced; never stores tokenMap)
  useEffect(() => {
    if (!hydrated) return;
    if (!rawText.trim() && !audit) return;

    const timer = window.setTimeout(() => {
      const presetName = findPresetById(activePresetId)?.name ?? null;
      const draftRecord: SavedDraft = {
        id: draftId,
        title: deriveDraftTitle(rawText, presetName),
        createdAt,
        updatedAt: new Date().toISOString(),
        presetId: activePresetId,
        projectType,
        tone,
        deepAudit,
        rawText,
        followUpText,
        audit,
        readinessScore: readiness?.score ?? null,
        riskBand: readiness?.band ?? null,
        genericComparisonText: genericText,
        scopeDelta,
      };

      const nextList = saveDraft(draftRecord);
      setDrafts(nextList);
    }, 120);

    return () => window.clearTimeout(timer);
  }, [
    hydrated,
    draftId,
    createdAt,
    activePresetId,
    projectType,
    tone,
    deepAudit,
    rawText,
    followUpText,
    audit,
    readiness,
    genericText,
    scopeDelta,
  ]);

  const handleSelectPreset = useCallback(
    (presetId: string) => {
      const preset = findPresetById(presetId);
      if (!preset) return;
      setDraftId(makeId('draft'));
      setCreatedAt(new Date().toISOString());
      setActivePresetId(preset.id);
      setProjectType(preset.projectType);
      setRawText(preset.initialText);
      setFollowUpText('');
      setAudit(null);
      setScopeDelta(null);
      setGenericText(null);
      setCompareError(null);
      setSelectedPillar(null);
      setActiveHighlightId(null);
      setErrorMessage(null);
      setLeftPaneMode('edit');
      setActiveTab('audit');
      setFollowUpOpen(false);
      tokenMapRef.current = new Map();
      showToast(`Loaded "${preset.name}". Click Audit and Ground Scope.`);
    },
    [showToast]
  );

  const handleClearDraft = useCallback(() => {
    setDraftId(makeId('draft'));
    setCreatedAt(new Date().toISOString());
    setActivePresetId(null);
    setRawText('');
    setFollowUpText('');
    setAudit(null);
    setScopeDelta(null);
    setGenericText(null);
    setCompareError(null);
    setSelectedPillar(null);
    setActiveHighlightId(null);
    setErrorMessage(null);
    setLeftPaneMode('edit');
    setFollowUpOpen(false);
    tokenMapRef.current = new Map();
  }, []);

  const handleRunAudit = useCallback(
    async (isReAudit: boolean) => {
      if (rawText.trim().length < 10) {
        setErrorMessage(
          'Please paste at least 10 characters of client request text before auditing.'
        );
        return;
      }

      const previousReadiness =
        isReAudit && audit
          ? computeReadinessScore({
              confirmedRequirements: audit.confirmedRequirements,
              unclearWording: audit.unclearWording,
              missingDecisions: audit.missingDecisions,
            })
          : null;

      setAuditElapsedSec(0);
      setIsAuditing(true);
      setErrorMessage(null);

      try {
        const effectiveFollowUp = isReAudit ? followUpText.trim() : '';
        let payloadRaw = rawText;
        let payloadFollowUp = effectiveFollowUp;
        let localMap = new Map<string, string>();

        if (piiScrubEnabled) {
          const scrubbed = scrubPiiLocally(rawText, effectiveFollowUp);
          payloadRaw = scrubbed.report.scrubbedInitial;
          payloadFollowUp = scrubbed.report.scrubbedFollowUp;
          localMap = scrubbed.tokenMap;
        }
        tokenMapRef.current = localMap;

        const sanitizedPayloadPreview = {
          rawText: payloadRaw,
          ...(payloadFollowUp ? { followUpText: payloadFollowUp } : {}),
          projectType,
          tone,
          deepAudit,
        };

        const res = await fetch('/api/audit', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(sanitizedPayloadPreview),
        });

        const data = (await res.json()) as {
          audit?: AuditResponse;
          meta?: {
            modelUsed?: string;
            latencyMs?: number;
            deepAudit?: boolean;
          };
          error?: string;
        };

        if (!res.ok || !data.audit) {
          setErrorMessage(
            data.error ?? 'Audit failed. Your draft text has been preserved.'
          );
          return;
        }

        // Verify verbatim quotes against the exact text sent to the model
        const verified = verifyAuditQuotes(
          data.audit,
          payloadRaw,
          payloadFollowUp
        );

        let nextState: AuditedBriefState = {
          projectSummary: data.audit.project_summary,
          confirmedRequirements: verified.confirmedRequirements,
          unclearWording: verified.unclearWording,
          missingDecisions: data.audit.missing_decisions,
          refusedAssumptions: data.audit.refused_assumptions,
          deliverables: data.audit.deliverables.map((d) => ({
            ...d,
            checked: false,
          })),
          clientQuestions: data.audit.client_questions,
          modelUsed: data.meta?.modelUsed,
          latencyMs: data.meta?.latencyMs,
          auditedAt: new Date().toISOString(),
          deepAuditUsed: deepAudit,
          sanitizedPayloadPreview,
        };

        // Rehydrate tokens back in memory and re-align highlight offsets to original display text
        if (piiScrubEnabled && localMap.size > 0) {
          nextState = rehydrateAuditState(nextState, localMap);
          const realigned = recomputeOffsetsAfterRehydration(
            nextState.confirmedRequirements,
            nextState.unclearWording,
            rawText,
            effectiveFollowUp
          );
          nextState = {
            ...nextState,
            confirmedRequirements: realigned.confirmedRequirements,
            unclearWording: realigned.unclearWording,
          };
        }

        const newReadiness = computeReadinessScore({
          confirmedRequirements: nextState.confirmedRequirements,
          unclearWording: nextState.unclearWording,
          missingDecisions: nextState.missingDecisions,
        });

        if (previousReadiness) {
          setScopeDelta({
            previousScore: previousReadiness.score,
            newScore: newReadiness.score,
            delta: newReadiness.score - previousReadiness.score,
            previousConfirmedPillars: previousReadiness.confirmedPillarsCount,
            newConfirmedPillars: newReadiness.confirmedPillarsCount,
            pillarsResolved: Math.max(
              0,
              newReadiness.confirmedPillarsCount -
                previousReadiness.confirmedPillarsCount
            ),
          });
          showToast(
            `Re-audited! Scope readiness updated from ${previousReadiness.score}% to ${newReadiness.score}%.`
          );
        } else {
          setScopeDelta(null);
          showToast(
            `Audit complete: ${newReadiness.verifiedQuotesCount}/${newReadiness.totalQuotesCount} quotes verified verbatim.`
          );
        }

        setAudit(nextState);
        setGenericText(null);
        setCompareError(null);
        setLeftPaneMode('evidence');
        setActiveTab('audit');
        setActiveHighlightId(null);
      } catch {
        setErrorMessage(
          'Network error while running the audit. Your draft text is safe.'
        );
      } finally {
        setIsAuditing(false);
        setAuditElapsedSec(0);
      }
    },
    [
      rawText,
      followUpText,
      audit,
      piiScrubEnabled,
      projectType,
      tone,
      deepAudit,
      showToast,
    ]
  );

  const handleRunCompare = useCallback(async () => {
    if (!rawText.trim()) return;
    setCompareLoading(true);
    setCompareError(null);
    try {
      const combined = followUpText.trim()
        ? `${rawText.trim()}\n\nFollow-up:\n${followUpText.trim()}`
        : rawText.trim();

      let payloadText = combined;
      let localMap = new Map<string, string>();
      if (piiScrubEnabled) {
        const scrubbed = scrubPiiLocally(combined, '');
        payloadText = scrubbed.report.scrubbedInitial;
        localMap = scrubbed.tokenMap;
      }

      const res = await fetch('/api/compare-generic', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rawText: payloadText }),
      });
      const data = (await res.json()) as {
        genericResponse?: string;
        error?: string;
      };
      if (!res.ok || !data.genericResponse) {
        setCompareError(
          data.error ?? 'Could not generate generic AI comparison.'
        );
        return;
      }

      // Restore any scrubbed tokens locally
      let output = data.genericResponse;
      if (localMap.size > 0) {
        for (const [token, orig] of localMap.entries()) {
          output = output.split(token).join(orig);
        }
      }
      setGenericText(output);
    } catch {
      setCompareError('Network error while generating comparison.');
    } finally {
      setCompareLoading(false);
    }
  }, [rawText, followUpText, piiScrubEnabled]);

  // Cross-pane jump handlers
  const handleSelectEvidenceSpan = useCallback((itemId: string) => {
    setActiveTab('audit');
    setSelectedPillar(null);
    setActiveHighlightId(itemId);
  }, []);

  const handleJumpToEvidence = useCallback((itemId: string) => {
    setLeftPaneMode('evidence');
    setActiveHighlightId(itemId);
  }, []);

  // Inline mutation helpers
  const mutateAudit = useCallback(
    (updater: (prev: AuditedBriefState) => AuditedBriefState) => {
      setAudit((prev) => (prev ? updater(prev) : prev));
    },
    []
  );

  const handleCopyText = useCallback(
    async (text: string, label: string) => {
      try {
        await navigator.clipboard.writeText(text);
        showToast(label);
      } catch {
        showToast('Clipboard permission blocked. Copy manually from preview.');
      }
    },
    [showToast]
  );

  const handleCopyQuestions = useCallback(() => {
    if (!audit) return;
    const text = formatClientQuestionsPlainText(
      audit.clientQuestions,
      tone,
      'top5'
    );
    void handleCopyText(text, 'Copied Top 5 client questions to clipboard.');
  }, [audit, tone, handleCopyText]);

  const handleCopyFullMarkdown = useCallback(() => {
    if (!audit || !readiness) return;
    const md = formatFullBriefMarkdown(audit, readiness, tone);
    void handleCopyText(md, 'Copied full Markdown specification to clipboard.');
  }, [audit, readiness, tone, handleCopyText]);

  const handleDownloadMarkdown = useCallback(() => {
    if (!audit || !readiness) return;
    const md = formatFullBriefMarkdown(audit, readiness, tone);
    downloadMarkdownFile(md);
    showToast('Downloaded Markdown brief.');
  }, [audit, readiness, tone, showToast]);

  const handlePrintBrief = useCallback(() => {
    if (!audit || !readiness) return;
    window.print();
  }, [audit, readiness]);

  const handleLoadDraft = useCallback(
    (draft: SavedDraft) => {
      setDraftId(draft.id);
      setCreatedAt(draft.createdAt);
      setActivePresetId(draft.presetId);
      setProjectType(draft.projectType);
      setTone(draft.tone);
      setDeepAudit(draft.deepAudit);
      setRawText(draft.rawText);
      setFollowUpText(draft.followUpText);
      setAudit(draft.audit);
      setGenericText(draft.genericComparisonText);
      setScopeDelta(draft.scopeDelta);
      setSelectedPillar(null);
      setActiveHighlightId(null);
      setLeftPaneMode(draft.audit ? 'evidence' : 'edit');
      setActiveTab('audit');
      setFollowUpOpen(Boolean(draft.followUpText.trim()));
      showToast(`Loaded draft "${draft.title}".`);
    },
    [showToast]
  );

  const handleDeleteDraft = useCallback(
    (id: string) => {
      const updated = deleteDraft(id);
      setDrafts(updated);
      if (id === draftId) {
        handleClearDraft();
      }
      showToast('Draft deleted.');
    },
    [draftId, handleClearDraft, showToast]
  );

  const handlePurgeAll = useCallback(() => {
    purgeAllLocalData();
    setDrafts([]);
    handleClearDraft();
    showToast('All local drafts purged from this browser.');
  }, [handleClearDraft, showToast]);

  return (
    <div className="min-h-screen bg-canvas text-ink-primary flex flex-col lg:h-screen lg:overflow-hidden">
      <TopBar
        activePresetId={activePresetId}
        onSelectPreset={handleSelectPreset}
        draftCount={drafts.length}
        onOpenHistory={() => setHistoryOpen(true)}
        piiScrubEnabled={piiScrubEnabled}
        onTogglePiiScrub={() => setPiiScrubEnabled((p) => !p)}
        privacyReport={privacyReport}
        audit={audit}
        readiness={readiness}
        onCopyQuestions={handleCopyQuestions}
        onCopyFullMarkdown={handleCopyFullMarkdown}
        onDownloadMarkdown={handleDownloadMarkdown}
        onPrintBrief={handlePrintBrief}
      />

      {/* Split-Pane Main Area */}
      <main className="no-print flex flex-1 flex-col lg:flex-row lg:overflow-hidden">
        <SourceEvidencePane
          rawText={rawText}
          onChangeRawText={(text) => {
            setRawText(text);
            if (errorMessage) setErrorMessage(null);
          }}
          followUpText={followUpText}
          onChangeFollowUpText={setFollowUpText}
          projectType={projectType}
          onChangeProjectType={setProjectType}
          tone={tone}
          onChangeTone={setTone}
          deepAudit={deepAudit}
          onChangeDeepAudit={setDeepAudit}
          leftPaneMode={leftPaneMode}
          onChangeLeftPaneMode={setLeftPaneMode}
          audit={audit}
          activePresetId={activePresetId}
          isAuditing={isAuditing}
          auditElapsedSec={auditElapsedSec}
          errorMessage={errorMessage}
          onDismissError={() => setErrorMessage(null)}
          onRunAudit={handleRunAudit}
          activeHighlightId={activeHighlightId}
          onSelectEvidenceSpan={handleSelectEvidenceSpan}
          onClearDraft={handleClearDraft}
          onToast={showToast}
          followUpOpen={followUpOpen}
          onToggleFollowUp={() => setFollowUpOpen((prev) => !prev)}
        />

        {/* Right Pane: 4-Tab Structured Brief */}
        <section className="flex flex-1 flex-col bg-canvas lg:overflow-hidden">
          {audit && readiness ? (
            <>
              {/* Tab Bar */}
              <div
                role="tablist"
                aria-label="Brief Workspace Views"
                className="flex items-center overflow-x-auto border-b border-hairline bg-surface px-4"
              >
                <TabButton
                  active={activeTab === 'audit'}
                  onClick={() => setActiveTab('audit')}
                  icon={<FileSearch className="h-3.5 w-3.5" />}
                  label="Scope Audit"
                  count={
                    audit.confirmedRequirements.length +
                    audit.unclearWording.length +
                    audit.missingDecisions.length
                  }
                />
                <TabButton
                  active={activeTab === 'checklist'}
                  onClick={() => setActiveTab('checklist')}
                  icon={<CheckSquare className="h-3.5 w-3.5" />}
                  label="Deliverable Checklist"
                  count={audit.deliverables.length}
                />
                <TabButton
                  active={activeTab === 'questions'}
                  onClick={() => setActiveTab('questions')}
                  icon={<MessageSquare className="h-3.5 w-3.5" />}
                  label="Client Questions"
                  count={audit.clientQuestions.length}
                />
                <TabButton
                  active={activeTab === 'compare'}
                  onClick={() => setActiveTab('compare')}
                  icon={<GitCompare className="h-3.5 w-3.5" />}
                  label="Compare vs. Generic AI"
                />
              </div>

              {/* Active Tab Panel */}
              <div className="flex-1 overflow-y-auto p-4 lg:p-6">
                {activeTab === 'audit' && (
                  <AuditTab
                    audit={audit}
                    readiness={readiness}
                    scopeDelta={scopeDelta}
                    selectedPillar={selectedPillar}
                    onSelectPillar={setSelectedPillar}
                    activeHighlightId={activeHighlightId}
                    onJumpToEvidence={handleJumpToEvidence}
                    onUpdateConfirmedStatement={(id, statement) =>
                      mutateAudit((prev) => ({
                        ...prev,
                        confirmedRequirements: prev.confirmedRequirements.map(
                          (r) => (r.id === id ? { ...r, statement } : r)
                        ),
                      }))
                    }
                    onDeleteConfirmed={(id) =>
                      mutateAudit((prev) => ({
                        ...prev,
                        confirmedRequirements:
                          prev.confirmedRequirements.filter((r) => r.id !== id),
                      }))
                    }
                    onAddConfirmed={(pillar, statement) =>
                      mutateAudit((prev) => ({
                        ...prev,
                        confirmedRequirements: [
                          ...prev.confirmedRequirements,
                          {
                            id: makeId('req'),
                            pillar,
                            statement,
                            source_quote: '',
                            source_message: 'followup',
                            verified: true,
                            manuallyAdded: true,
                            matchStart: null,
                            matchEnd: null,
                            matchedSource: null,
                          },
                        ],
                      }))
                    }
                    onPromoteAmbiguity={(id, pillar, clarifiedStatement) =>
                      mutateAudit((prev) => {
                        const amb = prev.unclearWording.find((u) => u.id === id);
                        return {
                          ...prev,
                          unclearWording: prev.unclearWording.filter(
                            (u) => u.id !== id
                          ),
                          confirmedRequirements: [
                            ...prev.confirmedRequirements,
                            {
                              id: makeId('req'),
                              pillar,
                              statement: clarifiedStatement,
                              source_quote: amb?.source_quote ?? '',
                              source_message: amb?.matchedSource ?? 'initial',
                              verified: true,
                              manuallyAdded: true,
                              matchStart: null,
                              matchEnd: null,
                              matchedSource: null,
                            },
                          ],
                        };
                      })
                    }
                    onDismissAmbiguity={(id) =>
                      mutateAudit((prev) => ({
                        ...prev,
                        unclearWording: prev.unclearWording.filter(
                          (u) => u.id !== id
                        ),
                      }))
                    }
                    onRecordMissingDecision={(id, decisionText) =>
                      mutateAudit((prev) => {
                        const gap = prev.missingDecisions.find(
                          (m) => m.id === id
                        );
                        if (!gap) return prev;
                        return {
                          ...prev,
                          missingDecisions: prev.missingDecisions.filter(
                            (m) => m.id !== id
                          ),
                          confirmedRequirements: [
                            ...prev.confirmedRequirements,
                            {
                              id: makeId('req'),
                              pillar: gap.pillar,
                              statement: decisionText,
                              source_quote: '',
                              source_message: 'followup',
                              verified: true,
                              manuallyAdded: true,
                              matchStart: null,
                              matchEnd: null,
                              matchedSource: null,
                            },
                          ],
                        };
                      })
                    }
                  />
                )}

                {activeTab === 'checklist' && (
                  <ChecklistTab
                    deliverables={audit.deliverables}
                    onToggleChecked={(id) =>
                      mutateAudit((prev) => ({
                        ...prev,
                        deliverables: prev.deliverables.map((d) =>
                          d.id === id ? { ...d, checked: !d.checked } : d
                        ),
                      }))
                    }
                    onUpdateDeliverable={(id, patch) =>
                      mutateAudit((prev) => ({
                        ...prev,
                        deliverables: prev.deliverables.map((d) =>
                          d.id === id ? { ...d, ...patch } : d
                        ),
                      }))
                    }
                    onDeleteDeliverable={(id) =>
                      mutateAudit((prev) => ({
                        ...prev,
                        deliverables: prev.deliverables.filter(
                          (d) => d.id !== id
                        ),
                      }))
                    }
                    onAddDeliverable={(
                      title: string,
                      status: DeliverableStatus,
                      dod: string
                    ) =>
                      mutateAudit((prev) => ({
                        ...prev,
                        deliverables: [
                          ...prev.deliverables,
                          {
                            id: makeId('del'),
                            title,
                            status,
                            definition_of_done: dod,
                            checked: false,
                          },
                        ],
                      }))
                    }
                  />
                )}

                {activeTab === 'questions' && (
                  <QuestionsTab
                    questions={audit.clientQuestions}
                    tone={tone}
                    onUpdateQuestion={(id, question) =>
                      mutateAudit((prev) => ({
                        ...prev,
                        clientQuestions: prev.clientQuestions.map((q) =>
                          q.id === id ? { ...q, question } : q
                        ),
                      }))
                    }
                    onDeleteQuestion={(id) =>
                      mutateAudit((prev) => ({
                        ...prev,
                        clientQuestions: prev.clientQuestions.filter(
                          (q) => q.id !== id
                        ),
                      }))
                    }
                    onAddQuestion={(pillar, question) =>
                      mutateAudit((prev) => ({
                        ...prev,
                        clientQuestions: [
                          ...prev.clientQuestions,
                          {
                            id: makeId('q'),
                            question,
                            priority: 'extended',
                            linked_pillar: pillar,
                          },
                        ],
                      }))
                    }
                    onCopyText={(text) =>
                      void handleCopyText(
                        text,
                        'Copied client clarification questions.'
                      )
                    }
                  />
                )}

                {activeTab === 'compare' && (
                  <GenericCompareTab
                    rawText={rawText}
                    followUpText={followUpText}
                    audit={audit}
                    readiness={readiness}
                    genericText={genericText}
                    isLoading={compareLoading}
                    error={compareError}
                    onRunCompare={() => void handleRunCompare()}
                  />
                )}
              </div>
            </>
          ) : (
            /* Clean Empty Onboarding State with 4 Stress-Test Preset Cards */
            <div className="flex flex-1 flex-col justify-center overflow-y-auto p-6 lg:p-10">
              <div className="mx-auto w-full max-w-2xl">
                <p className="font-mono text-[10px] font-semibold tracking-[0.14em] text-ink-muted uppercase">
                  Zero-Login Grounded Scoping Workspace
                </p>
                <h1 className="mt-2 font-display text-2xl font-bold tracking-[-0.02em] text-ink-primary sm:text-3xl">
                  Separate client facts from guesswork before you quote or code.
                </h1>
                <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
                  Paste any vague chat message, email, or screenshot on the left.
                  Every confirmed requirement must pass an exact verbatim quote
                  check. Load a realistic stress-test case below to see it work:
                </p>

                <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {STRESS_TEST_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => handleSelectPreset(preset.id)}
                      className="group flex flex-col items-start justify-between border border-hairline bg-surface p-4 text-left transition-colors hover:border-strong hover:bg-subtle"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-[10px] font-semibold text-ink-muted uppercase">
                            {preset.projectType}
                          </span>
                          <ArrowRight className="h-3.5 w-3.5 text-ink-muted transition-transform group-hover:translate-x-0.5 group-hover:text-ink-primary" />
                        </div>
                        <h2 className="mt-1.5 font-display text-sm font-bold text-ink-primary">
                          {preset.name}
                        </h2>
                        <p className="mt-1 text-xs leading-relaxed text-ink-secondary">
                          {preset.description}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </section>
      </main>

      <HistoryDrawer
        open={historyOpen}
        drafts={drafts}
        activeDraftId={draftId}
        onClose={() => setHistoryOpen(false)}
        onLoadDraft={handleLoadDraft}
        onDeleteDraft={handleDeleteDraft}
        onPurgeAll={handlePurgeAll}
      />

      <PrintBriefView audit={audit} readiness={readiness} tone={tone} />

      {/* Minimal Toast Notification */}
      {toastMsg && (
        <div
          role="status"
          aria-live="polite"
          className="no-print fixed bottom-4 right-4 z-50 border border-strong bg-strong px-4 py-2.5 font-mono text-[11px] text-surface"
        >
          {toastMsg}
        </div>
      )}
    </div>
  );
}

interface TabButtonProps {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
  count?: number;
}

function TabButton({ active, onClick, icon, label, count }: TabButtonProps) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      onClick={onClick}
      className={`flex shrink-0 items-center gap-1.5 border-b-2 px-3.5 py-3 font-mono text-[11px] font-semibold tracking-[0.04em] uppercase transition-colors ${
        active
          ? 'border-strong text-ink-primary'
          : 'border-transparent text-ink-muted hover:text-ink-primary'
      }`}
    >
      {icon}
      <span>{label}</span>
      {typeof count === 'number' && (
        <span
          className={`px-1.5 py-0.5 text-[9px] tabular-nums ${
            active
              ? 'bg-strong text-surface'
              : 'bg-subtle text-ink-secondary'
          }`}
        >
          {count}
        </span>
      )}
    </button>
  );
}
