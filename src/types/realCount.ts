export type TpsId = 1 | 2 | 3 | 4 | 5;
export type CandidateId = 1 | 2 | 3 | 4 | 5;

export interface Candidate {
  id: CandidateId;
  numberLabel: string;
  name: string;
  /**
   * Path foto profil kandidat (diambil dari /public/assets/candidates/).
   * Untuk mengganti foto kandidat, cukup ganti file gambar atau path ini.
   */
  photoUrl: string;
  initials: string;
  accentColor: string;
}

export type CandidateVoteMap = Record<CandidateId, number>;

export interface TpsRecord {
  tpsId: TpsId;
  label: string;
  votes: CandidateVoteMap;
  invalidVotes: number;
  isFinalized: boolean;
  updatedAt: string | null;
}

export interface RealCountState {
  tps: Record<TpsId, TpsRecord>;
  lastUpdated: string | null;
}

export interface CandidateSummary {
  candidate: Candidate;
  totalVotes: number;
  percentageOfValid: number;
  percentageOfAll: number;
  rank: number;
  isLeading: boolean;
  perTps: Record<TpsId, number>;
}

export type TpsRecapStatus = 'finalized' | 'counting' | 'waiting';

export interface TpsSummary {
  tpsId: TpsId;
  label: string;
  validVotes: number;
  invalidVotes: number;
  totalBallots: number;
  isFinalized: boolean;
  status: TpsRecapStatus;
  updatedAt: string | null;
}

export interface AggregatedStats {
  candidates: CandidateSummary[];
  tpsSummaries: TpsSummary[];
  totalValidVotes: number;
  totalInvalidVotes: number;
  totalBallots: number;
  totalDpt: number;
  turnoutPercentage: number;
  remainingDpt: number;
  completedTpsCount: number;
  totalTpsCount: number;
  leadingCandidateId: CandidateId | null;
  lastUpdated: string | null;
}

export interface TimsesSession {
  tpsId: TpsId;
  token: string;
  loggedInAt: string;
}

export interface TpsUpdatePayload {
  votes: CandidateVoteMap;
  invalidVotes: number;
  isFinalized: boolean;
}
