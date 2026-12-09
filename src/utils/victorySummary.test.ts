import assert from 'node:assert/strict';
import test from 'node:test';
import {
  aggregateRealCount,
  createInitialRealCountState,
  setInvalidVoteValue,
  setTpsFinalized,
  setVoteValue,
} from './calculations';
import {
  buildVictorySummary,
  canShowVictoryAnnouncement,
} from './victorySummary';

test('victory announcement stays hidden when fewer than 5 TPS are finalized', () => {
  let state = createInitialRealCountState();
  state = setVoteValue(state, 1, 2, 1700);
  state = setVoteValue(state, 1, 3, 1200);
  state = setTpsFinalized(state, 1, true);

  const stats = aggregateRealCount(state);
  assert.equal(canShowVictoryAnnouncement(stats), false);
  assert.equal(buildVictorySummary(stats), null);

  // Even 4 of 5 TPS finalized must remain hidden
  for (const tpsId of [2, 3, 4] as const) {
    state = setTpsFinalized(state, tpsId, true);
  }
  const fourOfFive = aggregateRealCount(state);
  assert.equal(canShowVictoryAnnouncement(fourOfFive), false);
  assert.equal(buildVictorySummary(fourOfFive), null);
});

test('victory announcement stays hidden when 5/5 TPS finalized with zero valid votes', () => {
  let state = createInitialRealCountState();
  for (const tpsId of [1, 2, 3, 4, 5] as const) {
    state = setInvalidVoteValue(state, tpsId, 5);
    state = setTpsFinalized(state, tpsId, true);
  }
  const stats = aggregateRealCount(state);
  assert.equal(stats.completedTpsCount, 5);
  assert.equal(stats.totalValidVotes, 0);
  assert.equal(canShowVictoryAnnouncement(stats), false);
  assert.equal(buildVictorySummary(stats), null);
});

test('buildVictorySummary identifies top candidate, vote margin, ranked chart bars, and formal Kepala Desa Waru copy', () => {
  let state = createInitialRealCountState();
  state = setVoteValue(state, 1, 1, 500);
  state = setVoteValue(state, 1, 2, 1700);
  state = setVoteValue(state, 1, 3, 1200);
  state = setVoteValue(state, 1, 4, 800);
  state = setVoteValue(state, 1, 5, 500);
  state = setInvalidVoteValue(state, 1, 20);

  state = setVoteValue(state, 2, 2, 150);
  state = setVoteValue(state, 2, 3, 100);

  for (const tpsId of [1, 2, 3, 4, 5] as const) {
    state = setTpsFinalized(state, tpsId, true);
  }

  const stats = aggregateRealCount(state);
  assert.equal(canShowVictoryAnnouncement(stats), true);

  const summary = buildVictorySummary(stats);
  assert.ok(summary);
  assert.equal(summary.isSoleWinner, true);
  assert.equal(summary.isTie, false);
  assert.equal(summary.winner.candidate.id, 2);
  assert.equal(summary.winner.candidate.name, 'IWAN PRAYITNO');
  assert.equal(summary.winner.totalVotes, 1850);
  assert.equal(summary.runnerUp?.candidate.id, 3);
  assert.equal(summary.voteMargin, 550);
  assert.equal(summary.rankedBars.length, 5);
  assert.equal(summary.rankedBars[0].candidate.id, 2);
  assert.equal(summary.rankedBars[0].isWinner, true);
  assert.equal(summary.rankedBars[0].barRatio, 1);
  assert.equal(summary.rankedBars[1].candidate.id, 3);
  assert.equal(summary.rankedBars[1].isWinner, false);
  assert.match(summary.headline, /Kepala Desa Waru/i);
  assert.match(summary.openingGreeting, /IWAN PRAYITNO/);
  assert.match(summary.gratitudeMessage, /Tim Sukses/i);
  assert.match(summary.gratitudeMessage, /Kader/i);
  assert.match(summary.gratitudeMessage, /Keluarga/i);
  assert.equal(summary.prayers.length, 3);
});

test('buildVictorySummary handles exact first-place tie gracefully', () => {
  let state = createInitialRealCountState();
  state = setVoteValue(state, 1, 2, 500);
  state = setVoteValue(state, 1, 3, 500);
  for (const tpsId of [1, 2, 3, 4, 5] as const) {
    state = setTpsFinalized(state, tpsId, true);
  }

  const stats = aggregateRealCount(state);
  const summary = buildVictorySummary(stats);
  assert.ok(summary);
  assert.equal(summary.isSoleWinner, false);
  assert.equal(summary.isTie, true);
  assert.equal(summary.winners.length, 2);
  assert.equal(summary.rankedBars[0].isWinner, true);
  assert.equal(summary.rankedBars[1].isWinner, true);
  assert.match(summary.headline, /Imbang/i);
});
