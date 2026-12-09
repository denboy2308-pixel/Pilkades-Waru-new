import { useState } from 'react';
import type { CandidateSummary } from '../types/realCount';
import { formatPercentage, formatVoteNumber } from '../utils/calculations';

interface VoteBarChartProps {
  candidates: CandidateSummary[];
  totalValidVotes: number;
}

export function VoteBarChart({ candidates, totalValidVotes }: VoteBarChartProps) {
  const [orientation, setOrientation] = useState<'vertical' | 'horizontal'>('vertical');

  const maxVotes = Math.max(1, ...candidates.map((c) => c.totalVotes));
  // Scale vertical chart nicely to max percentage or 100%
  const yAxisMax = totalValidVotes > 0 ? Math.max(maxVotes, Math.ceil(totalValidVotes * 0.5)) : 100;

  return (
    <section
      id="grafik"
      aria-labelledby="grafik-heading"
      className="scroll-mt-20 bg-white rounded-xl border border-slate-200 p-4 sm:p-6"
    >
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 sm:pb-5 border-b border-slate-100">
        <div>
          <h2
            id="grafik-heading"
            className="text-lg sm:text-2xl font-bold text-[#0F2140] tracking-tight"
          >
            Grafik Perbandingan Suara
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
            Grafik bergerak otomatis setiap kali Timses TPS memperbarui perolehan suara.
          </p>
        </div>

        {/* Interactive segmented orientation switcher */}
        <div
          role="group"
          aria-label="Mode tampilan grafik"
          className="grid grid-cols-2 sm:inline-flex items-center p-1 bg-slate-100 rounded-lg w-full sm:w-auto"
        >
          <button
            type="button"
            onClick={() => setOrientation('vertical')}
            className={`min-h-[38px] px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer touch-manipulation ${
              orientation === 'vertical'
                ? 'bg-white text-[#0F2140] shadow-xs'
                : 'text-slate-600 hover:text-[#0F2140]'
            }`}
          >
            Batang Vertikal
          </button>
          <button
            type="button"
            onClick={() => setOrientation('horizontal')}
            className={`min-h-[38px] px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer touch-manipulation ${
              orientation === 'horizontal'
                ? 'bg-white text-[#0F2140] shadow-xs'
                : 'text-slate-600 hover:text-[#0F2140]'
            }`}
          >
            Batang Horizontal
          </button>
        </div>
      </div>

      {totalValidVotes === 0 && (
        <div className="mt-5 py-3 px-4 rounded-lg bg-slate-50 border border-slate-200/80 text-sm text-slate-600">
          Belum ada suara sah yang tercatat. Grafik akan langsung naik secara otomatis saat Timses TPS 1 – TPS 5 mulai menginput suara.
        </div>
      )}

      {orientation === 'vertical' ? (
        <div className="mt-6" data-testid="vote-bar-chart-vertical">
          {/* Chart gridlines + 5 responsive vertical bars */}
          <div className="relative pt-6">
            {/* Subtle horizontal reference lines */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-6 bottom-16 flex flex-col justify-between"
            >
              {[100, 75, 50, 25, 0].map((tick) => (
                <div key={tick} className="w-full border-t border-dashed border-slate-200/80" />
              ))}
            </div>

            <div className="relative z-10 grid grid-cols-5 gap-1.5 sm:gap-6 items-end h-56 sm:h-72 px-0.5 sm:px-4">
              {candidates.map((item) => {
                const heightRatio =
                  totalValidVotes > 0
                    ? Math.max(0.03, Math.min(1, item.totalVotes / yAxisMax))
                    : 0;

                return (
                  <div
                    key={item.candidate.id}
                    className="h-full flex flex-col justify-end items-center min-w-0"
                  >
                    {/* Value & percentage above bar */}
                    <div className="text-center mb-1.5 sm:mb-2">
                      <p className="text-[11px] sm:text-sm font-mono font-bold tabular-nums text-[#0F2140]">
                        {formatVoteNumber(item.totalVotes)}
                      </p>
                      <p
                        className={`text-[10px] sm:text-[11px] font-mono tabular-nums ${
                          item.isLeading ? 'text-[#C8102E] font-semibold' : 'text-slate-500'
                        }`}
                      >
                        {formatPercentage(item.percentageOfValid)}
                      </p>
                    </div>

                    {/* Bar column track */}
                    <div className="w-full max-w-[76px] h-32 sm:h-48 bg-slate-100/90 rounded-t-md flex items-end overflow-hidden">
                      <div
                        data-testid={`bar-vertical-${item.candidate.id}`}
                        className="w-full h-full origin-bottom transition-transform duration-300 ease-out rounded-t-md"
                        style={{
                          transform: `scaleY(${heightRatio})`,
                          backgroundColor: item.isLeading ? '#C8102E' : '#0F2140',
                        }}
                      />
                    </div>

                    {/* Candidate label below baseline */}
                    <div className="mt-2 text-center w-full">
                      <p className="text-[10px] sm:text-[11px] font-mono font-semibold text-slate-500">
                        {item.candidate.numberLabel}
                      </p>
                      <p className="text-[10px] sm:text-xs font-bold text-[#0F2140] truncate">
                        {item.candidate.name}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      ) : (
        <div className="mt-6 space-y-4" data-testid="vote-bar-chart-horizontal">
          {candidates.map((item) => {
            const widthRatio =
              totalValidVotes > 0 ? Math.max(0.02, item.percentageOfValid / 100) : 0;

            return (
              <div key={item.candidate.id} className="space-y-1.5">
                <div className="flex items-center justify-between gap-3 text-sm">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-mono text-xs font-bold text-slate-500 shrink-0">
                      {item.candidate.numberLabel}
                    </span>
                    <span className="font-bold text-[#0F2140] truncate">
                      {item.candidate.name}
                    </span>
                  </div>
                  <div className="flex items-center gap-2.5 shrink-0 font-mono tabular-nums">
                    <span className="font-bold text-[#0F2140]">
                      {formatVoteNumber(item.totalVotes)}
                    </span>
                    <span
                      className={`text-xs font-semibold w-12 text-right ${
                        item.isLeading ? 'text-[#C8102E]' : 'text-slate-500'
                      }`}
                    >
                      {formatPercentage(item.percentageOfValid)}
                    </span>
                  </div>
                </div>
                <div className="h-3.5 w-full bg-slate-100 rounded-sm overflow-hidden">
                  <div
                    data-testid={`bar-horizontal-${item.candidate.id}`}
                    className="h-full w-full origin-left transition-transform duration-300 ease-out rounded-sm"
                    style={{
                      transform: `scaleX(${widthRatio})`,
                      backgroundColor: item.isLeading ? '#C8102E' : '#0F2140',
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
