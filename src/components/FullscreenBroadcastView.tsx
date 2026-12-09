import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  Award,
  CheckCircle2,
  Clock,
  FileDown,
  Minimize2,
  Pause,
  Play,
  Users,
} from 'lucide-react';
import { TPS_IDS } from '../data/candidates';
import type {
  AggregatedStats,
  CandidateId,
  TpsId,
  TpsRecapStatus,
} from '../types/realCount';
import {
  computeVoteIncrements,
  formatPercentage,
  formatTimestampId,
  formatVoteNumber,
  sortCandidatesByRank,
} from '../utils/calculations';
import { canDownloadOverallPdf, canDownloadTpsPdf } from '../utils/pdfReportData';
import { canShowVictoryAnnouncement } from '../utils/victorySummary';
import { LiveClock } from './LiveClock';
import { VictoryCelebrationModal } from './VictoryCelebrationModal';

interface FullscreenBroadcastViewProps {
  stats: AggregatedStats;
  isLiveConnected: boolean;
  isHydrated: boolean;
  onExit: () => void;
  onDownloadTpsPdf: (tpsId: TpsId) => void;
  onDownloadOverallPdf: () => void;
}

const ROTATION_INTERVAL_MS = 8000;
const HIGHLIGHT_DURATION_MS = 2200;

function getStatusMeta(status: TpsRecapStatus) {
  if (status === 'finalized') {
    return {
      shortLabel: 'Selesai',
      fullLabel: 'Rekapitulasi Selesai',
      textClass: 'text-emerald-300',
      dotClass: 'bg-emerald-400',
      Icon: CheckCircle2,
    };
  }
  if (status === 'counting') {
    return {
      shortLabel: 'Berjalan',
      fullLabel: 'Rekapitulasi Berjalan',
      textClass: 'text-amber-300',
      dotClass: 'bg-amber-400',
      Icon: Activity,
    };
  }
  return {
    shortLabel: 'Menunggu',
    fullLabel: 'Menunggu Suara',
    textClass: 'text-slate-400',
    dotClass: 'bg-slate-500',
    Icon: Clock,
  };
}

function GlassPortrait({
  photoUrl,
  name,
  initials,
  sizeClass = 'w-12 h-12 sm:w-14 sm:h-14',
}: {
  photoUrl: string;
  name: string;
  initials: string;
  sizeClass?: string;
}) {
  const [hasError, setHasError] = useState(false);

  if (hasError) {
    return (
      <div
        className={`${sizeClass} rounded-xl bg-[#C8102E] border border-white/25 flex items-center justify-center text-white font-display font-extrabold text-sm shrink-0`}
      >
        {initials}
      </div>
    );
  }

  return (
    <div
      className={`${sizeClass} rounded-xl overflow-hidden bg-[#C8102E] border border-white/25 shrink-0 shadow-sm`}
    >
      <img
        src={photoUrl}
        alt={`Foto ${name}`}
        referrerPolicy="no-referrer"
        onError={() => setHasError(true)}
        className="w-full h-full object-cover object-top scale-125 origin-top"
      />
    </div>
  );
}

export function FullscreenBroadcastView({
  stats,
  isLiveConnected,
  isHydrated,
  onExit,
  onDownloadTpsPdf,
  onDownloadOverallPdf,
}: FullscreenBroadcastViewProps) {
  const [activeTpsId, setActiveTpsId] = useState<TpsId>(1);
  const [isRotationPaused, setIsRotationPaused] = useState(false);
  const [isVictoryModalOpen, setIsVictoryModalOpen] = useState(false);
  const [recentIncrements, setRecentIncrements] = useState<
    Partial<Record<CandidateId, number>>
  >({});

  const prevVotesRef = useRef<Partial<Record<CandidateId, number>> | null>(null);
  const highlightTimersRef = useRef<Partial<Record<CandidateId, number>>>({});
  const rowRefs = useRef<Partial<Record<CandidateId, HTMLElement | null>>>({});
  const prevRowTopsRef = useRef<Partial<Record<CandidateId, number>>>({});

  const isVictoryReady = canShowVictoryAnnouncement(stats);

  // Close victory modal automatically if a TPS is unlocked
  useEffect(() => {
    if (!isVictoryReady && isVictoryModalOpen) {
      setIsVictoryModalOpen(false);
    }
  }, [isVictoryReady, isVictoryModalOpen]);

  // Exit fullscreen mode on ESC key (unless victory modal is open)
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isVictoryModalOpen) {
        onExit();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onExit, isVictoryModalOpen]);

  // Auto-rotate TPS 1 -> TPS 5 spotlight every 8 seconds unless paused
  useEffect(() => {
    if (isRotationPaused) return;
    const timer = window.setInterval(() => {
      setActiveTpsId((prev) => {
        const idx = TPS_IDS.indexOf(prev);
        return TPS_IDS[(idx + 1) % TPS_IDS.length];
      });
    }, ROTATION_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [isRotationPaused, activeTpsId]);

  // Track positive vote deltas only after initial hydration to trigger gentle live highlights
  useEffect(() => {
    if (!isHydrated) return;

    const currentMap: Partial<Record<CandidateId, number>> = {};
    for (const item of stats.candidates) {
      currentMap[item.candidate.id] = item.totalVotes;
    }

    if (prevVotesRef.current !== null) {
      const deltas = computeVoteIncrements(prevVotesRef.current, stats.candidates);
      const changedIds = Object.keys(deltas).map(Number) as CandidateId[];

      if (changedIds.length > 0) {
        setRecentIncrements((prev) => ({ ...prev, ...deltas }));

        for (const cid of changedIds) {
          const existingTimer = highlightTimersRef.current[cid];
          if (existingTimer) {
            window.clearTimeout(existingTimer);
          }
          highlightTimersRef.current[cid] = window.setTimeout(() => {
            setRecentIncrements((prev) => {
              const next = { ...prev };
              delete next[cid];
              return next;
            });
          }, HIGHLIGHT_DURATION_MS);
        }
      }
    }

    prevVotesRef.current = currentMap;
  }, [isHydrated, stats.candidates]);

  // Clear highlight timers on unmount
  useEffect(() => {
    return () => {
      for (const timer of Object.values(highlightTimersRef.current)) {
        if (timer) window.clearTimeout(timer);
      }
    };
  }, []);

  const rankedCandidates = useMemo(
    () => sortCandidatesByRank(stats.candidates),
    [stats.candidates]
  );

  const rankOrderKey = rankedCandidates.map((c) => c.candidate.id).join('-');

  // GPU-composited FLIP animation whenever candidate ranking order changes
  useLayoutEffect(() => {
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const nextTops: Partial<Record<CandidateId, number>> = {};
    for (const item of rankedCandidates) {
      const cid = item.candidate.id;
      const el = rowRefs.current[cid];
      if (!el) continue;

      const nextTop = el.getBoundingClientRect().top;
      nextTops[cid] = nextTop;
      const prevTop = prevRowTopsRef.current[cid];

      if (!prefersReducedMotion && typeof prevTop === 'number') {
        const deltaY = prevTop - nextTop;
        if (Math.abs(deltaY) > 1) {
          el.style.transition = 'none';
          el.style.transform = `translate3d(0, ${deltaY}px, 0)`;
          // Force layout flush before transitioning back to 0
          void el.getBoundingClientRect();
          el.style.transition = 'transform 520ms cubic-bezier(0.16, 1, 0.3, 1)';
          el.style.transform = 'translate3d(0, 0, 0)';
        }
      }
    }
    prevRowTopsRef.current = nextTops;
  }, [rankOrderKey, rankedCandidates]);

  const maxCandidateVotes = useMemo(
    () => Math.max(1, ...rankedCandidates.map((c) => c.totalVotes)),
    [rankedCandidates]
  );

  const activeTpsSummary = useMemo(
    () => stats.tpsSummaries.find((t) => t.tpsId === activeTpsId)!,
    [stats.tpsSummaries, activeTpsId]
  );

  const activeTpsCandidates = useMemo(() => {
    return [...stats.candidates]
      .map((item) => ({
        candidate: item.candidate,
        votes: item.perTps[activeTpsId] ?? 0,
      }))
      .sort((a, b) => {
        if (b.votes !== a.votes) return b.votes - a.votes;
        return a.candidate.id - b.candidate.id;
      });
  }, [stats.candidates, activeTpsId]);

  const activeTpsMaxVotes = Math.max(
    1,
    ...activeTpsCandidates.map((c) => c.votes)
  );
  const activeTpsStatusMeta = getStatusMeta(activeTpsSummary.status);
  const ActiveStatusIcon = activeTpsStatusMeta.Icon;
  const turnoutBarRatio = Math.max(0, Math.min(1, stats.turnoutPercentage / 100));

  return (
    <div
      data-testid="fullscreen-broadcast-view"
      className="relative min-h-screen lg:h-screen lg:overflow-hidden bg-[#050D1E] text-white flex flex-col"
    >
      {/* Formal atmospheric Glassmorphism ambient backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden"
      >
        <div className="absolute -top-32 -left-24 w-[520px] h-[520px] rounded-full bg-[#C8102E]/20 blur-[130px]" />
        <div className="absolute -bottom-36 -right-24 w-[580px] h-[580px] rounded-full bg-[#1D4ED8]/24 blur-[140px]" />
        <div className="absolute top-1/3 left-1/2 -translate-x-1/2 w-[420px] h-[320px] rounded-full bg-[#0F2A56]/45 blur-[120px]" />
      </div>

      {/* Top formal crimson-navy hairline */}
      <div className="relative z-10 h-1 w-full bg-gradient-to-r from-[#C8102E] via-[#E11D48] to-[#2563EB] shrink-0" />

      <div className="relative z-10 flex-1 min-h-0 max-w-[1600px] w-full mx-auto px-3 sm:px-6 py-3 sm:py-4 flex flex-col gap-3 sm:gap-3.5">
        {/* ROW 1: GLASS BROADCAST HEADER + DPT 5.230 & REAL-TIME METRICS */}
        <header className="shrink-0 rounded-2xl bg-white/[0.06] backdrop-blur-xl border border-white/[0.14] shadow-[inset_0_1px_0_rgba(255,255,255,0.14),0_20px_50px_-24px_rgba(0,0,0,0.65)] px-3.5 sm:px-5 py-2.5 sm:py-3.5">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-2.5 sm:gap-3 pb-2.5 sm:pb-3 border-b border-white/10">
            <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
              <span
                aria-hidden="true"
                className="w-2 sm:w-2.5 h-7 sm:h-8 rounded-xs bg-[#C8102E] shrink-0"
              />
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                  <h1 className="text-base sm:text-xl lg:text-2xl font-extrabold tracking-tight text-white truncate">
                    Real Count Perhitungan Suara
                  </h1>
                  <span className="inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-medium text-emerald-300">
                    <span
                      aria-hidden="true"
                      className={`w-2 h-2 rounded-full ${
                        isLiveConnected ? 'bg-emerald-400' : 'bg-amber-400'
                      }`}
                    />
                    {isLiveConnected ? 'LIVE' : 'LOKAL'}
                  </span>
                </div>
                <p className="text-[11px] sm:text-xs text-slate-300 tabular-nums truncate">
                  Akses Publik Layar Penuh · Update terakhir:{' '}
                  {formatTimestampId(stats.lastUpdated)}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between md:justify-end gap-2 sm:gap-3 shrink-0">
              <LiveClock />
              <div className="flex items-center gap-2 shrink-0">
                {isVictoryReady && (
                  <button
                    type="button"
                    onClick={() => setIsVictoryModalOpen(true)}
                    data-testid="btn-fs-victory-modal"
                    aria-label="Tampilkan Ucapan Selamat Kepala Desa Waru Terpilih"
                    className="min-h-[42px] px-3 sm:px-3.5 py-2 rounded-xl bg-[#CA8A04] hover:bg-[#A16207] border border-[#F5D061]/60 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 sm:gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer touch-manipulation focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F5D061]"
                  >
                    <Award className="w-4 h-4" aria-hidden="true" />
                    <span className="hidden sm:inline">Ucapan Selamat</span>
                  </button>
                )}
                {canDownloadOverallPdf(stats) && (
                  <button
                    type="button"
                    onClick={onDownloadOverallPdf}
                    data-testid="btn-fs-pdf-overall"
                    aria-label="Unduh PDF Rekapitulasi Keseluruhan"
                    className="min-h-[42px] px-3 sm:px-3.5 py-2 rounded-xl bg-emerald-600/90 hover:bg-emerald-600 border border-emerald-400/40 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 sm:gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer touch-manipulation focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                  >
                    <FileDown className="w-4 h-4" aria-hidden="true" />
                    <span className="hidden sm:inline">Unduh PDF</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={onExit}
                  data-testid="btn-exit-fullscreen"
                  aria-label="Keluar dari Mode Layar Penuh"
                  className="min-h-[42px] px-3 sm:px-3.5 py-2 rounded-xl bg-white/[0.09] hover:bg-white/[0.16] border border-white/[0.18] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 sm:gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer touch-manipulation focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  <Minimize2 className="w-4 h-4" aria-hidden="true" />
                  <span>Keluar</span>
                </button>
              </div>
            </div>
          </div>

          {/* 4-column flat glass KPI strip (2x2 on mobile for desktop parity) */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-3 gap-y-2.5 lg:gap-0 lg:divide-x divide-white/10 pt-2.5 sm:pt-3">
            <div className="lg:pr-5">
              <p className="text-[11px] sm:text-xs font-medium text-slate-300">
                Total Suara Masuk
              </p>
              <div className="mt-0.5 flex items-baseline gap-1.5 sm:gap-2">
                <p
                  data-testid="fs-total-ballots"
                  className="text-xl sm:text-3xl font-mono font-bold tabular-nums text-white"
                >
                  {formatVoteNumber(stats.totalBallots)}
                </p>
                <span className="text-[11px] sm:text-xs text-slate-400">suara</span>
              </div>
            </div>

            <div className="lg:px-5">
              <div className="flex items-center justify-between gap-1.5 text-[11px] sm:text-xs font-medium text-slate-300">
                <span className="inline-flex items-center gap-1">
                  <Users className="w-3.5 h-3.5 text-slate-300" aria-hidden="true" />
                  Total DPT
                </span>
                <span
                  data-testid="fs-turnout-pct"
                  className="font-mono font-semibold text-sky-300 tabular-nums"
                >
                  {formatPercentage(stats.turnoutPercentage)}
                </span>
              </div>
              <div className="mt-0.5 flex items-baseline justify-between gap-1.5">
                <p
                  data-testid="fs-total-dpt"
                  className="text-xl sm:text-3xl font-mono font-bold tabular-nums text-white"
                >
                  {formatVoteNumber(stats.totalDpt)}
                </p>
                <span className="text-[10px] sm:text-[11px] font-mono text-slate-400 tabular-nums truncate">
                  Sisa {formatVoteNumber(stats.remainingDpt)}
                </span>
              </div>
              <div className="mt-1.5 h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                <div
                  className="h-full w-full origin-left bg-gradient-to-r from-[#38BDF8] to-[#2563EB] transition-transform duration-300 ease-out"
                  style={{ transform: `scaleX(${turnoutBarRatio})` }}
                />
              </div>
            </div>

            <div className="lg:px-5">
              <p className="text-[11px] sm:text-xs font-medium text-slate-300">
                Suara Sah &amp; Tidak Sah
              </p>
              <div className="mt-0.5 flex flex-wrap items-baseline gap-x-1.5 sm:gap-x-2.5 gap-y-0.5 font-mono tabular-nums">
                <span className="text-lg sm:text-2xl font-bold text-white whitespace-nowrap">
                  {formatVoteNumber(stats.totalValidVotes)}
                  <span className="ml-1 text-[10px] sm:text-[11px] font-sans font-normal text-slate-300">
                    sah
                  </span>
                </span>
                <span className="text-slate-500">/</span>
                <span className="text-lg sm:text-2xl font-bold text-amber-300 whitespace-nowrap">
                  {formatVoteNumber(stats.totalInvalidVotes)}
                  <span className="ml-1 text-[10px] sm:text-[11px] font-sans font-normal text-amber-200/80">
                    TS
                  </span>
                </span>
              </div>
            </div>

            <div className="lg:pl-5">
              <p className="text-[11px] sm:text-xs font-medium text-slate-300">
                Progres Rekapitulasi TPS
              </p>
              <p
                data-testid="fs-tps-progress"
                className="mt-0.5 text-base sm:text-2xl font-display font-bold tabular-nums text-white"
              >
                {stats.completedTpsCount} dari {stats.totalTpsCount} TPS Selesai
              </p>
              <p className="text-[10px] sm:text-[11px] text-slate-400">
                {stats.completedTpsCount === stats.totalTpsCount
                  ? 'Seluruh TPS telah final'
                  : 'Rekapitulasi sedang berlangsung'}
              </p>
            </div>
          </div>
        </header>

        {/* ROW 2: MAIN STAGE — LEFT: LIVE RANKED GRAPH | RIGHT: AUTO-ROTATING TPS DETAIL */}
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-3.5">
          {/* LEFT: LIVE RANKED HORIZONTAL BAR CHART */}
          <section
            aria-labelledby="fs-ranking-heading"
            className="lg:col-span-8 min-h-0 flex flex-col rounded-2xl bg-white/[0.06] backdrop-blur-xl border border-white/[0.14] shadow-[inset_0_1px_0_rgba(255,255,255,0.14),0_20px_50px_-24px_rgba(0,0,0,0.65)] p-4 sm:p-5"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2 pb-3 mb-3 border-b border-white/10 shrink-0">
              <div>
                <h2
                  id="fs-ranking-heading"
                  className="text-base sm:text-lg font-bold text-white tracking-tight"
                >
                  Live Grafik Peringkat Perolehan Suara
                </h2>
                <p className="text-xs text-slate-300">
                  Suara tertinggi otomatis naik ke atas · Suara terendah berada di bawah
                </p>
              </div>
              {stats.totalValidVotes === 0 && (
                <span className="text-xs text-slate-400">
                  Menunggu suara pertama dari TPS 1 – TPS 5
                </span>
              )}
            </div>

            <div
              data-testid="fs-ranked-list"
              className="flex-1 min-h-0 flex flex-col justify-between gap-2.5"
            >
              {rankedCandidates.map((item, idx) => {
                const position = idx + 1;
                const isTopRank = position === 1 && item.totalVotes > 0;
                const barRatio =
                  stats.totalValidVotes > 0
                    ? Math.max(0.02, item.totalVotes / maxCandidateVotes)
                    : 0;
                const delta = recentIncrements[item.candidate.id];

                return (
                  <article
                    key={item.candidate.id}
                    ref={(el) => {
                      rowRefs.current[item.candidate.id] = el;
                    }}
                    data-testid={`fs-rank-row-${item.candidate.id}`}
                    data-rank-position={position}
                    className={`flex-1 min-h-[70px] sm:min-h-[78px] rounded-xl px-2.5 sm:px-4 py-2 sm:py-2.5 border transition-colors duration-300 flex items-center gap-2.5 sm:gap-4 will-change-transform ${
                      delta
                        ? 'bg-emerald-400/[0.12] border-emerald-400/50 shadow-[0_0_24px_-8px_rgba(16,185,129,0.45)]'
                        : isTopRank
                        ? 'bg-white/[0.11] border-[#C8102E]/60 shadow-[inset_0_1px_0_rgba(255,255,255,0.18)]'
                        : 'bg-white/[0.04] border-white/[0.10]'
                    }`}
                  >
                    {/* Position index */}
                    <div className="w-7 sm:w-10 text-center shrink-0">
                      <span
                        className={`text-base sm:text-2xl font-mono font-bold tabular-nums ${
                          isTopRank ? 'text-[#FB7185]' : 'text-slate-400'
                        }`}
                      >
                        #{position}
                      </span>
                    </div>

                    {/* Candidate portrait */}
                    <GlassPortrait
                      photoUrl={item.candidate.photoUrl}
                      name={item.candidate.name}
                      initials={item.candidate.initials}
                      sizeClass="w-11 h-11 sm:w-14 sm:h-14"
                    />

                    {/* Name + live horizontal bar */}
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-0.5 sm:gap-3">
                        <div className="flex items-baseline gap-2 min-w-0">
                          <span className="text-xs font-mono font-bold text-slate-300 shrink-0">
                            {item.candidate.numberLabel}
                          </span>
                          <h3 className="text-sm sm:text-base lg:text-lg font-extrabold text-white truncate">
                            {item.candidate.name}
                          </h3>
                          {delta ? (
                            <span
                              data-testid={`fs-delta-c${item.candidate.id}`}
                              className="text-xs font-mono font-bold text-emerald-300 shrink-0"
                            >
                              +{formatVoteNumber(delta)}
                            </span>
                          ) : null}
                        </div>

                        <div className="flex items-baseline justify-between sm:justify-end gap-2.5 shrink-0 font-mono tabular-nums">
                          <span
                            data-testid={`fs-votes-c${item.candidate.id}`}
                            className="text-base sm:text-2xl font-bold text-white"
                          >
                            {formatVoteNumber(item.totalVotes)}
                          </span>
                          <span
                            data-testid={`fs-pct-c${item.candidate.id}`}
                            className={`text-xs sm:text-base font-bold sm:w-16 text-right ${
                              isTopRank ? 'text-[#FB7185]' : 'text-sky-300'
                            }`}
                          >
                            {formatPercentage(item.percentageOfValid)}
                          </span>
                        </div>
                      </div>

                      {/* GPU-composited proportional vote bar */}
                      <div className="mt-2 h-3 sm:h-3.5 w-full rounded-full bg-white/[0.08] overflow-hidden border border-white/[0.06]">
                        <div
                          className={`h-full w-full origin-left rounded-full transition-transform duration-500 ease-out ${
                            isTopRank
                              ? 'bg-gradient-to-r from-[#C8102E] to-[#FB7185]'
                              : 'bg-gradient-to-r from-[#1D4ED8] to-[#38BDF8]'
                          }`}
                          style={{ transform: `scaleX(${barRatio})` }}
                        />
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>

          {/* RIGHT: AUTO-ROTATING TPS BREAKDOWN SPOTLIGHT */}
          <aside
            aria-labelledby="fs-tps-detail-heading"
            data-testid="fs-tps-spotlight"
            className="lg:col-span-4 min-h-0 flex flex-col rounded-2xl bg-white/[0.06] backdrop-blur-xl border border-white/[0.14] shadow-[inset_0_1px_0_rgba(255,255,255,0.14),0_20px_50px_-24px_rgba(0,0,0,0.65)] p-3.5 sm:p-4 overflow-hidden"
          >
            <div className="flex items-start justify-between gap-2 pb-2.5 border-b border-white/10 shrink-0">
              <div>
                <p className="text-[11px] font-medium text-slate-300">
                  Rincian Perolehan Per TPS
                </p>
                <div className="flex items-center gap-2.5 mt-0.5">
                  <h2
                    id="fs-tps-detail-heading"
                    data-testid="fs-active-tps-title"
                    className="text-lg sm:text-xl font-extrabold text-white tracking-tight"
                  >
                    {activeTpsSummary.label}
                  </h2>
                  <span
                    data-testid="fs-active-tps-status"
                    className={`inline-flex items-center gap-1 text-xs font-semibold ${activeTpsStatusMeta.textClass}`}
                  >
                    <ActiveStatusIcon className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{activeTpsStatusMeta.fullLabel}</span>
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsRotationPaused((prev) => !prev)}
                data-testid="btn-toggle-rotation"
                aria-label={
                  isRotationPaused
                    ? 'Lanjutkan rotasi otomatis TPS'
                    : 'Jeda rotasi otomatis TPS'
                }
                className="min-h-[38px] px-2.5 py-1 rounded-xl bg-white/[0.08] hover:bg-white/[0.15] border border-white/[0.15] text-xs font-semibold text-white inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer touch-manipulation"
              >
                {isRotationPaused ? (
                  <>
                    <Play className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Lanjut</span>
                  </>
                ) : (
                  <>
                    <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Jeda</span>
                  </>
                )}
              </button>
            </div>

            {/* Candidate breakdown inside currently active TPS */}
            <div className="flex-1 min-h-0 flex flex-col justify-between gap-1.5 py-2.5">
              {activeTpsCandidates.map((row) => {
                const ratio =
                  activeTpsSummary.validVotes > 0
                    ? Math.max(0.03, row.votes / activeTpsMaxVotes)
                    : 0;
                const pctInTps =
                  activeTpsSummary.validVotes > 0
                    ? (row.votes / activeTpsSummary.validVotes) * 100
                    : 0;

                return (
                  <div
                    key={row.candidate.id}
                    className="rounded-xl bg-white/[0.04] border border-white/[0.08] px-2.5 py-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <GlassPortrait
                          photoUrl={row.candidate.photoUrl}
                          name={row.candidate.name}
                          initials={row.candidate.initials}
                          sizeClass="w-8 h-8"
                        />
                        <div className="min-w-0 leading-tight">
                          <p className="text-[10px] font-mono text-slate-400">
                            {row.candidate.numberLabel}
                          </p>
                          <p className="text-xs font-bold text-white truncate">
                            {row.candidate.name}
                          </p>
                        </div>
                      </div>
                      <div className="text-right font-mono tabular-nums shrink-0 leading-tight">
                        <p className="text-sm font-bold text-white">
                          {formatVoteNumber(row.votes)}
                        </p>
                        <p className="text-[10px] text-slate-400">
                          {formatPercentage(pctInTps)}
                        </p>
                      </div>
                    </div>
                    <div className="mt-1 h-1 w-full rounded-full bg-white/[0.08] overflow-hidden">
                      <div
                        className="h-full w-full origin-left bg-sky-400/90 transition-transform duration-300 ease-out"
                        style={{ transform: `scaleX(${ratio})` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Active TPS summary footer */}
            <div className="shrink-0 pt-2.5 border-t border-white/10 space-y-1.5">
              <div className="grid grid-cols-3 gap-2 text-center font-mono tabular-nums">
                <div className="rounded-lg bg-white/[0.05] border border-white/[0.08] py-1 px-2">
                  <p className="text-[10px] font-sans text-slate-400">Sah</p>
                  <p className="text-xs sm:text-sm font-bold text-white">
                    {formatVoteNumber(activeTpsSummary.validVotes)}
                  </p>
                </div>
                <div className="rounded-lg bg-white/[0.05] border border-white/[0.08] py-1 px-2">
                  <p className="text-[10px] font-sans text-slate-400">Tidak Sah</p>
                  <p className="text-xs sm:text-sm font-bold text-amber-300">
                    {formatVoteNumber(activeTpsSummary.invalidVotes)}
                  </p>
                </div>
                <div className="rounded-lg bg-white/[0.08] border border-white/[0.12] py-1 px-2">
                  <p className="text-[10px] font-sans text-slate-300">Total</p>
                  <p className="text-xs sm:text-sm font-bold text-white">
                    {formatVoteNumber(activeTpsSummary.totalBallots)}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400">
                <span>
                  {isRotationPaused
                    ? 'Rotasi dijeda (klik TPS di bawah)'
                    : 'Rotasi otomatis setiap 8 detik'}
                </span>
                <div className="flex items-center gap-2 shrink-0">
                  {canDownloadTpsPdf(stats, activeTpsId) && (
                    <button
                      type="button"
                      onClick={() => onDownloadTpsPdf(activeTpsId)}
                      data-testid={`btn-fs-pdf-tps${activeTpsId}`}
                      className="px-2 py-1 rounded-md bg-white/[0.10] hover:bg-white/[0.18] border border-white/[0.16] text-white font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer"
                    >
                      <FileDown className="w-3 h-3" aria-hidden="true" />
                      <span>PDF {activeTpsSummary.label}</span>
                    </button>
                  )}
                  <span className="font-mono tabular-nums">
                    {activeTpsId} / {TPS_IDS.length}
                  </span>
                </div>
              </div>
            </div>
          </aside>
        </div>

        {/* ROW 3: PERSISTENT 5-TPS GLASS STATUS STRIP */}
        <section
          aria-label="Status Rekapitulasi TPS 1 sampai TPS 5"
          className="shrink-0 grid grid-cols-2 sm:grid-cols-5 gap-2 sm:gap-3"
        >
          {stats.tpsSummaries.map((tps, idx) => {
            const isSelected = tps.tpsId === activeTpsId;
            const meta = getStatusMeta(tps.status);
            const StatusIcon = meta.Icon;
            const isLastOddMobile = idx === stats.tpsSummaries.length - 1;

            return (
              <button
                key={tps.tpsId}
                type="button"
                onClick={() => setActiveTpsId(tps.tpsId)}
                data-testid={`fs-tps-strip-${tps.tpsId}`}
                aria-pressed={isSelected}
                className={`text-left rounded-xl px-3 sm:px-3.5 py-2.5 backdrop-blur-xl border transition-all cursor-pointer touch-manipulation focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${
                  isLastOddMobile ? 'col-span-2 sm:col-span-1' : ''
                } ${
                  isSelected
                    ? 'bg-white/[0.13] border-white/40 shadow-[inset_0_1px_0_rgba(255,255,255,0.22)]'
                    : 'bg-white/[0.05] border-white/[0.12] hover:bg-white/[0.09]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs sm:text-sm font-extrabold text-white">
                    {tps.label}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 text-[11px] font-semibold whitespace-nowrap ${meta.textClass}`}
                  >
                    <StatusIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>{meta.shortLabel}</span>
                  </span>
                </div>

                <div className="mt-1.5 flex items-baseline justify-between gap-2 font-mono tabular-nums">
                  <span className="text-base sm:text-xl font-bold text-white">
                    {formatVoteNumber(tps.totalBallots)}
                  </span>
                  <span className="text-[10px] sm:text-[11px] text-slate-400">
                    Sah {formatVoteNumber(tps.validVotes)} · TS {formatVoteNumber(tps.invalidVotes)}
                  </span>
                </div>
              </button>
            );
          })}
        </section>
      </div>

      <VictoryCelebrationModal
        isOpen={isVictoryModalOpen}
        stats={stats}
        onClose={() => setIsVictoryModalOpen(false)}
        onDownloadOverallPdf={onDownloadOverallPdf}
      />
    </div>
  );
}
