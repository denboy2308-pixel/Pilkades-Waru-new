import type {
  AggregatedStats,
  CandidateId,
  TpsId,
  TpsSummary,
} from '../types/realCount';
import {
  formatPercentage,
  formatTimestampId,
  formatVoteNumber,
  sortCandidatesByRank,
} from './calculations';

export interface TpsCandidateRow {
  rank: number;
  candidateId: CandidateId;
  numberLabel: string;
  name: string;
  votes: number;
  votesFormatted: string;
  percentage: number;
  percentageFormatted: string;
}

export interface TpsPdfReportData {
  tpsId: TpsId;
  tpsLabel: string;
  title: string;
  subtitle: string;
  statusLabel: string;
  updatedAtFormatted: string;
  exportedAtFormatted: string;
  validVotes: number;
  invalidVotes: number;
  totalBallots: number;
  validShareFormatted: string;
  invalidShareFormatted: string;
  candidates: TpsCandidateRow[];
  filename: string;
}

export interface OverallCandidateRow {
  rank: number;
  candidateId: CandidateId;
  numberLabel: string;
  name: string;
  perTps: Record<TpsId, number>;
  totalVotes: number;
  votesFormatted: string;
  percentage: number;
  percentageFormatted: string;
}

export interface OverallPdfReportData {
  title: string;
  subtitle: string;
  statusLabel: string;
  lastUpdatedFormatted: string;
  exportedAtFormatted: string;
  totalDpt: number;
  totalBallots: number;
  totalValidVotes: number;
  totalInvalidVotes: number;
  remainingDpt: number;
  turnoutPercentageFormatted: string;
  validShareFormatted: string;
  invalidShareFormatted: string;
  completedTpsCount: number;
  totalTpsCount: number;
  candidates: OverallCandidateRow[];
  tpsDetails: TpsPdfReportData[];
  tpsSummaries: TpsSummary[];
  filename: string;
}

function buildDateStamp(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return `${y}${m}${d}_${hh}${mm}`;
}

export function canDownloadTpsPdf(
  stats: AggregatedStats,
  tpsId: TpsId
): boolean {
  const tps = stats.tpsSummaries.find((t) => t.tpsId === tpsId);
  return Boolean(tps?.isFinalized);
}

export function canDownloadOverallPdf(stats: AggregatedStats): boolean {
  return (
    stats.totalTpsCount > 0 && stats.completedTpsCount === stats.totalTpsCount
  );
}

export function buildTpsReportData(
  stats: AggregatedStats,
  tpsId: TpsId,
  now: Date = new Date()
): TpsPdfReportData {
  const tps = stats.tpsSummaries.find((t) => t.tpsId === tpsId);
  if (!tps) {
    throw new Error(`Data TPS ${tpsId} tidak ditemukan.`);
  }

  const sorted = [...stats.candidates]
    .map((item) => {
      const votes = item.perTps[tpsId] ?? 0;
      const percentage =
        tps.validVotes > 0 ? (votes / tps.validVotes) * 100 : 0;
      return {
        candidateId: item.candidate.id,
        numberLabel: item.candidate.numberLabel,
        name: item.candidate.name,
        votes,
        percentage,
      };
    })
    .sort((a, b) => {
      if (b.votes !== a.votes) return b.votes - a.votes;
      return a.candidateId - b.candidateId;
    });

  const candidates: TpsCandidateRow[] = sorted.map((row, idx) => ({
    rank: idx + 1,
    candidateId: row.candidateId,
    numberLabel: row.numberLabel,
    name: row.name,
    votes: row.votes,
    votesFormatted: formatVoteNumber(row.votes),
    percentage: row.percentage,
    percentageFormatted: formatPercentage(row.percentage),
  }));

  const validShare =
    tps.totalBallots > 0 ? (tps.validVotes / tps.totalBallots) * 100 : 0;
  const invalidShare =
    tps.totalBallots > 0 ? (tps.invalidVotes / tps.totalBallots) * 100 : 0;

  return {
    tpsId,
    tpsLabel: tps.label,
    title: 'RINGKASAN PEROLEHAN SUARA REAL COUNT',
    subtitle: `Real Count Bolone Mas Iwan · ${tps.label}`,
    statusLabel: tps.isFinalized
      ? 'FINAL (REKAPITULASI SELESAI)'
      : 'REKAPITULASI BERJALAN',
    updatedAtFormatted: formatTimestampId(tps.updatedAt),
    exportedAtFormatted: formatTimestampId(now.toISOString()),
    validVotes: tps.validVotes,
    invalidVotes: tps.invalidVotes,
    totalBallots: tps.totalBallots,
    validShareFormatted: formatPercentage(validShare),
    invalidShareFormatted: formatPercentage(invalidShare),
    candidates,
    filename: `RealCount_TPS${tpsId}_Final_${buildDateStamp(now)}.pdf`,
  };
}

export function buildOverallReportData(
  stats: AggregatedStats,
  now: Date = new Date()
): OverallPdfReportData {
  const ranked = sortCandidatesByRank(stats.candidates);

  const candidates: OverallCandidateRow[] = ranked.map((item, idx) => ({
    rank: idx + 1,
    candidateId: item.candidate.id,
    numberLabel: item.candidate.numberLabel,
    name: item.candidate.name,
    perTps: { ...item.perTps },
    totalVotes: item.totalVotes,
    votesFormatted: formatVoteNumber(item.totalVotes),
    percentage: item.percentageOfValid,
    percentageFormatted: formatPercentage(item.percentageOfValid),
  }));

  const validShare =
    stats.totalBallots > 0
      ? (stats.totalValidVotes / stats.totalBallots) * 100
      : 0;
  const invalidShare =
    stats.totalBallots > 0
      ? (stats.totalInvalidVotes / stats.totalBallots) * 100
      : 0;

  const tpsDetails = stats.tpsSummaries.map((t) =>
    buildTpsReportData(stats, t.tpsId, now)
  );

  return {
    title: 'REKAPITULASI KESELURUHAN REAL COUNT',
    subtitle: 'Real Count Bolone Mas Iwan · TPS 1 sampai TPS 5',
    statusLabel: canDownloadOverallPdf(stats)
      ? `FINAL (${stats.completedTpsCount} DARI ${stats.totalTpsCount} TPS SELESAI)`
      : `SEMENTARA (${stats.completedTpsCount} DARI ${stats.totalTpsCount} TPS SELESAI)`,
    lastUpdatedFormatted: formatTimestampId(stats.lastUpdated),
    exportedAtFormatted: formatTimestampId(now.toISOString()),
    totalDpt: stats.totalDpt,
    totalBallots: stats.totalBallots,
    totalValidVotes: stats.totalValidVotes,
    totalInvalidVotes: stats.totalInvalidVotes,
    remainingDpt: stats.remainingDpt,
    turnoutPercentageFormatted: formatPercentage(stats.turnoutPercentage),
    validShareFormatted: formatPercentage(validShare),
    invalidShareFormatted: formatPercentage(invalidShare),
    completedTpsCount: stats.completedTpsCount,
    totalTpsCount: stats.totalTpsCount,
    candidates,
    tpsDetails,
    tpsSummaries: stats.tpsSummaries,
    filename: `RealCount_Rekap_Keseluruhan_5TPS_${buildDateStamp(now)}.pdf`,
  };
}
