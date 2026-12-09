import { useState } from 'react';
import {
  Award,
  FileDown,
  HeartHandshake,
  Maximize2,
  Minimize2,
  PartyPopper,
  X,
} from 'lucide-react';
import type { VictorySummaryData } from '../utils/victorySummary';
import {
  formatPercentage,
  formatTimestampId,
  formatVoteNumber,
} from '../utils/calculations';
import { CelebrationConfetti } from './CelebrationConfetti';

interface WinnerPortraitProps {
  photoUrl: string;
  name: string;
  initials: string;
  numberLabel: string;
}

function WinnerPortrait({
  photoUrl,
  name,
  initials,
  numberLabel,
}: WinnerPortraitProps) {
  const [hasError, setHasError] = useState(false);

  if (hasError) {
    return (
      <div className="w-full h-full min-h-[220px] bg-gradient-to-br from-[#C8102E] to-[#7F1D1D] flex flex-col items-center justify-center text-white">
        <span className="text-6xl font-display font-extrabold tracking-tight">
          {initials}
        </span>
        <span className="mt-2 text-xs font-mono text-amber-200">
          {numberLabel}
        </span>
      </div>
    );
  }

  return (
    <div className="relative w-full h-full min-h-[220px] max-lg:aspect-[4/3.8] bg-[#C8102E] overflow-hidden">
      <img
        src={photoUrl}
        alt={`Foto resmi Kepala Desa Waru terpilih ${name}`}
        referrerPolicy="no-referrer"
        onError={() => setHasError(true)}
        className="w-full h-full object-cover object-top"
      />
    </div>
  );
}

function MiniBarAvatar({
  photoUrl,
  name,
  initials,
  isWinner,
  compact = false,
}: {
  photoUrl: string;
  name: string;
  initials: string;
  isWinner: boolean;
  compact?: boolean;
}) {
  const [hasError, setHasError] = useState(false);
  const sizeClass = compact ? 'w-5 h-5' : 'w-7 h-7';

  if (hasError) {
    return (
      <div
        className={`${sizeClass} rounded-md flex items-center justify-center text-[9px] font-display font-bold shrink-0 ${
          isWinner
            ? 'bg-[#C8102E] text-amber-200 border border-[#F5D061]/60'
            : 'bg-slate-800 text-slate-200 border border-white/15'
        }`}
      >
        {initials}
      </div>
    );
  }

  return (
    <div
      className={`${sizeClass} rounded-md overflow-hidden bg-[#C8102E] shrink-0 ${
        isWinner ? 'border-[1.5px] border-[#F5D061]' : 'border border-white/20'
      }`}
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

export interface VictoryCongratulationBodyProps {
  summary: VictorySummaryData;
  burstKey: number;
  onReplayConfetti: () => void;
  onDownloadOverallPdf: () => void;
  onOpenFullscreenCeremony?: () => void;
  onCloseModal?: () => void;
  isNativeFullscreen?: boolean;
  onToggleNativeFullscreen?: () => void;
  isModal?: boolean;
}

export function VictoryCongratulationBody({
  summary,
  burstKey,
  onReplayConfetti,
  onDownloadOverallPdf,
  onOpenFullscreenCeremony,
  onCloseModal,
  isNativeFullscreen = false,
  onToggleNativeFullscreen,
  isModal = false,
}: VictoryCongratulationBodyProps) {
  const { winner } = summary;

  return (
    <div
      data-testid={isModal ? 'victory-stage-modal-16x9' : 'victory-stage-inline-16x9'}
      className={`relative w-full overflow-hidden rounded-2xl bg-[#08142C] text-white border border-[#F5D061]/35 shadow-[0_24px_64px_-24px_rgba(8,20,44,0.85)] flex flex-col lg:aspect-video ${
        isModal ? 'lg:max-h-full' : ''
      }`}
    >
      {/* Festive ceremonial confetti burst layer */}
      <CelebrationConfetti burstKey={burstKey} contained />

      {/* Subtle ceremonial gold & formal crimson ambient glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <div className="absolute -top-24 -left-20 w-[380px] h-[380px] rounded-full bg-[#F5D061]/12 blur-[110px]" />
        <div className="absolute -bottom-24 -right-20 w-[420px] h-[420px] rounded-full bg-[#C8102E]/18 blur-[120px]" />
      </div>

      {/* Top ceremonial gold-crimson ribbon */}
      <div className="relative z-10 h-1.5 w-full bg-gradient-to-r from-[#CA8A04] via-[#F5D061] to-[#C8102E] shrink-0" />

      {/* 16:9 Stage Inner Container */}
      <div
        className={`relative z-10 flex-1 min-h-0 p-4 sm:p-5 flex flex-col ${
          isModal ? 'lg:px-7 lg:py-5 gap-3.5' : 'lg:px-6 lg:py-3.5 gap-2.5'
        }`}
      >
        {/* ROW 1: COMPACT CEREMONIAL HEADER BAR */}
        <header
          className={`shrink-0 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2 border-b border-white/12 ${
            isModal ? 'pb-3' : 'pb-2'
          }`}
        >
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] sm:text-xs font-medium text-[#F5D061]">
              <span className="inline-flex items-center gap-1.5 font-semibold">
                <Award className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Pengumuman Resmi Real Count Desa Waru</span>
              </span>
              <span aria-hidden="true" className="text-white/30">
                ·
              </span>
              <span className="text-slate-200 tabular-nums">
                {summary.completedTpsCount}/{summary.totalTpsCount} TPS Selesai
              </span>
              <span aria-hidden="true" className="text-white/30">
                ·
              </span>
              <span className="text-slate-300 tabular-nums">
                {formatTimestampId(summary.lastUpdated)}
              </span>
            </div>

            <h2
              data-testid="victory-headline"
              className="text-lg sm:text-xl lg:text-2xl xl:text-[26px] font-display font-extrabold tracking-tight text-white [text-wrap:balance] leading-tight"
            >
              {summary.headline}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onReplayConfetti}
              data-testid="btn-replay-confetti"
              className="min-h-[38px] px-3 py-1.5 rounded-xl bg-[#F5D061]/15 hover:bg-[#F5D061]/25 border border-[#F5D061]/45 text-[#FDE68A] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F5D061]"
            >
              <PartyPopper className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Rayakan</span>
            </button>

            <button
              type="button"
              onClick={onDownloadOverallPdf}
              data-testid={isModal ? 'btn-victory-modal-pdf' : 'btn-victory-pdf'}
              className="min-h-[38px] px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              <FileDown className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Unduh PDF</span>
            </button>

            {!isModal && onOpenFullscreenCeremony && (
              <button
                type="button"
                onClick={onOpenFullscreenCeremony}
                data-testid="btn-open-victory-modal"
                className="min-h-[38px] px-3 py-1.5 rounded-xl bg-[#CA8A04] hover:bg-[#A16207] border border-[#F5D061]/50 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F5D061]"
              >
                <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Mode Layar Penuh</span>
              </button>
            )}

            {isModal && onToggleNativeFullscreen && (
              <button
                type="button"
                onClick={onToggleNativeFullscreen}
                data-testid="btn-victory-toggle-native-fs"
                aria-label={
                  isNativeFullscreen
                    ? 'Keluar dari layar penuh browser'
                    : 'Perbesar ke layar penuh monitor'
                }
                className="min-h-[38px] px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/18 border border-white/20 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                {isNativeFullscreen ? (
                  <>
                    <Minimize2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span className="hidden sm:inline">Normal</span>
                  </>
                ) : (
                  <>
                    <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span className="hidden sm:inline">Layar Penuh</span>
                  </>
                )}
              </button>
            )}

            {isModal && onCloseModal && (
              <button
                type="button"
                onClick={onCloseModal}
                data-testid="btn-close-victory-modal"
                aria-label="Tutup tampilan ucapan selamat"
                className="min-h-[38px] px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Tutup</span>
              </button>
            )}
          </div>
        </header>

        {/* ROW 2: 16:9 TWO-COLUMN CEREMONIAL STAGE (STRETCHES TO EXACT FRAME HEIGHT) */}
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-5 items-stretch">
          {/* LEFT COLUMN (4/12): FRAMED PORTRAIT & MANDATE METRICS */}
          <div className="lg:col-span-4 min-h-0 flex flex-col">
            <div className="flex-1 min-h-0 rounded-xl overflow-hidden border-2 border-[#F5D061]/55 bg-[#0F2140] shadow-lg flex flex-col">
              <div className="flex-1 min-h-0">
                <WinnerPortrait
                  photoUrl={winner.candidate.photoUrl}
                  name={winner.candidate.name}
                  initials={winner.candidate.initials}
                  numberLabel={winner.candidate.numberLabel}
                />
              </div>

              <div className="shrink-0 p-3.5 lg:p-4 space-y-2.5 bg-[#0D1D3A]">
                <div>
                  <p className="text-[11px] font-medium text-[#F5D061]">
                    {summary.isSoleWinner
                      ? `Kepala Desa Waru Terpilih · ${winner.candidate.numberLabel}`
                      : `Perolehan Tertinggi Imbang · ${winner.candidate.numberLabel}`}
                  </p>
                  <h3
                    data-testid="victory-winner-name"
                    className="mt-0.5 text-xl xl:text-2xl font-display font-extrabold tracking-tight text-white leading-tight truncate"
                  >
                    {winner.candidate.name}
                  </h3>
                </div>

                <div className="grid grid-cols-3 divide-x divide-white/12 pt-2.5 border-t border-white/12 font-mono tabular-nums">
                  <div className="pr-2">
                    <p className="text-[10px] font-sans text-slate-300">
                      Suara Sah
                    </p>
                    <p
                      data-testid="victory-winner-votes"
                      className="text-base xl:text-lg font-bold text-white"
                    >
                      {formatVoteNumber(winner.totalVotes)}
                    </p>
                  </div>
                  <div className="px-2">
                    <p className="text-[10px] font-sans text-slate-300">
                      Persentase
                    </p>
                    <p
                      data-testid="victory-winner-pct"
                      className="text-base xl:text-lg font-bold text-[#F5D061]"
                    >
                      {formatPercentage(winner.percentageOfValid)}
                    </p>
                  </div>
                  <div className="pl-2">
                    <p className="text-[10px] font-sans text-slate-300">
                      {summary.isSoleWinner ? 'Selisih' : 'Status'}
                    </p>
                    <p className="text-sm xl:text-base font-bold text-emerald-300">
                      {summary.isSoleWinner
                        ? `+${formatVoteNumber(summary.voteMargin)}`
                        : 'Imbang'}
                    </p>
                  </div>
                </div>

                <p className="text-[11px] text-slate-300 pt-2 border-t border-white/10 tabular-nums leading-snug">
                  Sah {formatVoteNumber(summary.totalValidVotes)} /{' '}
                  {formatVoteNumber(summary.totalBallots)} masuk · Partisipasi{' '}
                  {formatPercentage(summary.turnoutPercentage)} ({formatVoteNumber(summary.totalDpt)} DPT)
                </p>
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN (8/12): PRAYERS, 5-CANDIDATE COMPARISON CHART, & GRATITUDE */}
          <div
            className={`lg:col-span-8 min-h-0 flex flex-col justify-between ${
              isModal ? 'gap-3' : 'gap-2'
            }`}
          >
            {/* 1. UCAPAN SELAMAT & 3 PILAR DOA */}
            <div className={isModal ? 'shrink-0 space-y-2.5' : 'shrink-0 space-y-1.5'}>
              <p
                data-testid="victory-opening-greeting"
                className={`text-slate-100 ${
                  isModal
                    ? 'text-xs sm:text-sm lg:text-[15px] leading-relaxed'
                    : 'text-xs lg:text-[13px] leading-snug'
                }`}
              >
                {summary.openingGreeting}
              </p>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                {summary.prayers.map((prayer, index) => (
                  <div
                    key={prayer.id}
                    className={`rounded-xl bg-white/[0.05] border border-white/12 space-y-0.5 ${
                      isModal ? 'px-3 py-2.5' : 'px-2.5 py-2'
                    }`}
                  >
                    <p className="text-[10px] font-mono text-[#F5D061]">
                      0{index + 1}. Doa &amp; Harapan
                    </p>
                    <h4
                      className={`font-display font-bold text-white leading-snug ${
                        isModal ? 'text-xs' : 'text-[11px]'
                      }`}
                    >
                      {prayer.title}
                    </h4>
                    <p
                      className={`text-slate-200 leading-snug ${
                        isModal ? 'text-[11px]' : 'text-[10px]'
                      }`}
                    >
                      {prayer.text}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* 2. GRAFIK PERBANDINGAN HASIL SUARA AKHIR (5 KANDIDAT) */}
            <div
              data-testid="victory-comparison-chart"
              className={`flex-1 min-h-0 rounded-xl bg-white/[0.04] border border-white/12 flex flex-col justify-between ${
                isModal ? 'px-4 py-3 gap-2' : 'px-3.5 py-2 gap-1.5'
              }`}
            >
              <div className="shrink-0 flex flex-wrap items-baseline justify-between gap-2 pb-1 border-b border-white/10">
                <h3
                  className={`font-display font-bold text-white ${
                    isModal ? 'text-xs sm:text-sm' : 'text-xs'
                  }`}
                >
                  Grafik Perbandingan Hasil Suara Akhir (TPS 1 – TPS 5)
                </h3>
                <span className="text-[11px] font-mono text-slate-300 tabular-nums">
                  Total Sah: {formatVoteNumber(summary.totalValidVotes)} suara
                </span>
              </div>

              <div
                className={`flex-1 min-h-0 flex flex-col justify-between ${
                  isModal ? 'gap-1.5' : 'gap-1'
                }`}
              >
                {summary.rankedBars.map((bar) => (
                  <div
                    key={bar.candidate.id}
                    data-testid={`victory-bar-c${bar.candidate.id}`}
                    className={isModal ? 'space-y-1' : 'space-y-0.5'}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className={`w-5 text-[11px] font-mono font-bold tabular-nums shrink-0 ${
                            bar.isWinner ? 'text-[#F5D061]' : 'text-slate-400'
                          }`}
                        >
                          #{bar.rank}
                        </span>
                        <MiniBarAvatar
                          photoUrl={bar.candidate.photoUrl}
                          name={bar.candidate.name}
                          initials={bar.candidate.initials}
                          isWinner={bar.isWinner}
                          compact={!isModal}
                        />
                        <span className="text-[11px] font-mono text-slate-300 shrink-0">
                          {bar.candidate.numberLabel}
                        </span>
                        <span
                          className={`font-bold truncate ${
                            isModal ? 'text-xs sm:text-[13px]' : 'text-xs'
                          } ${bar.isWinner ? 'text-[#FDE68A]' : 'text-white'}`}
                        >
                          {bar.candidate.name}
                        </span>
                      </div>

                      <div className="flex items-baseline gap-2.5 font-mono tabular-nums shrink-0">
                        <span
                          className={`font-bold text-white ${
                            isModal ? 'text-xs sm:text-sm' : 'text-xs'
                          }`}
                        >
                          {formatVoteNumber(bar.totalVotes)}
                        </span>
                        <span
                          className={`font-bold w-12 text-right ${
                            isModal ? 'text-[11px] sm:text-xs' : 'text-[11px]'
                          } ${bar.isWinner ? 'text-[#F5D061]' : 'text-sky-300'}`}
                        >
                          {formatPercentage(bar.percentageOfValid)}
                        </span>
                      </div>
                    </div>

                    <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                      <div
                        className={`h-full w-full origin-left rounded-full transition-transform duration-500 ease-out ${
                          bar.isWinner
                            ? 'bg-gradient-to-r from-[#CA8A04] via-[#F5D061] to-[#FDE68A]'
                            : 'bg-gradient-to-r from-[#1D4ED8] to-[#38BDF8]'
                        }`}
                        style={{ transform: `scaleX(${bar.barRatio})` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* 3. UCAPAN TERIMA KASIH UNTUK TIMSES, KADER, & KELUARGA */}
            <div
              data-testid="victory-gratitude-block"
              className={`shrink-0 rounded-xl bg-[#0F2140]/90 border border-[#F5D061]/30 space-y-1 ${
                isModal ? 'px-4 py-3' : 'px-3.5 py-2'
              }`}
            >
              <div className="flex items-center gap-2 text-[#F5D061]">
                <HeartHandshake className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <h3
                  className={`font-display font-bold text-white ${
                    isModal ? 'text-xs sm:text-sm' : 'text-xs'
                  }`}
                >
                  {summary.gratitudeTitle}
                </h3>
              </div>
              <p
                className={`text-slate-100 ${
                  isModal
                    ? 'text-[11px] sm:text-xs leading-relaxed'
                    : 'text-[10.5px] leading-snug'
                }`}
              >
                {summary.gratitudeMessage}
              </p>
              <p
                className={`pt-1 border-t border-white/10 font-medium text-[#FDE68A] italic ${
                  isModal ? 'text-[11px]' : 'text-[10px]'
                }`}
              >
                “{summary.closingNote}”
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
