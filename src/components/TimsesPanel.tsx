import { useState } from 'react';
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  FileDown,
  Lock,
  LogOut,
  Minus,
  Plus,
  Unlock,
} from 'lucide-react';
import { CANDIDATES } from '../data/candidates';
import type {
  AggregatedStats,
  CandidateId,
  TpsRecord,
} from '../types/realCount';
import {
  formatPercentage,
  formatTimestampId,
  formatVoteNumber,
  getTpsTotalBallots,
  getTpsValidVotes,
} from '../utils/calculations';
import { canDownloadOverallPdf } from '../utils/pdfReportData';
import { canShowVictoryAnnouncement } from '../utils/victorySummary';

interface TimsesPanelProps {
  tpsRecord: TpsRecord;
  stats: AggregatedStats;
  syncError: string | null;
  isSaving: boolean;
  onCandidateDelta: (candidateId: CandidateId, delta: number) => void;
  onCandidateSet: (candidateId: CandidateId, value: number) => void;
  onInvalidDelta: (delta: number) => void;
  onInvalidSet: (value: number) => void;
  onToggleFinalized: (nextFinalized: boolean) => void;
  onDownloadTpsPdf: () => void;
  onDownloadOverallPdf: () => void;
  onOpenVictoryModal: () => void;
  onLogout: () => void;
}

export function TimsesPanel({
  tpsRecord,
  stats,
  syncError,
  isSaving,
  onCandidateDelta,
  onCandidateSet,
  onInvalidDelta,
  onInvalidSet,
  onToggleFinalized,
  onDownloadTpsPdf,
  onDownloadOverallPdf,
  onOpenVictoryModal,
  onLogout,
}: TimsesPanelProps) {
  const [confirmFinalizeOpen, setConfirmFinalizeOpen] = useState(false);
  const [confirmUnlockOpen, setConfirmUnlockOpen] = useState(false);

  const tpsValidVotes = getTpsValidVotes(tpsRecord);
  const tpsTotalBallots = getTpsTotalBallots(tpsRecord);
  const isLocked = tpsRecord.isFinalized;
  const isOverallPdfReady = canDownloadOverallPdf(stats);
  const isVictoryReady = canShowVictoryAnnouncement(stats);

  return (
    <div className="min-h-[calc(100vh-4rem)] pb-14">
      {/* Real-time Timses Header showing current TPS total + Overall total */}
      <section
        aria-label={`Ringkasan Real-Time ${tpsRecord.label}`}
        className="bg-[#0F2140] text-white border-b border-[#18325E]"
      >
        <div className="max-w-4xl mx-auto px-3.5 sm:px-6 py-3.5 sm:py-5">
          <div className="flex items-center justify-between gap-3 pb-3 sm:pb-4 border-b border-white/12">
            <div className="min-w-0">
              <h1 className="text-base sm:text-xl font-extrabold tracking-tight truncate">
                Panel Input {tpsRecord.label}
              </h1>
              <p className="text-[11px] sm:text-xs text-slate-300 tabular-nums truncate">
                {isSaving
                  ? 'Menyimpan perubahan...'
                  : `Update TPS: ${formatTimestampId(tpsRecord.updatedAt)}`}
              </p>
            </div>

            <button
              type="button"
              onClick={onLogout}
              className="min-h-[42px] px-3 sm:px-3.5 py-1.5 rounded-lg border border-white/25 hover:bg-white/10 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer touch-manipulation"
            >
              <LogOut className="w-4 h-4" aria-hidden="true" />
              <span>Keluar TPS</span>
            </button>
          </div>

          {/* Real-time counters: TPS saat ini + Total Keseluruhan */}
          <div className="grid grid-cols-2 divide-x divide-white/15 pt-3 sm:pt-4">
            <div className="pr-3 sm:pr-4">
              <p className="text-[11px] sm:text-xs text-slate-300">
                Total Suara {tpsRecord.label}
              </p>
              <p
                data-testid="timses-tps-total"
                className="mt-0.5 sm:mt-1 text-2xl sm:text-3xl font-mono font-bold tabular-nums text-white"
              >
                {formatVoteNumber(tpsTotalBallots)}
              </p>
              <p className="mt-0.5 text-[11px] sm:text-xs text-slate-300 tabular-nums">
                Sah {formatVoteNumber(tpsValidVotes)} · Tidak Sah{' '}
                {formatVoteNumber(tpsRecord.invalidVotes)}
              </p>
            </div>

            <div className="pl-3 sm:pl-4">
              <p className="text-[11px] sm:text-xs text-slate-300">
                Total Keseluruhan (TPS 1–5)
              </p>
              <p
                data-testid="timses-overall-total"
                className="mt-0.5 sm:mt-1 text-2xl sm:text-3xl font-mono font-bold tabular-nums text-emerald-300"
              >
                {formatVoteNumber(stats.totalBallots)}
              </p>
              <p className="mt-0.5 text-[11px] sm:text-xs text-slate-300 tabular-nums">
                {stats.completedTpsCount} dari {stats.totalTpsCount} TPS Selesai
              </p>
            </div>
          </div>
        </div>
      </section>

      <div className="max-w-4xl mx-auto px-3.5 sm:px-6 pt-4 sm:pt-6 space-y-4 sm:space-y-5">
        {syncError && (
          <div
            role="alert"
            className="p-4 rounded-xl bg-[#FEF2F3] border border-[#C8102E]/30 text-sm text-[#A50D26] font-medium flex items-start gap-2.5"
          >
            <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{syncError}</span>
          </div>
        )}

        {isLocked && (
          <div
            data-testid="tps-locked-banner"
            className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-950 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
          >
            <div className="flex items-start gap-2.5">
              <CheckCircle2
                className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <div>
                <p className="text-sm font-bold">
                  {tpsRecord.label} Telah Ditandai Selesai &amp; Terkunci
                </p>
                <p className="text-xs text-emerald-800 mt-0.5">
                  Tombol tambah/kurang dikunci untuk mencegah perubahan tidak disengaja.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setConfirmUnlockOpen(true)}
              className="min-h-[40px] px-3.5 py-2 rounded-lg border border-emerald-300 bg-white hover:bg-emerald-100/60 text-emerald-900 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Unlock className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Buka Kunci</span>
            </button>
          </div>
        )}

        {/* Candidate input cards — thumb-friendly layout */}
        <section aria-labelledby="input-kandidat-heading" className="space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-0.5 sm:gap-2">
            <h2
              id="input-kandidat-heading"
              className="text-base sm:text-lg font-bold text-[#0F2140]"
            >
              Input Suara Kandidat ({tpsRecord.label})
            </h2>
            <p className="text-[11px] sm:text-xs text-slate-500">
              Ketuk +1 atau ketik angka langsung · Langsung sinkron real-time
            </p>
          </div>

          <div className="space-y-2.5 sm:space-y-3">
            {CANDIDATES.map((candidate) => {
              const count = tpsRecord.votes[candidate.id] ?? 0;
              const tpsShare =
                tpsValidVotes > 0 ? (count / tpsValidVotes) * 100 : 0;
              const shareRatio = Math.max(0, Math.min(1, tpsShare / 100));

              return (
                <div
                  key={candidate.id}
                  data-testid={`timses-candidate-row-${candidate.id}`}
                  className={`bg-white rounded-xl border p-3 sm:p-4 transition-colors ${
                    isLocked ? 'border-slate-200 bg-slate-50/70' : 'border-slate-200'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-3.5">
                    {/* Candidate identity + subtle TPS share bar */}
                    <div className="flex items-center gap-3 sm:gap-3.5 min-w-0 flex-1">
                      <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-lg overflow-hidden bg-[#C8102E] shrink-0 border border-slate-200">
                        <img
                          src={candidate.photoUrl}
                          alt={`Foto ${candidate.name}`}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover object-top scale-125 origin-top"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline justify-between gap-2">
                          <p className="text-[11px] sm:text-xs font-mono font-semibold text-slate-500 truncate">
                            {candidate.numberLabel} · {formatPercentage(tpsShare)} di {tpsRecord.label}
                          </p>
                        </div>
                        <h3 className="text-[15px] sm:text-lg font-extrabold text-[#0F2140] truncate">
                          {candidate.name}
                        </h3>
                        <div className="mt-1.5 h-1.5 w-full max-w-[240px] rounded-full bg-slate-100 overflow-hidden">
                          <div
                            className="h-full w-full origin-left bg-[#0F2140] transition-transform duration-300 ease-out"
                            style={{ transform: `scaleX(${shareRatio})` }}
                          />
                        </div>
                      </div>
                    </div>

                    {/* Thumb-friendly controls: full-width balanced bar on mobile, compact right-aligned on desktop */}
                    <div className="flex items-center gap-2 sm:gap-2.5 pt-2.5 sm:pt-0 border-t sm:border-t-0 border-slate-100 shrink-0">
                      <button
                        type="button"
                        disabled={isLocked || count <= 0}
                        onClick={() => onCandidateDelta(candidate.id, -1)}
                        aria-label={`Kurangi suara ${candidate.name}`}
                        data-testid={`btn-minus-c${candidate.id}`}
                        className="min-w-[52px] min-h-[52px] sm:min-w-[46px] sm:min-h-[46px] px-3 rounded-xl border border-slate-300 bg-white text-slate-700 hover:border-[#C8102E] hover:text-[#C8102E] hover:bg-[#FEF2F3] disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center justify-center transition-colors cursor-pointer active:scale-95 touch-manipulation"
                      >
                        <Minus className="w-5 h-5" aria-hidden="true" />
                      </button>

                      <input
                        type="number"
                        min={0}
                        max={100000}
                        inputMode="numeric"
                        disabled={isLocked}
                        value={count}
                        onFocus={(e) => e.currentTarget.select()}
                        onChange={(e) => {
                          const raw = e.target.value;
                          if (raw === '') {
                            onCandidateSet(candidate.id, 0);
                            return;
                          }
                          const parsed = Number.parseInt(raw, 10);
                          if (!Number.isNaN(parsed)) {
                            onCandidateSet(candidate.id, Math.max(0, parsed));
                          }
                        }}
                        aria-label={`Jumlah suara ${candidate.name} di ${tpsRecord.label}`}
                        data-testid={`input-votes-c${candidate.id}`}
                        className="flex-1 sm:flex-none w-full sm:w-28 min-h-[52px] sm:min-h-[48px] px-2 rounded-xl border border-slate-300 bg-white text-center font-mono font-bold text-xl tabular-nums text-[#0F2140] disabled:bg-slate-100 disabled:text-slate-600 focus:outline-none focus:border-[#0F2140] focus:ring-2 focus:ring-[#0F2140]/15 touch-manipulation"
                      />

                      <button
                        type="button"
                        disabled={isLocked}
                        onClick={() => onCandidateDelta(candidate.id, 1)}
                        aria-label={`Tambah suara ${candidate.name}`}
                        data-testid={`btn-plus-c${candidate.id}`}
                        className="min-w-[112px] sm:min-w-[104px] min-h-[54px] px-4 rounded-xl bg-emerald-700 hover:bg-emerald-800 active:scale-[0.97] disabled:bg-slate-300 disabled:cursor-not-allowed text-white font-bold text-lg inline-flex items-center justify-center gap-1 shadow-xs transition-all cursor-pointer touch-manipulation"
                      >
                        <Plus className="w-6 h-6 stroke-[2.75]" aria-hidden="true" />
                        <span className="font-mono text-base">1</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Dedicated Suara Tidak Sah section */}
        <section aria-labelledby="invalid-votes-heading" className="pt-1">
          <div
            data-testid="timses-invalid-row"
            className={`rounded-xl border p-4 sm:p-5 transition-colors ${
              isLocked
                ? 'bg-slate-50 border-slate-200'
                : 'bg-amber-50/55 border-amber-200/90'
            }`}
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2
                  id="invalid-votes-heading"
                  className="text-base font-extrabold text-[#0F2140]"
                >
                  Suara Tidak Sah (Rusak / Blangko)
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                  Catat surat suara tidak sah agar total surat suara sesuai dengan Daftar Hadir pemilih di {tpsRecord.label}.
                </p>
              </div>

              <div className="flex items-center gap-2 sm:gap-2.5 pt-2.5 sm:pt-0 border-t sm:border-t-0 border-amber-200/70 shrink-0">
                <button
                  type="button"
                  disabled={isLocked || tpsRecord.invalidVotes <= 0}
                  onClick={() => onInvalidDelta(-1)}
                  aria-label="Kurangi suara tidak sah"
                  data-testid="btn-minus-invalid"
                  className="min-w-[52px] min-h-[52px] sm:min-w-[46px] sm:min-h-[46px] px-3 rounded-xl border border-slate-300 bg-white text-slate-700 hover:border-[#C8102E] hover:text-[#C8102E] disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center justify-center transition-colors cursor-pointer active:scale-95 touch-manipulation"
                >
                  <Minus className="w-5 h-5" aria-hidden="true" />
                </button>

                <input
                  type="number"
                  min={0}
                  max={100000}
                  inputMode="numeric"
                  disabled={isLocked}
                  value={tpsRecord.invalidVotes}
                  onFocus={(e) => e.currentTarget.select()}
                  onChange={(e) => {
                    const raw = e.target.value;
                    if (raw === '') {
                      onInvalidSet(0);
                      return;
                    }
                    const parsed = Number.parseInt(raw, 10);
                    if (!Number.isNaN(parsed)) {
                      onInvalidSet(Math.max(0, parsed));
                    }
                  }}
                  aria-label={`Jumlah suara tidak sah di ${tpsRecord.label}`}
                  data-testid="input-invalid-votes"
                  className="flex-1 sm:flex-none w-full sm:w-28 min-h-[52px] sm:min-h-[48px] px-2 rounded-xl border border-slate-300 bg-white text-center font-mono font-bold text-xl tabular-nums text-[#0F2140] disabled:bg-slate-100 disabled:text-slate-600 focus:outline-none focus:border-[#0F2140] touch-manipulation"
                />

                <button
                  type="button"
                  disabled={isLocked}
                  onClick={() => onInvalidDelta(1)}
                  aria-label="Tambah suara tidak sah"
                  data-testid="btn-plus-invalid"
                  className="min-w-[112px] sm:min-w-[104px] min-h-[54px] px-4 rounded-xl bg-amber-600 hover:bg-amber-700 active:scale-[0.97] disabled:bg-slate-300 disabled:cursor-not-allowed text-white font-bold text-lg inline-flex items-center justify-center gap-1 shadow-xs transition-all cursor-pointer touch-manipulation"
                >
                  <Plus className="w-6 h-6 stroke-[2.75]" aria-hidden="true" />
                  <span className="font-mono text-base">1</span>
                </button>
              </div>
            </div>

            {/* Ballot reconciliation check bar */}
            <div className="mt-4 pt-3 border-t border-amber-200/80 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-700 tabular-nums">
              <span>
                Pencocokan Daftar Hadir {tpsRecord.label}:{' '}
                <strong className="font-mono text-[#0F2140]">
                  {formatVoteNumber(tpsValidVotes)}
                </strong>{' '}
                sah +{' '}
                <strong className="font-mono text-amber-800">
                  {formatVoteNumber(tpsRecord.invalidVotes)}
                </strong>{' '}
                tidak sah
              </span>
              <span className="font-bold text-[#0F2140] font-mono">
                = {formatVoteNumber(tpsTotalBallots)} surat suara
              </span>
            </div>
          </div>
        </section>

        {/* Finalisasi / Kunci Data TPS */}
        <section
          aria-labelledby="finalisasi-heading"
          className="bg-white rounded-xl border border-slate-200 p-5"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2
                id="finalisasi-heading"
                className="text-base font-bold text-[#0F2140]"
              >
                Finalisasi &amp; Kunci Data {tpsRecord.label}
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                {isLocked
                  ? `${tpsRecord.label} sudah ditandai selesai di Dashboard Publik (${stats.completedTpsCount} dari ${stats.totalTpsCount} TPS Selesai).`
                  : `Jika seluruh surat suara di ${tpsRecord.label} sudah selesai dihitung, kunci data agar progres TPS Selesai tampil di Dashboard Publik.`}
              </p>
            </div>

            {!isLocked ? (
              <button
                type="button"
                onClick={() => setConfirmFinalizeOpen(true)}
                data-testid="btn-finalize-tps"
                className="w-full sm:w-auto min-h-[48px] px-5 py-2.5 rounded-xl bg-[#0F2140] hover:bg-[#18325E] text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer touch-manipulation"
              >
                <Lock className="w-4 h-4" aria-hidden="true" />
                <span>Tandai {tpsRecord.label} Selesai</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmUnlockOpen(true)}
                data-testid="btn-unlock-tps"
                className="w-full sm:w-auto min-h-[48px] px-5 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-[#0F2140] text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer touch-manipulation"
              >
                <Unlock className="w-4 h-4" aria-hidden="true" />
                <span>Buka Kunci {tpsRecord.label}</span>
              </button>
            )}
          </div>

          {confirmFinalizeOpen && !isLocked && (
            <div className="mt-4 pt-4 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="text-sm text-[#0F2140] font-medium">
                Konfirmasi: Tandai <strong>{tpsRecord.label}</strong> selesai dengan total{' '}
                <strong className="font-mono tabular-nums">
                  {formatVoteNumber(tpsTotalBallots)}
                </strong>{' '}
                surat suara?
              </p>
              <div className="grid grid-cols-2 sm:flex sm:items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setConfirmFinalizeOpen(false)}
                  className="min-h-[44px] px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer touch-manipulation"
                >
                  Batal
                </button>
                <button
                  type="button"
                  data-testid="btn-confirm-finalize"
                  onClick={() => {
                    setConfirmFinalizeOpen(false);
                    onToggleFinalized(true);
                  }}
                  className="min-h-[44px] px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold cursor-pointer touch-manipulation"
                >
                  Ya, Kunci &amp; Selesaikan
                </button>
              </div>
            </div>
          )}

          {confirmUnlockOpen && isLocked && (
            <div className="mt-4 pt-4 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="text-sm text-[#0F2140] font-medium">
                Buka kembali kunci <strong>{tpsRecord.label}</strong> untuk melakukan koreksi suara?
              </p>
              <div className="grid grid-cols-2 sm:flex sm:items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setConfirmUnlockOpen(false)}
                  className="min-h-[44px] px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer touch-manipulation"
                >
                  Batal
                </button>
                <button
                  type="button"
                  data-testid="btn-confirm-unlock"
                  onClick={() => {
                    setConfirmUnlockOpen(false);
                    onToggleFinalized(false);
                  }}
                  className="min-h-[44px] px-4 py-2 rounded-lg bg-[#C8102E] hover:bg-[#A50D26] text-white text-xs font-bold cursor-pointer touch-manipulation"
                >
                  Ya, Buka Kunci
                </button>
              </div>
            </div>
          )}

          {/* Unduh Ringkasan PDF TPS & Rekap Keseluruhan */}
          <div className="mt-5 pt-5 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5">
            <div>
              <h3 className="text-sm font-bold text-[#0F2140]">
                Unduh Ringkasan Perolehan Suara (PDF)
              </h3>
              <p className="text-xs text-slate-600 mt-0.5">
                {isLocked
                  ? `Ringkasan PDF ${tpsRecord.label} siap diunduh. Rekap PDF keseluruhan tersedia setelah 5/5 TPS selesai.`
                  : `Tandai ${tpsRecord.label} selesai terlebih dahulu untuk mengaktifkan tombol unduh PDF.`}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:flex sm:flex-wrap items-center gap-2.5 w-full sm:w-auto shrink-0">
              <button
                type="button"
                disabled={!isLocked}
                onClick={onDownloadTpsPdf}
                data-testid="btn-timses-pdf-tps"
                className={`w-full sm:w-auto min-h-[46px] px-4 py-2 rounded-xl text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap touch-manipulation ${
                  isLocked
                    ? 'bg-emerald-700 hover:bg-emerald-800 text-white cursor-pointer'
                    : 'bg-slate-100 border border-slate-200 text-slate-400 cursor-not-allowed'
                }`}
              >
                <FileDown className="w-4 h-4" aria-hidden="true" />
                <span>Unduh PDF {tpsRecord.label}</span>
              </button>

              <button
                type="button"
                disabled={!isOverallPdfReady}
                onClick={onDownloadOverallPdf}
                data-testid="btn-timses-pdf-overall"
                title={
                  isOverallPdfReady
                    ? 'Unduh PDF rekapitulasi lengkap semua TPS (TPS 1 – TPS 5)'
                    : `Tersedia setelah semua 5 TPS selesai (${stats.completedTpsCount}/${stats.totalTpsCount})`
                }
                className={`w-full sm:w-auto min-h-[46px] px-4 py-2 rounded-xl text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap touch-manipulation ${
                  isOverallPdfReady
                    ? 'bg-[#0F2140] hover:bg-[#18325E] text-white cursor-pointer'
                    : 'bg-slate-100 border border-slate-200 text-slate-400 cursor-not-allowed'
                }`}
              >
                <FileDown className="w-4 h-4" aria-hidden="true" />
                <span>
                  {isOverallPdfReady
                    ? 'Unduh PDF Rekap 5 TPS'
                    : `PDF Rekap (${stats.completedTpsCount}/${stats.totalTpsCount})`}
                </span>
              </button>

              {isVictoryReady && (
                <button
                  type="button"
                  onClick={onOpenVictoryModal}
                  data-testid="btn-timses-victory-modal"
                  className="w-full sm:w-auto min-h-[46px] px-4 py-2 rounded-xl bg-[#CA8A04] hover:bg-[#A16207] text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap cursor-pointer touch-manipulation"
                >
                  <Award className="w-4 h-4" aria-hidden="true" />
                  <span>Ucapan Selamat</span>
                </button>
              )}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
