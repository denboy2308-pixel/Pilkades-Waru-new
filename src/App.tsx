import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CandidateGrid } from './components/CandidateGrid';
import { FullscreenBroadcastView } from './components/FullscreenBroadcastView';
import { Navbar } from './components/Navbar';
import { SummaryHero } from './components/SummaryHero';
import { TimsesLoginModal } from './components/TimsesLoginModal';
import { TimsesPanel } from './components/TimsesPanel';
import { TpsBreakdownTable } from './components/TpsBreakdownTable';
import { VictoryCelebrationModal } from './components/VictoryCelebrationModal';
import { VictoryCongratulationSection } from './components/VictoryCongratulationSection';
import { VoteBarChart } from './components/VoteBarChart';
import { voteRepository } from './services/voteRepository';
import type { SyncTransportMode } from './services/voteRepository';
import type {
  CandidateId,
  RealCountState,
  TimsesSession,
  TpsId,
} from './types/realCount';
import {
  aggregateRealCount,
  applyInvalidVoteDelta,
  applyVoteDelta,
  createInitialRealCountState,
  setInvalidVoteValue,
  setTpsFinalized,
  setVoteValue,
} from './utils/calculations';
import {
  downloadOverallSummaryPdf,
  downloadTpsSummaryPdf,
} from './utils/pdfExport';
import { canShowVictoryAnnouncement } from './utils/victorySummary';

type ActiveView = 'public' | 'timses' | 'fullscreen';

function hasFullscreenQueryParam(): boolean {
  try {
    const params = new URLSearchParams(window.location.search);
    const val = params.get('layarpenuh') ?? params.get('fullscreen');
    return val === '1' || val === 'true';
  } catch {
    return false;
  }
}

export default function App() {
  const [state, setState] = useState<RealCountState>(createInitialRealCountState);
  const [syncMode, setSyncMode] = useState<SyncTransportMode>('server-sse');
  const [isLoading, setIsLoading] = useState(true);

  const [activeView, setActiveView] = useState<ActiveView>(() =>
    hasFullscreenQueryParam() ? 'fullscreen' : 'public'
  );
  const [isLoginOpen, setIsLoginOpen] = useState(false);
  const [isVictoryModalOpen, setIsVictoryModalOpen] = useState(false);
  const [session, setSession] = useState<TimsesSession | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // Refs prevent race conditions during rapid-fire (+) taps
  const stateRef = useRef<RealCountState>(state);
  stateRef.current = state;
  const saveChainRef = useRef<Promise<void>>(Promise.resolve());

  useEffect(() => {
    let active = true;

    voteRepository
      .loadInitial()
      .then(({ state: initial, mode }) => {
        if (!active) return;
        setState(initial);
        setSyncMode(mode);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    const unsubscribe = voteRepository.subscribe((incoming, mode) => {
      if (!active) return;
      setState(incoming);
      setSyncMode(mode);
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const stats = useMemo(() => aggregateRealCount(state), [state]);
  const isVictoryReady = canShowVictoryAnnouncement(stats);

  useEffect(() => {
    if (!isVictoryReady && isVictoryModalOpen) {
      setIsVictoryModalOpen(false);
    }
  }, [isVictoryReady, isVictoryModalOpen]);

  const handleEnterFullscreen = useCallback(() => {
    setActiveView('fullscreen');
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    try {
      if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
        void document.documentElement.requestFullscreen().catch(() => {
          // Safe fallback inside iframe/preview where Fullscreen API may be restricted
        });
      }
    } catch {
      // Safe fallback
    }
  }, []);

  const handleExitFullscreen = useCallback(() => {
    setActiveView('public');
    try {
      if (document.fullscreenElement && document.exitFullscreen) {
        void document.exitFullscreen().catch(() => {
          // Ignore exit errors
        });
      }
    } catch {
      // Ignore exit errors
    }
  }, []);

  const commitTpsTransform = useCallback(
    (updater: (prev: RealCountState, tpsId: TpsId) => RealCountState) => {
      if (!session) return;
      const tpsId = session.tpsId;
      const previousState = stateRef.current;
      const nextState = updater(previousState, tpsId);

      if (nextState === previousState) {
        return;
      }

      // Immediate optimistic update for zero-latency UI response
      stateRef.current = nextState;
      setState(nextState);
      setSyncError(null);

      const tpsRecord = nextState.tps[tpsId];
      const payload = {
        votes: { ...tpsRecord.votes },
        invalidVotes: tpsRecord.invalidVotes,
        isFinalized: tpsRecord.isFinalized,
      };

      // Queue writes sequentially so rapid taps never overwrite newer counts
      saveChainRef.current = saveChainRef.current
        .then(async () => {
          setIsSaving(true);
          try {
            const synced = await voteRepository.saveTpsUpdate(
              tpsId,
              payload,
              session,
              nextState
            );
            stateRef.current = synced;
            setState(synced);
            setSyncError(null);
          } catch (err) {
            const message =
              err instanceof Error
                ? err.message
                : 'Gagal menyinkronkan data suara.';
            setSyncError(message);
          } finally {
            setIsSaving(false);
          }
        })
        .catch(() => {
          setIsSaving(false);
        });
    },
    [session]
  );

  const handleLogin = useCallback(async (tpsId: TpsId, pin: string) => {
    const newSession = await voteRepository.loginTimses(tpsId, pin);
    setSession(newSession);
    setSyncError(null);
    setIsLoginOpen(false);
    setActiveView('timses');
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  const handleLogout = useCallback(() => {
    setSession(null);
    setSyncError(null);
    setActiveView('public');
  }, []);

  const handleCandidateDelta = useCallback(
    (candidateId: CandidateId, delta: number) => {
      commitTpsTransform((prev, tpsId) =>
        applyVoteDelta(prev, tpsId, candidateId, delta)
      );
    },
    [commitTpsTransform]
  );

  const handleCandidateSet = useCallback(
    (candidateId: CandidateId, value: number) => {
      commitTpsTransform((prev, tpsId) =>
        setVoteValue(prev, tpsId, candidateId, value)
      );
    },
    [commitTpsTransform]
  );

  const handleInvalidDelta = useCallback(
    (delta: number) => {
      commitTpsTransform((prev, tpsId) =>
        applyInvalidVoteDelta(prev, tpsId, delta)
      );
    },
    [commitTpsTransform]
  );

  const handleInvalidSet = useCallback(
    (value: number) => {
      commitTpsTransform((prev, tpsId) =>
        setInvalidVoteValue(prev, tpsId, value)
      );
    },
    [commitTpsTransform]
  );

  const handleToggleFinalized = useCallback(
    (nextFinalized: boolean) => {
      commitTpsTransform((prev, tpsId) =>
        setTpsFinalized(prev, tpsId, nextFinalized)
      );
    },
    [commitTpsTransform]
  );

  const handleDownloadTpsPdf = useCallback(
    (tpsId: TpsId) => {
      try {
        downloadTpsSummaryPdf(stats, tpsId);
      } catch (err) {
        setSyncError(
          err instanceof Error ? err.message : 'Gagal membuat file PDF TPS.'
        );
      }
    },
    [stats]
  );

  const handleDownloadOverallPdf = useCallback(() => {
    try {
      downloadOverallSummaryPdf(stats);
    } catch (err) {
      setSyncError(
        err instanceof Error
          ? err.message
          : 'Gagal membuat file PDF rekapitulasi.'
      );
    }
  }, [stats]);

  if (activeView === 'fullscreen') {
    return (
      <FullscreenBroadcastView
        stats={stats}
        isLiveConnected={syncMode === 'server-sse'}
        isHydrated={!isLoading}
        onExit={handleExitFullscreen}
        onDownloadTpsPdf={handleDownloadTpsPdf}
        onDownloadOverallPdf={handleDownloadOverallPdf}
      />
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F7FA] text-[#0F2140]">
      <Navbar
        session={session}
        activeView={activeView}
        onOpenLogin={() => setIsLoginOpen(true)}
        onGoPublic={() => setActiveView('public')}
        onGoTimses={() => {
          if (session) {
            setActiveView('timses');
          } else {
            setIsLoginOpen(true);
          }
        }}
      />

      <main className="flex-1">
        {activeView === 'timses' && session ? (
          <TimsesPanel
            tpsRecord={state.tps[session.tpsId]}
            stats={stats}
            syncError={syncError}
            isSaving={isSaving}
            onCandidateDelta={handleCandidateDelta}
            onCandidateSet={handleCandidateSet}
            onInvalidDelta={handleInvalidDelta}
            onInvalidSet={handleInvalidSet}
            onToggleFinalized={handleToggleFinalized}
            onDownloadTpsPdf={() => handleDownloadTpsPdf(session.tpsId)}
            onDownloadOverallPdf={handleDownloadOverallPdf}
            onOpenVictoryModal={() => setIsVictoryModalOpen(true)}
            onLogout={handleLogout}
          />
        ) : (
          <>
            <SummaryHero
              stats={stats}
              isLiveConnected={syncMode === 'server-sse'}
              onEnterFullscreen={handleEnterFullscreen}
              onDownloadOverallPdf={handleDownloadOverallPdf}
            />

            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-10">
              {isLoading ? (
                <div
                  aria-live="polite"
                  className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4"
                >
                  {[1, 2, 3, 4, 5].map((idx) => (
                    <div
                      key={idx}
                      className="h-80 rounded-xl bg-white border border-slate-200 animate-pulse"
                    />
                  ))}
                </div>
              ) : (
                <>
                  <VictoryCongratulationSection
                    stats={stats}
                    onDownloadOverallPdf={handleDownloadOverallPdf}
                    onOpenFullscreenCeremony={() => setIsVictoryModalOpen(true)}
                  />

                  <CandidateGrid
                    candidates={stats.candidates}
                    totalValidVotes={stats.totalValidVotes}
                  />

                  <VoteBarChart
                    candidates={stats.candidates}
                    totalValidVotes={stats.totalValidVotes}
                  />

                  <TpsBreakdownTable
                    stats={stats}
                    onDownloadTpsPdf={handleDownloadTpsPdf}
                    onDownloadOverallPdf={handleDownloadOverallPdf}
                  />
                </>
              )}
            </div>
          </>
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <p className="font-medium text-slate-600">
            Portal Real Count 5 TPS · Transparansi Perhitungan Suara
          </p>
          <p>
            Akses Publik (Read-Only) · Input khusus Timses TPS 1 – TPS 5
          </p>
        </div>
      </footer>

      <TimsesLoginModal
        isOpen={isLoginOpen}
        onClose={() => setIsLoginOpen(false)}
        onSubmit={handleLogin}
      />

      <VictoryCelebrationModal
        isOpen={isVictoryModalOpen}
        stats={stats}
        onClose={() => setIsVictoryModalOpen(false)}
        onDownloadOverallPdf={handleDownloadOverallPdf}
      />
    </div>
  );
}
