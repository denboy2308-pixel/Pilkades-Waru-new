import { useState } from 'react';
import { CheckCircle2, Clock, FileDown } from 'lucide-react';
import { TPS_IDS } from '../data/candidates';
import type { AggregatedStats, TpsId } from '../types/realCount';
import { formatPercentage, formatVoteNumber } from '../utils/calculations';
import { canDownloadOverallPdf, canDownloadTpsPdf } from '../utils/pdfReportData';

interface TpsBreakdownTableProps {
  stats: AggregatedStats;
  onDownloadTpsPdf: (tpsId: TpsId) => void;
  onDownloadOverallPdf: () => void;
}

export function TpsBreakdownTable({
  stats,
  onDownloadTpsPdf,
  onDownloadOverallPdf,
}: TpsBreakdownTableProps) {
  const [selectedTps, setSelectedTps] = useState<'all' | TpsId>('all');

  const visibleTpsIds = selectedTps === 'all' ? TPS_IDS : [selectedTps];
  const isOverallPdfReady = canDownloadOverallPdf(stats);

  return (
    <section
      id="rekap-tps"
      aria-labelledby="rekap-tps-heading"
      className="scroll-mt-20 bg-white rounded-xl border border-slate-200 overflow-hidden"
    >
      <div className="p-4 sm:p-6 border-b border-slate-200 flex flex-col md:flex-row md:items-center md:justify-between gap-3.5 sm:gap-4">
        <div>
          <h2
            id="rekap-tps-heading"
            className="text-lg sm:text-2xl font-bold text-[#0F2140] tracking-tight"
          >
            Rincian Perolehan Suara Per TPS
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
            Transparansi rekapitulasi suara sah, suara tidak sah, dan status penyelesaian dari TPS 1 sampai TPS 5.
          </p>
        </div>

        {/* Interactive TPS filter buttons */}
        <div
          role="group"
          aria-label="Filter tampilan kolom TPS"
          className="grid grid-cols-3 sm:inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg w-full sm:w-auto"
        >
          <button
            type="button"
            onClick={() => setSelectedTps('all')}
            className={`min-h-[38px] px-2.5 sm:px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer touch-manipulation ${
              selectedTps === 'all'
                ? 'bg-white text-[#0F2140] shadow-xs'
                : 'text-slate-600 hover:text-[#0F2140]'
            }`}
          >
            Semua TPS
          </button>
          {TPS_IDS.map((id) => (
            <button
              key={id}
              type="button"
              onClick={() => setSelectedTps(id)}
              className={`min-h-[38px] px-2.5 sm:px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer touch-manipulation ${
                selectedTps === id
                  ? 'bg-white text-[#0F2140] shadow-xs'
                  : 'text-slate-600 hover:text-[#0F2140]'
              }`}
            >
              TPS {id}
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-x-auto">
        <table
          className={`w-full text-left border-collapse ${
            selectedTps === 'all' ? 'min-w-[660px]' : 'min-w-full'
          }`}
        >
          <thead>
            <tr className="bg-[#0F2140] text-white text-xs font-semibold">
              <th
                scope="col"
                className="sticky left-0 z-10 bg-[#0F2140] py-3.5 px-3.5 sm:px-6 border-r border-white/10 sm:border-r-0"
              >
                Kandidat
              </th>
              {visibleTpsIds.map((tpsId) => (
                <th
                  key={tpsId}
                  scope="col"
                  className="py-3.5 px-3 text-right font-mono tabular-nums"
                >
                  TPS {tpsId}
                </th>
              ))}
              <th scope="col" className="py-3.5 px-4 text-right font-mono tabular-nums">
                Total
              </th>
              <th scope="col" className="py-3.5 px-4 sm:pr-6 text-right font-mono tabular-nums">
                % Sah
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-200 text-sm">
            {stats.candidates.map((row) => (
              <tr
                key={row.candidate.id}
                className={`transition-colors hover:bg-slate-50/90 ${
                  row.isLeading ? 'bg-[#FEF2F3]/50' : ''
                }`}
              >
                <th
                  scope="row"
                  className={`sticky left-0 z-10 py-3 sm:py-3.5 px-3.5 sm:px-6 font-semibold text-[#0F2140] border-r border-slate-200/80 sm:border-r-0 ${
                    row.isLeading ? 'bg-[#FEF2F3]' : 'bg-white'
                  }`}
                >
                  <span className="inline-flex items-center gap-2 sm:gap-2.5 whitespace-nowrap">
                    <span className="font-mono text-[11px] sm:text-xs text-slate-500 w-9 sm:w-10">
                      {row.candidate.numberLabel}
                    </span>
                    <span className="font-bold text-xs sm:text-sm">{row.candidate.name}</span>
                  </span>
                </th>

                {visibleTpsIds.map((tpsId) => (
                  <td
                    key={tpsId}
                    data-testid={`table-c${row.candidate.id}-tps${tpsId}`}
                    className="py-3.5 px-3 text-right font-mono tabular-nums text-slate-700"
                  >
                    {formatVoteNumber(row.perTps[tpsId])}
                  </td>
                ))}

                <td className="py-3.5 px-4 text-right font-mono font-bold tabular-nums text-[#0F2140]">
                  {formatVoteNumber(row.totalVotes)}
                </td>
                <td
                  className={`py-3.5 px-4 sm:pr-6 text-right font-mono font-bold tabular-nums ${
                    row.isLeading ? 'text-[#C8102E]' : 'text-slate-700'
                  }`}
                >
                  {formatPercentage(row.percentageOfValid)}
                </td>
              </tr>
            ))}

            {/* Summary rows: Suara Sah, Suara Tidak Sah, Total Surat Suara, Status */}
            <tr className="bg-slate-50 font-semibold text-[#0F2140] border-t-2 border-slate-300">
              <th
                scope="row"
                className="sticky left-0 z-10 bg-slate-50 py-3 px-3.5 sm:px-6 text-left text-xs sm:text-sm border-r border-slate-200/80 sm:border-r-0"
              >
                Jumlah Suara Sah
              </th>
              {visibleTpsIds.map((tpsId) => {
                const tps = stats.tpsSummaries.find((t) => t.tpsId === tpsId)!;
                return (
                  <td
                    key={tpsId}
                    className="py-3 px-3 text-right font-mono tabular-nums"
                  >
                    {formatVoteNumber(tps.validVotes)}
                  </td>
                );
              })}
              <td className="py-3 px-4 text-right font-mono tabular-nums">
                {formatVoteNumber(stats.totalValidVotes)}
              </td>
              <td className="py-3 px-4 sm:pr-6 text-right font-mono tabular-nums">
                {stats.totalValidVotes > 0 ? '100,0%' : '0,0%'}
              </td>
            </tr>

            <tr className="bg-slate-50/70 text-slate-700">
              <th
                scope="row"
                className="sticky left-0 z-10 bg-[#F9FAFB] py-3 px-3.5 sm:px-6 text-left text-xs sm:text-sm font-medium border-r border-slate-200/80 sm:border-r-0"
              >
                Suara Tidak Sah
              </th>
              {visibleTpsIds.map((tpsId) => {
                const tps = stats.tpsSummaries.find((t) => t.tpsId === tpsId)!;
                return (
                  <td
                    key={tpsId}
                    data-testid={`table-invalid-tps${tpsId}`}
                    className="py-3 px-3 text-right font-mono tabular-nums"
                  >
                    {formatVoteNumber(tps.invalidVotes)}
                  </td>
                );
              })}
              <td className="py-3 px-4 text-right font-mono font-semibold tabular-nums text-amber-800">
                {formatVoteNumber(stats.totalInvalidVotes)}
              </td>
              <td className="py-3 px-4 sm:pr-6 text-right font-mono tabular-nums text-slate-500">
                —
              </td>
            </tr>

            <tr className="bg-slate-100/80 font-bold text-[#0F2140]">
              <th
                scope="row"
                className="sticky left-0 z-10 bg-slate-100 py-3.5 px-3.5 sm:px-6 text-left text-xs sm:text-sm border-r border-slate-200/80 sm:border-r-0"
              >
                Total Surat Suara Dihitung
              </th>
              {visibleTpsIds.map((tpsId) => {
                const tps = stats.tpsSummaries.find((t) => t.tpsId === tpsId)!;
                return (
                  <td
                    key={tpsId}
                    className="py-3.5 px-3 text-right font-mono tabular-nums"
                  >
                    {formatVoteNumber(tps.totalBallots)}
                  </td>
                );
              })}
              <td className="py-3.5 px-4 text-right font-mono tabular-nums">
                {formatVoteNumber(stats.totalBallots)}
              </td>
              <td className="py-3.5 px-4 sm:pr-6 text-right font-mono tabular-nums text-slate-500">
                —
              </td>
            </tr>

            <tr className="bg-white text-xs">
              <th
                scope="row"
                className="sticky left-0 z-10 bg-white py-3.5 px-3.5 sm:px-6 text-left font-semibold text-slate-600 border-r border-slate-200/80 sm:border-r-0"
              >
                Status Penghitungan TPS
              </th>
              {visibleTpsIds.map((tpsId) => {
                const tps = stats.tpsSummaries.find((t) => t.tpsId === tpsId)!;
                return (
                  <td
                    key={tpsId}
                    data-testid={`table-status-tps${tpsId}`}
                    className="py-3.5 px-3 text-right whitespace-nowrap"
                  >
                    {tps.isFinalized ? (
                      <span className="inline-flex items-center justify-end gap-1 font-semibold text-emerald-700">
                        <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                        Selesai
                      </span>
                    ) : (
                      <span className="inline-flex items-center justify-end gap-1 font-medium text-slate-500">
                        <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                        Proses
                      </span>
                    )}
                  </td>
                );
              })}
              <td
                colSpan={2}
                className="py-3.5 px-4 sm:pr-6 text-right font-semibold text-[#0F2140] whitespace-nowrap"
              >
                {stats.completedTpsCount} / {stats.totalTpsCount} TPS Selesai
              </td>
            </tr>

            {/* PDF Download Row per TPS + Overall Recap */}
            <tr className="bg-slate-50/90 text-xs">
              <th
                scope="row"
                className="sticky left-0 z-10 bg-slate-50 py-3.5 px-3.5 sm:px-6 text-left font-semibold text-[#0F2140] border-r border-slate-200/80 sm:border-r-0"
              >
                Unduh Ringkasan PDF
              </th>
              {visibleTpsIds.map((tpsId) => {
                const isReady = canDownloadTpsPdf(stats, tpsId);
                return (
                  <td key={tpsId} className="py-3 px-2 sm:px-3 text-right whitespace-nowrap">
                    <button
                      type="button"
                      disabled={!isReady}
                      onClick={() => onDownloadTpsPdf(tpsId)}
                      data-testid={`btn-table-pdf-tps${tpsId}`}
                      title={
                        isReady
                          ? `Unduh PDF ringkasan resmi TPS ${tpsId}`
                          : `Tersedia setelah TPS ${tpsId} ditandai selesai`
                      }
                      className={`min-h-[36px] px-2.5 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                        isReady
                          ? 'bg-[#0F2140] hover:bg-[#18325E] text-white cursor-pointer'
                          : 'bg-slate-100 border border-slate-200 text-slate-400 cursor-not-allowed'
                      }`}
                    >
                      <FileDown className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>{isReady ? `PDF TPS ${tpsId}` : 'Proses'}</span>
                    </button>
                  </td>
                );
              })}
              <td colSpan={2} className="py-3 px-4 sm:pr-6 text-right whitespace-nowrap">
                <button
                  type="button"
                  disabled={!isOverallPdfReady}
                  onClick={onDownloadOverallPdf}
                  data-testid="btn-table-pdf-overall"
                  title={
                    isOverallPdfReady
                      ? 'Unduh PDF rekapitulasi lengkap TPS 1 – TPS 5'
                      : `Tersedia setelah semua 5 TPS selesai (${stats.completedTpsCount}/${stats.totalTpsCount})`
                  }
                  className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                    isOverallPdfReady
                      ? 'bg-emerald-700 hover:bg-emerald-800 text-white cursor-pointer'
                      : 'bg-slate-100 border border-slate-200 text-slate-400 cursor-not-allowed'
                  }`}
                >
                  <FileDown className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>
                    {isOverallPdfReady
                      ? 'PDF Rekap 5 TPS'
                      : `Rekap (${stats.completedTpsCount}/${stats.totalTpsCount})`}
                  </span>
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  );
}
