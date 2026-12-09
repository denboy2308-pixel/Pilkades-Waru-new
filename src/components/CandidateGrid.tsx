import { useState } from 'react';
import type { CandidateSummary } from '../types/realCount';
import { formatPercentage, formatVoteNumber } from '../utils/calculations';

interface CandidateGridProps {
  candidates: CandidateSummary[];
  totalValidVotes: number;
}

function CandidatePortrait({
  photoUrl,
  name,
  initials,
  numberLabel,
  wrapperClass = 'w-full aspect-[195/189]',
}: {
  photoUrl: string;
  name: string;
  initials: string;
  numberLabel: string;
  wrapperClass?: string;
}) {
  const [hasError, setHasError] = useState(false);

  if (hasError) {
    return (
      <div
        className={`${wrapperClass} bg-[#C8102E] flex flex-col items-center justify-center text-white relative shrink-0`}
      >
        <span className="absolute top-3 left-3 text-xs font-bold bg-[#0F2140] text-white px-2.5 py-1 rounded-full">
          {numberLabel}
        </span>
        <span className="text-3xl font-display font-extrabold tracking-tight">
          {initials}
        </span>
      </div>
    );
  }

  return (
    <div className={`${wrapperClass} bg-[#C8102E] overflow-hidden shrink-0`}>
      <img
        src={photoUrl}
        alt={`Foto resmi kandidat ${numberLabel} ${name}`}
        referrerPolicy="no-referrer"
        onError={() => setHasError(true)}
        className="w-full h-full object-cover object-top"
      />
    </div>
  );
}

export function CandidateGrid({ candidates, totalValidVotes }: CandidateGridProps) {
  return (
    <section id="kandidat" aria-labelledby="kandidat-heading" className="scroll-mt-20">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2 mb-5">
        <div>
          <h2
            id="kandidat-heading"
            className="text-xl sm:text-2xl font-bold text-[#0F2140] tracking-tight"
          >
            Perolehan Suara Kandidat
          </h2>
          <p className="text-sm text-slate-600 mt-0.5">
            Persentase dihitung berdasarkan total suara sah yang masuk dari TPS 1 – TPS 5.
          </p>
        </div>
        <p className="text-xs text-slate-500 tabular-nums">
          Total suara sah: <strong className="font-mono text-[#0F2140]">{formatVoteNumber(totalValidVotes)}</strong>
        </p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
        {candidates.map((item, idx) => {
          const shareRatio = Math.max(0, Math.min(1, item.percentageOfValid / 100));
          const isLastOddMobile =
            candidates.length % 2 === 1 && idx === candidates.length - 1;

          return (
            <article
              key={item.candidate.id}
              data-testid={`candidate-card-${item.candidate.id}`}
              className={`bg-white rounded-xl overflow-hidden border transition-colors flex ${
                isLastOddMobile
                  ? 'col-span-2 md:col-span-1 flex-row md:flex-col'
                  : 'flex-col'
              } ${
                item.isLeading
                  ? 'border-[#C8102E] shadow-sm'
                  : 'border-slate-200 hover:border-slate-300'
              }`}
            >
              <CandidatePortrait
                photoUrl={item.candidate.photoUrl}
                name={item.candidate.name}
                initials={item.candidate.initials}
                numberLabel={item.candidate.numberLabel}
                wrapperClass={
                  isLastOddMobile
                    ? 'w-36 sm:w-44 md:w-full aspect-[195/189]'
                    : 'w-full aspect-[195/189]'
                }
              />

              <div className="p-3 sm:p-4 flex flex-col flex-1 justify-between min-w-0">
                <div>
                  <div className="flex items-center justify-between gap-1 text-[11px] sm:text-xs text-slate-500 mb-1">
                    <span className="font-semibold text-[#0F2140] whitespace-nowrap">
                      {item.candidate.numberLabel}
                    </span>
                    {item.isLeading ? (
                      <span className="font-semibold text-[#C8102E] truncate">
                        Unggul
                      </span>
                    ) : item.rank > 0 ? (
                      <span className="tabular-nums whitespace-nowrap">#{item.rank}</span>
                    ) : (
                      <span className="truncate">Menunggu</span>
                    )}
                  </div>

                  <h3 className="text-sm sm:text-base font-extrabold text-[#0F2140] tracking-tight leading-snug line-clamp-2">
                    {item.candidate.name}
                  </h3>
                </div>

                <div className="mt-3 sm:mt-4 pt-2.5 sm:pt-3 border-t border-slate-100">
                  <div className="flex items-baseline justify-between gap-1.5">
                    <span
                      data-testid={`candidate-votes-${item.candidate.id}`}
                      className="text-xl sm:text-2xl font-mono font-bold tabular-nums text-[#0F2140]"
                    >
                      {formatVoteNumber(item.totalVotes)}
                    </span>
                    <span
                      data-testid={`candidate-pct-${item.candidate.id}`}
                      className={`text-xs sm:text-sm font-mono font-bold tabular-nums ${
                        item.isLeading ? 'text-[#C8102E]' : 'text-slate-600'
                      }`}
                    >
                      {formatPercentage(item.percentageOfValid)}
                    </span>
                  </div>
                  <p className="text-[10px] sm:text-[11px] text-slate-500 mt-0.5">suara sah</p>

                  {/* GPU-composited progress track */}
                  <div className="mt-2 sm:mt-2.5 h-1.5 w-full bg-slate-100 rounded-xs overflow-hidden">
                    <div
                      className="h-full w-full origin-left transition-transform duration-300 ease-out"
                      style={{
                        transform: `scaleX(${shareRatio})`,
                        backgroundColor: item.isLeading ? '#C8102E' : '#0F2140',
                      }}
                    />
                  </div>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
