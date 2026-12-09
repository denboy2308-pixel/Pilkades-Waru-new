import { FileDown, Maximize2 } from 'lucide-react';
import type { AggregatedStats } from '../types/realCount';
import { formatPercentage, formatTimestampId, formatVoteNumber } from '../utils/calculations';
import { canDownloadOverallPdf } from '../utils/pdfReportData';

interface SummaryHeroProps {
  stats: AggregatedStats;
  isLiveConnected: boolean;
  onEnterFullscreen: () => void;
  onDownloadOverallPdf: () => void;
}

export function SummaryHero({
  stats,
  isLiveConnected,
  onEnterFullscreen,
  onDownloadOverallPdf,
}: SummaryHeroProps) {
  const validShare =
    stats.totalBallots > 0 ? (stats.totalValidVotes / stats.totalBallots) * 100 : 0;
  const invalidShare =
    stats.totalBallots > 0 ? (stats.totalInvalidVotes / stats.totalBallots) * 100 : 0;
  const isOverallPdfReady = canDownloadOverallPdf(stats);

  return (
    <section
      id="ringkasan"
      aria-labelledby="hero-heading"
      className="bg-[#0F2140] text-white border-b border-[#18325E]"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-9 lg:py-10">
        {/* Title, live timestamp metadata & Primary Broadcast / PDF Actions */}
        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4 sm:gap-5 pb-5 sm:pb-7 border-b border-white/12">
          <div>
            <p className="text-[11px] sm:text-sm font-medium text-slate-300 tracking-wide mb-1.5 sm:mb-2">
              Rekapitulasi Resmi Perhitungan Suara · TPS 1 – TPS 5 · Total DPT{' '}
              <span className="font-mono font-semibold text-white tabular-nums">
                {formatVoteNumber(stats.totalDpt)}
              </span>
            </p>
            <h1
              id="hero-heading"
              className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight text-white [text-wrap:balance]"
            >
              Real Count Perhitungan Suara
            </h1>
            <div className="mt-3 flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-y-1 sm:gap-x-3 text-xs sm:text-sm text-slate-300">
              <span className="inline-flex items-center gap-2 font-medium text-white">
                <span
                  aria-hidden="true"
                  className={`w-2 h-2 rounded-full ${
                    isLiveConnected ? 'bg-emerald-400' : 'bg-amber-400'
                  }`}
                />
                {isLiveConnected ? 'Sinkronisasi Real-Time Aktif' : 'Mode Penyimpanan Lokal'}
              </span>
              <span aria-hidden="true" className="hidden sm:inline text-slate-500">
                ·
              </span>
              <span className="tabular-nums" data-testid="last-updated-timestamp">
                Update terakhir: {formatTimestampId(stats.lastUpdated)}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 sm:gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onDownloadOverallPdf}
              disabled={!isOverallPdfReady}
              data-testid="btn-public-pdf-overall"
              title={
                isOverallPdfReady
                  ? 'Unduh PDF rekapitulasi lengkap TPS 1 – TPS 5'
                  : `Tersedia setelah semua 5 TPS ditandai selesai (${stats.completedTpsCount}/${stats.totalTpsCount} selesai)`
              }
              className={`min-h-[44px] px-3 sm:px-4 py-2 sm:py-2.5 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 sm:gap-2 transition-colors whitespace-nowrap shrink-0 touch-manipulation focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${
                isOverallPdfReady
                  ? 'bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer'
                  : 'bg-white/5 border border-white/15 text-slate-400 cursor-not-allowed'
              }`}
            >
              <FileDown className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="truncate">
                {isOverallPdfReady
                  ? 'Unduh PDF Rekap'
                  : `PDF (${stats.completedTpsCount}/${stats.totalTpsCount} TPS)`}
              </span>
            </button>

            <button
              type="button"
              onClick={onEnterFullscreen}
              data-testid="btn-enter-fullscreen"
              className="min-h-[44px] px-3 sm:px-4 py-2 sm:py-2.5 rounded-xl bg-white/10 hover:bg-white/18 border border-white/20 backdrop-blur-md text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 sm:gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer touch-manipulation focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              <Maximize2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="truncate">Mode Layar Penuh</span>
            </button>
          </div>
        </div>

        {/* 2-col compact mobile / 5-col desktop summary strip separated by subtle hairlines */}
        <div className="grid grid-cols-2 lg:grid-cols-5 lg:divide-x divide-white/12 pt-5 sm:pt-6 gap-x-4 gap-y-4 sm:gap-y-5 lg:gap-0">
          <div className="pr-2 lg:pr-5 border-r border-white/12 lg:border-r-0">
            <p className="text-[11px] sm:text-xs font-medium text-slate-300">
              Total Suara Masuk
            </p>
            <p
              data-testid="total-ballots-count"
              className="mt-1 sm:mt-1.5 text-2xl sm:text-3xl lg:text-4xl font-mono font-bold tabular-nums tracking-tight text-white"
            >
              {formatVoteNumber(stats.totalBallots)}
            </p>
            <p className="mt-0.5 sm:mt-1 text-[11px] sm:text-xs text-slate-400 tabular-nums">
              Sah + Tidak Sah
            </p>
          </div>

          <div className="lg:px-5">
            <p className="text-[11px] sm:text-xs font-medium text-slate-300">
              Total DPT &amp; Partisipasi
            </p>
            <p
              data-testid="public-total-dpt"
              className="mt-1 sm:mt-1.5 text-2xl sm:text-3xl lg:text-4xl font-mono font-bold tabular-nums tracking-tight text-sky-200"
            >
              {formatVoteNumber(stats.totalDpt)}
            </p>
            <p className="mt-0.5 sm:mt-1 text-[11px] sm:text-xs text-slate-300 tabular-nums">
              {formatPercentage(stats.turnoutPercentage)} · Sisa{' '}
              {formatVoteNumber(stats.remainingDpt)}
            </p>
          </div>

          <div className="pt-3.5 lg:pt-0 pr-2 lg:px-5 border-t lg:border-t-0 border-r lg:border-r-0 border-white/12">
            <p className="text-[11px] sm:text-xs font-medium text-slate-300">Suara Sah</p>
            <p
              data-testid="total-valid-count"
              className="mt-1 sm:mt-1.5 text-2xl sm:text-3xl lg:text-4xl font-mono font-bold tabular-nums tracking-tight text-white"
            >
              {formatVoteNumber(stats.totalValidVotes)}
            </p>
            <p className="mt-0.5 sm:mt-1 text-[11px] sm:text-xs text-slate-400 tabular-nums">
              {formatPercentage(validShare)} dari suara
            </p>
          </div>

          <div className="pt-3.5 lg:pt-0 lg:px-5 border-t lg:border-t-0 border-white/12">
            <p className="text-[11px] sm:text-xs font-medium text-slate-300">Suara Tidak Sah</p>
            <p
              data-testid="total-invalid-count"
              className="mt-1 sm:mt-1.5 text-2xl sm:text-3xl lg:text-4xl font-mono font-bold tabular-nums tracking-tight text-amber-200"
            >
              {formatVoteNumber(stats.totalInvalidVotes)}
            </p>
            <p className="mt-0.5 sm:mt-1 text-[11px] sm:text-xs text-slate-400 tabular-nums">
              {formatPercentage(invalidShare)} rusak / tidak sah
            </p>
          </div>

          <div className="col-span-2 lg:col-span-1 pt-3.5 lg:pt-0 lg:pl-5 border-t lg:border-t-0 border-white/12">
            <div className="flex items-baseline justify-between lg:block gap-2">
              <p className="text-[11px] sm:text-xs font-medium text-slate-300">
                Progres Finalisasi TPS
              </p>
              <p
                data-testid="tps-progress-label"
                className="lg:mt-1.5 text-lg sm:text-2xl lg:text-3xl font-display font-bold tabular-nums tracking-tight text-white"
              >
                {stats.completedTpsCount} dari {stats.totalTpsCount} TPS Selesai
              </p>
            </div>
            {/* 5-segment TPS completion bar */}
            <div
              className="mt-2.5 grid grid-cols-5 gap-1.5"
              aria-label={`Progres ${stats.completedTpsCount} dari ${stats.totalTpsCount} TPS selesai`}
            >
              {stats.tpsSummaries.map((tps) => (
                <div key={tps.tpsId} className="space-y-1">
                  <div
                    className={`h-1.5 rounded-xs transition-colors ${
                      tps.isFinalized
                        ? 'bg-emerald-400'
                        : tps.totalBallots > 0
                        ? 'bg-[#C8102E]'
                        : 'bg-white/20'
                    }`}
                  />
                  <span className="block text-[11px] font-mono tabular-nums text-slate-300">
                    T{tps.tpsId}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
