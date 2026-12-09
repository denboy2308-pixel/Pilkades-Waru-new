import test from 'node:test';
import assert from 'node:assert/strict';
import {
  aggregateRealCount,
  createInitialRealCountState,
  setInvalidVoteValue,
  setTpsFinalized,
  setVoteValue,
} from './calculations';
import {
  buildOverallReportData,
  buildTpsReportData,
  canDownloadOverallPdf,
  canDownloadTpsPdf,
} from './pdfReportData';

test('PDF eligibility gates enforce TPS finalization and all-5-TPS completion', () => {
  let state = createInitialRealCountState();
  state = setVoteValue(state, 1, 2, 100);
  state = setTpsFinalized(state, 1, true);

  let stats = aggregateRealCount(state);
  assert.equal(canDownloadTpsPdf(stats, 1), true);
  assert.equal(canDownloadTpsPdf(stats, 2), false);
  assert.equal(canDownloadOverallPdf(stats), false);

  // Finalize remaining TPS 2..5
  for (const id of [2, 3, 4, 5] as const) {
    state = setTpsFinalized(state, id, true);
  }
  stats = aggregateRealCount(state);
  assert.equal(canDownloadOverallPdf(stats), true);
  assert.equal(canDownloadTpsPdf(stats, 5), true);
});

test('buildTpsReportData ranks candidates descending and formats totals and filename', () => {
  let state = createInitialRealCountState();
  state = setVoteValue(state, 1, 1, 50);
  state = setVoteValue(state, 1, 2, 150);
  state = setVoteValue(state, 1, 3, 100);
  state = setInvalidVoteValue(state, 1, 10);
  state = setTpsFinalized(state, 1, true);

  const stats = aggregateRealCount(state);
  const fixedNow = new Date('2026-12-09T09:15:00.000Z');
  const report = buildTpsReportData(stats, 1, fixedNow);

  assert.equal(report.tpsId, 1);
  assert.equal(report.validVotes, 300);
  assert.equal(report.invalidVotes, 10);
  assert.equal(report.totalBallots, 310);
  assert.equal(report.candidates[0].candidateId, 2);
  assert.equal(report.candidates[0].percentageFormatted, '50,0%');
  assert.equal(report.candidates[1].candidateId, 3);
  assert.equal(report.candidates[2].candidateId, 1);
  assert.match(report.filename, /^RealCount_TPS1_Final_\d{8}_\d{4}\.pdf$/);
});

test('buildOverallReportData includes DPT 5230, all 5 TPS breakdown, and ranked overall totals', () => {
  let state = createInitialRealCountState();
  state = setVoteValue(state, 1, 2, 400);
  state = setVoteValue(state, 1, 3, 200);
  state = setInvalidVoteValue(state, 1, 15);
  state = setVoteValue(state, 2, 3, 350);
  state = setVoteValue(state, 2, 2, 100);
  state = setInvalidVoteValue(state, 2, 5);

  for (const id of [1, 2, 3, 4, 5] as const) {
    state = setTpsFinalized(state, id, true);
  }

  const stats = aggregateRealCount(state);
  const report = buildOverallReportData(stats, new Date('2026-12-09T10:30:00.000Z'));

  assert.equal(report.totalDpt, 5230);
  assert.equal(report.totalValidVotes, 1050);
  assert.equal(report.totalInvalidVotes, 20);
  assert.equal(report.totalBallots, 1070);
  assert.equal(report.tpsDetails.length, 5);
  // Candidate 3 has 550 total, Candidate 2 has 500 total
  assert.equal(report.candidates[0].candidateId, 3);
  assert.equal(report.candidates[0].totalVotes, 550);
  assert.equal(report.candidates[1].candidateId, 2);
  assert.equal(report.candidates[1].totalVotes, 500);
  assert.match(report.filename, /^RealCount_Rekap_Keseluruhan_5TPS_\d{8}_\d{4}\.pdf$/);
});
