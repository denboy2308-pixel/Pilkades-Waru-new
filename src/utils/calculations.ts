import {
  CANDIDATES,
  CANDIDATE_IDS,
  TOTAL_DPT,
  TPS_IDS,
  TPS_LABELS,
} from '../data/candidates';
import type {
  AggregatedStats,
  Candidate,
  CandidateId,
  CandidateSummary,
  CandidateVoteMap,
  RealCountState,
  TpsId,
  TpsRecapStatus,
  TpsRecord,
  TpsSummary,
} from '../types/realCount';

export const MAX_VOTES_PER_FIELD = 100000;

export function clampVoteCount(value: number): number {
  if (!Number.isFinite(value) || Number.isNaN(value)) {
    return 0;
  }
  const rounded = Math.trunc(value);
  if (rounded < 0) return 0;
  if (rounded > MAX_VOTES_PER_FIELD) return MAX_VOTES_PER_FIELD;
  return rounded;
}

export function createEmptyVoteMap(): CandidateVoteMap {
  return { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
}

export function createInitialRealCountState(): RealCountState {
  const tps = {} as Record<TpsId, TpsRecord>;
  for (const tpsId of TPS_IDS) {
    tps[tpsId] = {
      tpsId,
      label: TPS_LABELS[tpsId],
      votes: createEmptyVoteMap(),
      invalidVotes: 0,
      isFinalized: false,
      updatedAt: null,
    };
  }
  return {
    tps,
    lastUpdated: null,
  };
}

export function getTpsValidVotes(record: TpsRecord): number {
  let sum = 0;
  for (const cid of CANDIDATE_IDS) {
    sum += clampVoteCount(record.votes[cid] ?? 0);
  }
  return sum;
}

export function getTpsTotalBallots(record: TpsRecord): number {
  return getTpsValidVotes(record) + clampVoteCount(record.invalidVotes ?? 0);
}

export function applyVoteDelta(
  state: RealCountState,
  tpsId: TpsId,
  candidateId: CandidateId,
  delta: number,
  timestamp: string = new Date().toISOString()
): RealCountState {
  const current = state.tps[tpsId];
  if (!current || current.isFinalized) {
    return state;
  }
  const nextCount = clampVoteCount((current.votes[candidateId] ?? 0) + delta);
  if (nextCount === current.votes[candidateId]) {
    return state;
  }
  return {
    tps: {
      ...state.tps,
      [tpsId]: {
        ...current,
        votes: {
          ...current.votes,
          [candidateId]: nextCount,
        },
        updatedAt: timestamp,
      },
    },
    lastUpdated: timestamp,
  };
}

export function setVoteValue(
  state: RealCountState,
  tpsId: TpsId,
  candidateId: CandidateId,
  value: number,
  timestamp: string = new Date().toISOString()
): RealCountState {
  const current = state.tps[tpsId];
  if (!current || current.isFinalized) {
    return state;
  }
  const clamped = clampVoteCount(value);
  if (clamped === current.votes[candidateId]) {
    return state;
  }
  return {
    tps: {
      ...state.tps,
      [tpsId]: {
        ...current,
        votes: {
          ...current.votes,
          [candidateId]: clamped,
        },
        updatedAt: timestamp,
      },
    },
    lastUpdated: timestamp,
  };
}

export function applyInvalidVoteDelta(
  state: RealCountState,
  tpsId: TpsId,
  delta: number,
  timestamp: string = new Date().toISOString()
): RealCountState {
  const current = state.tps[tpsId];
  if (!current || current.isFinalized) {
    return state;
  }
  const nextInvalid = clampVoteCount((current.invalidVotes ?? 0) + delta);
  if (nextInvalid === current.invalidVotes) {
    return state;
  }
  return {
    tps: {
      ...state.tps,
      [tpsId]: {
        ...current,
        invalidVotes: nextInvalid,
        updatedAt: timestamp,
      },
    },
    lastUpdated: timestamp,
  };
}

export function setInvalidVoteValue(
  state: RealCountState,
  tpsId: TpsId,
  value: number,
  timestamp: string = new Date().toISOString()
): RealCountState {
  const current = state.tps[tpsId];
  if (!current || current.isFinalized) {
    return state;
  }
  const clamped = clampVoteCount(value);
  if (clamped === current.invalidVotes) {
    return state;
  }
  return {
    tps: {
      ...state.tps,
      [tpsId]: {
        ...current,
        invalidVotes: clamped,
        updatedAt: timestamp,
      },
    },
    lastUpdated: timestamp,
  };
}

export function setTpsFinalized(
  state: RealCountState,
  tpsId: TpsId,
  isFinalized: boolean,
  timestamp: string = new Date().toISOString()
): RealCountState {
  const current = state.tps[tpsId];
  if (!current || current.isFinalized === isFinalized) {
    return state;
  }
  return {
    tps: {
      ...state.tps,
      [tpsId]: {
        ...current,
        isFinalized,
        updatedAt: timestamp,
      },
    },
    lastUpdated: timestamp,
  };
}

export function getTpsRecapStatus(
  isFinalized: boolean,
  totalBallots: number
): TpsRecapStatus {
  if (isFinalized) return 'finalized';
  if (totalBallots > 0) return 'counting';
  return 'waiting';
}

export function sortCandidatesByRank(
  candidates: readonly CandidateSummary[]
): CandidateSummary[] {
  return [...candidates].sort((a, b) => {
    if (b.totalVotes !== a.totalVotes) {
      return b.totalVotes - a.totalVotes;
    }
    return a.candidate.id - b.candidate.id;
  });
}

export function computeVoteIncrements(
  previous: Partial<Record<CandidateId, number>>,
  current: readonly CandidateSummary[]
): Partial<Record<CandidateId, number>> {
  const increments: Partial<Record<CandidateId, number>> = {};
  for (const item of current) {
    const prevVotes = previous[item.candidate.id];
    if (typeof prevVotes === 'number' && item.totalVotes > prevVotes) {
      increments[item.candidate.id] = item.totalVotes - prevVotes;
    }
  }
  return increments;
}

export function aggregateRealCount(
  state: RealCountState,
  candidates: readonly Candidate[] = CANDIDATES,
  totalDpt: number = TOTAL_DPT
): AggregatedStats {
  const tpsSummaries: TpsSummary[] = [];
  let totalValidVotes = 0;
  let totalInvalidVotes = 0;
  let completedTpsCount = 0;

  for (const tpsId of TPS_IDS) {
    const rec = state.tps[tpsId];
    const validVotes = rec ? getTpsValidVotes(rec) : 0;
    const invalidVotes = rec ? clampVoteCount(rec.invalidVotes) : 0;
    const totalBallots = validVotes + invalidVotes;
    const isFinalized = Boolean(rec?.isFinalized);
    const status = getTpsRecapStatus(isFinalized, totalBallots);

    totalValidVotes += validVotes;
    totalInvalidVotes += invalidVotes;
    if (isFinalized) completedTpsCount += 1;

    tpsSummaries.push({
      tpsId,
      label: TPS_LABELS[tpsId],
      validVotes,
      invalidVotes,
      totalBallots,
      isFinalized,
      status,
      updatedAt: rec?.updatedAt ?? null,
    });
  }

  const totalBallots = totalValidVotes + totalInvalidVotes;
  const safeDpt = Math.max(1, Math.trunc(totalDpt));
  const turnoutPercentage = (totalBallots / safeDpt) * 100;
  const remainingDpt = Math.max(0, safeDpt - totalBallots);

  const rawSummaries = candidates.map((candidate) => {
    const perTps = {} as Record<TpsId, number>;
    let totalVotes = 0;
    for (const tpsId of TPS_IDS) {
      const count = clampVoteCount(state.tps[tpsId]?.votes[candidate.id] ?? 0);
      perTps[tpsId] = count;
      totalVotes += count;
    }
    const percentageOfValid =
      totalValidVotes > 0 ? (totalVotes / totalValidVotes) * 100 : 0;
    const percentageOfAll =
      totalBallots > 0 ? (totalVotes / totalBallots) * 100 : 0;

    return {
      candidate,
      totalVotes,
      percentageOfValid,
      percentageOfAll,
      perTps,
    };
  });

  const maxVotes = Math.max(0, ...rawSummaries.map((c) => c.totalVotes));
  const sortedVotesDesc = [...rawSummaries]
    .map((c) => c.totalVotes)
    .sort((a, b) => b - a);

  let leadingCandidateId: CandidateId | null = null;
  if (maxVotes > 0) {
    const leaders = rawSummaries.filter((c) => c.totalVotes === maxVotes);
    if (leaders.length === 1) {
      leadingCandidateId = leaders[0].candidate.id;
    }
  }

  const candidateSummaries: CandidateSummary[] = rawSummaries.map((item) => {
    const rank =
      item.totalVotes > 0 ? sortedVotesDesc.indexOf(item.totalVotes) + 1 : 0;
    const isLeading = maxVotes > 0 && item.totalVotes === maxVotes;
    return {
      ...item,
      rank,
      isLeading,
    };
  });

  return {
    candidates: candidateSummaries,
    tpsSummaries,
    totalValidVotes,
    totalInvalidVotes,
    totalBallots,
    totalDpt: safeDpt,
    turnoutPercentage,
    remainingDpt,
    completedTpsCount,
    totalTpsCount: TPS_IDS.length,
    leadingCandidateId,
    lastUpdated: state.lastUpdated,
  };
}

export function sanitizeRealCountState(raw: unknown): RealCountState {
  const base = createInitialRealCountState();
  if (!raw || typeof raw !== 'object') {
    return base;
  }
  const obj = raw as Record<string, unknown>;
  const rawTps = obj.tps;
  if (rawTps && typeof rawTps === 'object') {
    for (const tpsId of TPS_IDS) {
      const entry = (rawTps as Record<string, unknown>)[String(tpsId)];
      if (entry && typeof entry === 'object') {
        const rec = entry as Record<string, unknown>;
        const votes = createEmptyVoteMap();
        if (rec.votes && typeof rec.votes === 'object') {
          for (const cid of CANDIDATE_IDS) {
            const val = (rec.votes as Record<string, unknown>)[String(cid)];
            votes[cid] = clampVoteCount(typeof val === 'number' ? val : Number(val));
          }
        }
        base.tps[tpsId] = {
          tpsId,
          label: TPS_LABELS[tpsId],
          votes,
          invalidVotes: clampVoteCount(
            typeof rec.invalidVotes === 'number'
              ? rec.invalidVotes
              : Number(rec.invalidVotes)
          ),
          isFinalized: Boolean(rec.isFinalized),
          updatedAt: typeof rec.updatedAt === 'string' ? rec.updatedAt : null,
        };
      }
    }
  }
  base.lastUpdated = typeof obj.lastUpdated === 'string' ? obj.lastUpdated : null;
  return base;
}

export function formatVoteNumber(value: number): string {
  return new Intl.NumberFormat('id-ID').format(Math.max(0, Math.trunc(value)));
}

export function formatPercentage(value: number): string {
  if (!Number.isFinite(value) || value <= 0) {
    return '0,0%';
  }
  return `${value.toFixed(1).replace('.', ',')}%`;
}

export function formatTimestampId(iso: string | null): string {
  if (!iso) {
    return 'Belum ada suara masuk';
  }
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return 'Belum ada suara masuk';
  }
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).format(date);
}

export function formatClockTimeId(date: Date): string {
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  const ss = String(date.getSeconds()).padStart(2, '0');
  return `${hh}:${mm}:${ss}`;
}

export function formatClockDateId(date: Date): string {
  return new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}
