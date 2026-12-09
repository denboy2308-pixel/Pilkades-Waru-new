import type { AggregatedStats, CandidateSummary } from '../types/realCount';
import { sortCandidatesByRank } from './calculations';

export interface VictoryRankedBar {
  candidate: CandidateSummary['candidate'];
  totalVotes: number;
  percentageOfValid: number;
  rank: number;
  isWinner: boolean;
  barRatio: number;
}

export interface VictoryPrayerItem {
  id: string;
  title: string;
  text: string;
}

export interface VictorySummaryData {
  isSoleWinner: boolean;
  isTie: boolean;
  winners: CandidateSummary[];
  winner: CandidateSummary;
  runnerUp: CandidateSummary | null;
  voteMargin: number;
  percentageMargin: number;
  rankedBars: VictoryRankedBar[];
  totalValidVotes: number;
  totalInvalidVotes: number;
  totalBallots: number;
  totalDpt: number;
  turnoutPercentage: number;
  completedTpsCount: number;
  totalTpsCount: number;
  lastUpdated: string | null;
  headline: string;
  subheadline: string;
  openingGreeting: string;
  prayers: VictoryPrayerItem[];
  gratitudeTitle: string;
  gratitudeMessage: string;
  closingNote: string;
}

/**
 * Ucapan selamat hanya tampil apabila seluruh TPS (5 dari 5 TPS) telah dinyatakan selesai
 * dan terdapat minimal 1 suara sah yang masuk.
 */
export function canShowVictoryAnnouncement(stats: AggregatedStats): boolean {
  if (stats.totalTpsCount <= 0) return false;
  if (stats.completedTpsCount !== stats.totalTpsCount) return false;
  if (stats.totalValidVotes <= 0) return false;
  return stats.candidates.some((c) => c.totalVotes > 0);
}

/**
 * Menyusun data resmi ucapan selamat, doa amanah Kepala Desa Waru,
 * ucapan terima kasih (Timses, Kader, Keluarga), serta grafik perbandingan hasil suara.
 */
export function buildVictorySummary(
  stats: AggregatedStats
): VictorySummaryData | null {
  if (!canShowVictoryAnnouncement(stats)) {
    return null;
  }

  const ranked = sortCandidatesByRank(stats.candidates);
  const topVotes = ranked[0]?.totalVotes ?? 0;
  if (topVotes <= 0) {
    return null;
  }

  const winners = ranked.filter((item) => item.totalVotes === topVotes);
  const isSoleWinner = winners.length === 1;
  const isTie = winners.length > 1;
  const winner = winners[0];
  const runnerUp = ranked.find((item) => item.totalVotes < topVotes) ?? null;

  const voteMargin = runnerUp ? winner.totalVotes - runnerUp.totalVotes : winner.totalVotes;
  const percentageMargin = runnerUp
    ? Math.max(0, winner.percentageOfValid - runnerUp.percentageOfValid)
    : winner.percentageOfValid;

  const rankedBars: VictoryRankedBar[] = ranked.map((item, idx) => ({
    candidate: item.candidate,
    totalVotes: item.totalVotes,
    percentageOfValid: item.percentageOfValid,
    rank: idx + 1,
    isWinner: item.totalVotes === topVotes,
    barRatio: topVotes > 0 ? Math.max(0.02, item.totalVotes / topVotes) : 0,
  }));

  const winnerDisplayName = winner.candidate.name;

  const prayers: VictoryPrayerItem[] = [
    {
      id: 'amanah',
      title: 'Amanah & Kebijaksanaan',
      text: 'Semoga senantiasa diberikan kesehatan, kekuatan lahir batin, serta kebijaksanaan dalam memimpin dan melayani seluruh masyarakat Desa Waru secara adil dan merata.',
    },
    {
      id: 'kemajuan',
      title: 'Kemajuan & Kesejahteraan Desa',
      text: 'Semoga setiap langkah dan kebijakan yang diambil membawa keberkahan, pembangunan yang berkelanjutan, serta kesejahteraan bagi seluruh warga Desa Waru.',
    },
    {
      id: 'persatuan',
      title: 'Kerukunan & Persatuan Warga',
      text: 'Semoga kemenangan ini menjadi awal pengabdian yang merangkul semua elemen masyarakat, menjaga guyub rukun, gotong royong, dan keharmonisan Desa Waru.',
    },
  ];

  return {
    isSoleWinner,
    isTie,
    winners,
    winner,
    runnerUp,
    voteMargin,
    percentageMargin,
    rankedBars,
    totalValidVotes: stats.totalValidVotes,
    totalInvalidVotes: stats.totalInvalidVotes,
    totalBallots: stats.totalBallots,
    totalDpt: stats.totalDpt,
    turnoutPercentage: stats.turnoutPercentage,
    completedTpsCount: stats.completedTpsCount,
    totalTpsCount: stats.totalTpsCount,
    lastUpdated: stats.lastUpdated,
    headline: isSoleWinner
      ? 'Selamat & Sukses Mengemban Jabatan Kepala Desa Waru'
      : 'Perolehan Suara Tertinggi Imbang — Menunggu Ketetapan Panitia',
    subheadline: isSoleWinner
      ? `Berdasarkan rekapitulasi penuh Real Count dari seluruh ${stats.totalTpsCount} TPS (${stats.completedTpsCount}/${stats.totalTpsCount} TPS selesai), ${winner.candidate.numberLabel} ${winnerDisplayName} meraih perolehan suara terbanyak.`
      : `Rekapitulasi penuh ${stats.completedTpsCount}/${stats.totalTpsCount} TPS menunjukkan perolehan suara tertinggi imbang antara ${winners
          .map((w) => `${w.candidate.numberLabel} ${w.candidate.name}`)
          .join(' dan ')}.`,
    openingGreeting: isSoleWinner
      ? `Dengan penuh rasa syukur ke hadirat Tuhan Yang Maha Esa, kami mengucapkan selamat dan sukses kepada Bapak ${winnerDisplayName} atas kepercayaan dan mandat besar warga untuk mengemban amanah sebagai Kepala Desa Waru.`
      : `Rekapitulasi seluruh ${stats.totalTpsCount} TPS telah selesai dengan perolehan suara tertinggi imbang. Seluruh pihak diharapkan menunggu ketetapan resmi dari Panitia Pemilihan Kepala Desa Waru.`,
    prayers,
    gratitudeTitle: 'Ucapan Terima Kasih yang Tulus',
    gratitudeMessage:
      'Terima kasih yang sebesar-besarnya kami haturkan kepada seluruh Tim Sukses (Timses), para Kader, Relawan, Saksi TPS 1 – TPS 5, serta segenap Keluarga besar dan seluruh warga Desa Waru yang telah meluangkan waktu, tenaga, pikiran, dan doa terbaik dalam mengawal proses pemilihan ini secara jujur, damai, dan bermartabat sehingga cita-cita bersama dapat tercapai.',
    closingNote:
      'Bersama kita melangkah maju membangun Desa Waru yang amanah, guyub rukun, mandiri, dan sejahtera.',
  };
}
