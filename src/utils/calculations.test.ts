import test from 'node:test';
import assert from 'node:assert/strict';
import {
  aggregateRealCount,
  applyInvalidVoteDelta,
  applyVoteDelta,
  clampVoteCount,
  computeVoteIncrements,
  createInitialRealCountState,
  getTpsRecapStatus,
  getTpsTotalBallots,
  getTpsValidVotes,
  sanitizeRealCountState,
  setInvalidVoteValue,
  setTpsFinalized,
  setVoteValue,
  sortCandidatesByRank,
} from './calculations';

test('clampVoteCount prevents negative, NaN, and oversized values', () => {
  assert.equal(clampVoteCount(-5), 0);
  assert.equal(clampVoteCount(Number.NaN), 0);
  assert.equal(clampVoteCount(Number.POSITIVE_INFINITY), 0);
  assert.equal(clampVoteCount(12.9), 12);
  assert.equal(clampVoteCount(999999), 100000);
});

test('applyVoteDelta increments and clamps cleanly at 0', () => {
  let state = createInitialRealCountState();
  state = applyVoteDelta(state, 1, 1, -1, '2026-12-09T01:00:00.000Z');
  assert.equal(state.tps[1].votes[1], 0);
  assert.equal(state.lastUpdated, null);

  state = applyVoteDelta(state, 1, 1, 3, '2026-12-09T01:01:00.000Z');
  assert.equal(state.tps[1].votes[1], 3);
  assert.equal(state.lastUpdated, '2026-12-09T01:01:00.000Z');

  state = applyVoteDelta(state, 1, 1, -10, '2026-12-09T01:02:00.000Z');
  assert.equal(state.tps[1].votes[1], 0);
});

test('finalizing a TPS locks both candidate votes and invalid votes until unlocked', () => {
  let state = createInitialRealCountState();
  state = setVoteValue(state, 2, 3, 45, '2026-12-09T02:00:00.000Z');
  state = setInvalidVoteValue(state, 2, 4, '2026-12-09T02:00:01.000Z');
  state = setTpsFinalized(state, 2, true, '2026-12-09T02:01:00.000Z');

  // Edits while finalized are ignored
  const afterBlockedVote = applyVoteDelta(state, 2, 3, 1);
  assert.equal(afterBlockedVote.tps[2].votes[3], 45);
  const afterBlockedInvalid = applyInvalidVoteDelta(state, 2, 2);
  assert.equal(afterBlockedInvalid.tps[2].invalidVotes, 4);

  // Unlocking allows edits again
  state = setTpsFinalized(state, 2, false, '2026-12-09T02:02:00.000Z');
  state = applyVoteDelta(state, 2, 3, 5, '2026-12-09T02:02:05.000Z');
  assert.equal(state.tps[2].votes[3], 50);
});

test('aggregateRealCount computes totals, DPT 5230 turnout, percentages, leader, and TPS statuses', () => {
  let state = createInitialRealCountState();
  state = setVoteValue(state, 1, 1, 60);
  state = setVoteValue(state, 1, 2, 40);
  state = setInvalidVoteValue(state, 1, 5);
  state = setTpsFinalized(state, 1, true);

  state = setVoteValue(state, 2, 1, 20);
  state = setVoteValue(state, 2, 5, 80);
  state = setInvalidVoteValue(state, 2, 10);

  const stats = aggregateRealCount(state);
  assert.equal(stats.totalValidVotes, 200);
  assert.equal(stats.totalInvalidVotes, 15);
  assert.equal(stats.totalBallots, 215);
  assert.equal(stats.totalDpt, 5230);
  assert.equal(stats.remainingDpt, 5015);
  assert.equal(Number(stats.turnoutPercentage.toFixed(2)), Number(((215 / 5230) * 100).toFixed(2)));
  assert.equal(stats.completedTpsCount, 1);
  assert.equal(stats.totalTpsCount, 5);

  // TPS statuses: TPS 1 finalized, TPS 2 counting (>0 votes & unlocked), TPS 3 waiting
  assert.equal(stats.tpsSummaries[0].status, 'finalized');
  assert.equal(stats.tpsSummaries[1].status, 'counting');
  assert.equal(stats.tpsSummaries[2].status, 'waiting');
  assert.equal(getTpsRecapStatus(true, 0), 'finalized');
  assert.equal(getTpsRecapStatus(false, 12), 'counting');
  assert.equal(getTpsRecapStatus(false, 0), 'waiting');

  // Candidate 1 and Candidate 5 both have 80 votes (tied lead)
  const c1 = stats.candidates.find((c) => c.candidate.id === 1)!;
  const c2 = stats.candidates.find((c) => c.candidate.id === 2)!;
  const c5 = stats.candidates.find((c) => c.candidate.id === 5)!;
  assert.equal(c1.totalVotes, 80);
  assert.equal(c1.percentageOfValid, 40);
  assert.equal(c1.isLeading, true);
  assert.equal(c5.isLeading, true);
  assert.equal(stats.leadingCandidateId, null);
  assert.equal(c2.totalVotes, 40);
  assert.equal(c2.percentageOfValid, 20);

  // Break tie in TPS 3
  state = setVoteValue(state, 3, 1, 10);
  const statsAfter = aggregateRealCount(state);
  assert.equal(statsAfter.leadingCandidateId, 1);
  assert.equal(getTpsValidVotes(state.tps[1]), 100);
  assert.equal(getTpsTotalBallots(state.tps[1]), 105);
});

test('sortCandidatesByRank sorts descending by votes with stable candidate-number tie-breaker', () => {
  let state = createInitialRealCountState();
  state = setVoteValue(state, 1, 1, 30);
  state = setVoteValue(state, 1, 2, 120);
  state = setVoteValue(state, 1, 3, 50);
  state = setVoteValue(state, 1, 4, 30);
  state = setVoteValue(state, 1, 5, 120);

  const stats = aggregateRealCount(state);
  const ranked = sortCandidatesByRank(stats.candidates);
  assert.deepEqual(
    ranked.map((c) => c.candidate.id),
    [2, 5, 3, 1, 4]
  );
});

test('computeVoteIncrements detects only positive vote increases', () => {
  let state = createInitialRealCountState();
  state = setVoteValue(state, 1, 1, 10);
  state = setVoteValue(state, 1, 2, 25);
  state = setVoteValue(state, 1, 3, 5);
  const stats = aggregateRealCount(state);

  const deltas = computeVoteIncrements({ 1: 10, 2: 20, 3: 8, 4: 0, 5: 0 }, stats.candidates);
  assert.deepEqual(deltas, { 2: 5 });
});

test('sanitizeRealCountState recovers gracefully from malformed input', () => {
  const clean = sanitizeRealCountState({
    tps: {
      1: { votes: { 1: -10, 2: 25, 3: 'not-a-num' }, invalidVotes: 3, isFinalized: true },
    },
    lastUpdated: '2026-12-09T03:00:00.000Z',
  });
  assert.equal(clean.tps[1].votes[1], 0);
  assert.equal(clean.tps[1].votes[2], 25);
  assert.equal(clean.tps[1].votes[3], 0);
  assert.equal(clean.tps[1].invalidVotes, 3);
  assert.equal(clean.tps[1].isFinalized, true);
  assert.equal(clean.tps[5].votes[5], 0);
});
