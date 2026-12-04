import assert from 'node:assert/strict';
import { test } from 'vitest';
import {
  DEFAULT_MEMBER_WALLET,
  SAMPLE_PLACED_OFFERINGS,
  SAMPLE_TRIBUTES,
} from '../data/seedData';
import type { MemberWallet } from '../types/genealogy';
import { computeWalletPeriodSeries } from './walletAnalytics';

test('computeWalletPeriodSeries aggregates monthly, quarterly, and yearly buckets accurately', () => {
  const anchor = new Date('2026-11-26T08:00:00.000Z');

  const monthly = computeWalletPeriodSeries({
    wallet: DEFAULT_MEMBER_WALLET,
    placedOfferings: SAMPLE_PLACED_OFFERINGS,
    tributes: SAMPLE_TRIBUTES,
    granularity: 'month',
    anchorDate: anchor,
  });

  assert.equal(monthly.points.length, 12);
  const novPoint = monthly.points.find((p) => p.key === '2026-11');
  assert.ok(novPoint);
  assert.equal(novPoint.meritEarnedPeriod, 500);
  assert.equal(novPoint.hallOfferingsCount, 2);
  assert.equal(novPoint.tributesCount, 2);
  assert.equal(novPoint.incenseCountPeriod, 4);
  assert.equal(monthly.totalMeritEarned, 500);
  assert.equal(monthly.totalIncenseActions, 4);

  const quarterly = computeWalletPeriodSeries({
    wallet: DEFAULT_MEMBER_WALLET,
    placedOfferings: SAMPLE_PLACED_OFFERINGS,
    tributes: SAMPLE_TRIBUTES,
    granularity: 'quarter',
    anchorDate: anchor,
  });
  assert.equal(quarterly.points.length, 8);
  const q4 = quarterly.points.find((p) => p.key === '2026-Q4');
  assert.ok(q4);
  assert.equal(q4.meritEarnedPeriod, 500);
  assert.equal(q4.incenseCountPeriod, 4);

  const yearly = computeWalletPeriodSeries({
    wallet: DEFAULT_MEMBER_WALLET,
    placedOfferings: SAMPLE_PLACED_OFFERINGS,
    tributes: SAMPLE_TRIBUTES,
    granularity: 'year',
    anchorDate: anchor,
  });
  assert.equal(yearly.points.length, 5);
  const y2026 = yearly.points.find((p) => p.key === '2026');
  assert.ok(y2026);
  assert.equal(y2026.meritEarnedCumulative, 500);
  assert.equal(y2026.incenseCountCumulative, 4);
});

test('computeWalletPeriodSeries ignores unconfirmed pending bank topups and computes cumulative totals across periods', () => {
  const customWallet: MemberWallet = {
    ...DEFAULT_MEMBER_WALLET,
    transactions: [
      {
        id: 'wtx_pending_test',
        createdAt: '2026-11-25T10:00:00.000Z',
        type: 'topup_vnd_pending_bank',
        summary: 'Chờ đối soát',
        virtualPointsDelta: 0,
        vndDelta: 0,
        pendingVndAmount: 500000,
        status: 'awaiting_reconciliation',
      },
      {
        id: 'wtx_confirmed_oct',
        createdAt: '2026-10-15T10:00:00.000Z',
        type: 'topup_vnd_confirmed',
        summary: 'Đã đối soát tháng 10',
        virtualPointsDelta: 300,
        vndDelta: 300000,
        status: 'completed',
      },
      {
        id: 'wtx_init_sep',
        createdAt: '2026-09-10T10:00:00.000Z',
        type: 'topup_virtual_merit',
        summary: 'Tháng 9',
        virtualPointsDelta: 200,
        vndDelta: 0,
        status: 'completed',
      },
    ],
  };

  const res = computeWalletPeriodSeries({
    wallet: customWallet,
    placedOfferings: SAMPLE_PLACED_OFFERINGS,
    tributes: [],
    granularity: 'month',
    anchorDate: new Date('2026-11-26T08:00:00.000Z'),
  });

  const sep = res.points.find((p) => p.key === '2026-09');
  const oct = res.points.find((p) => p.key === '2026-10');
  const nov = res.points.find((p) => p.key === '2026-11');
  assert.ok(sep && oct && nov);

  assert.equal(sep.meritEarnedPeriod, 200);
  assert.equal(sep.meritEarnedCumulative, 200);
  assert.equal(oct.meritEarnedPeriod, 300);
  assert.equal(oct.meritEarnedCumulative, 500);
  assert.equal(oct.vndTopupPeriod, 300000);
  assert.equal(nov.meritEarnedPeriod, 0);
  assert.equal(nov.meritEarnedCumulative, 500);
  assert.equal(res.totalVndTopup, 300000);
});

test('computeWalletPeriodSeries optional sample baseline enriches multi-period view without touching real activity flag when empty', () => {
  const emptyWallet: MemberWallet = {
    ...DEFAULT_MEMBER_WALLET,
    transactions: [],
  };

  const realOnly = computeWalletPeriodSeries({
    wallet: emptyWallet,
    placedOfferings: [],
    tributes: [],
    granularity: 'quarter',
    includeSampleBaseline: false,
    anchorDate: new Date('2026-11-26T08:00:00.000Z'),
  });
  assert.equal(realOnly.hasAnyRealActivity, false);
  assert.equal(realOnly.totalMeritEarned, 0);

  const withSample = computeWalletPeriodSeries({
    wallet: emptyWallet,
    placedOfferings: [],
    tributes: [],
    granularity: 'quarter',
    includeSampleBaseline: true,
    anchorDate: new Date('2026-11-26T08:00:00.000Z'),
  });
  assert.equal(withSample.hasAnyRealActivity, false);
  assert.ok(withSample.totalMeritEarned > 0);
  assert.ok(withSample.totalIncenseActions > 0);
  assert.ok(withSample.points.some((p) => p.containsSampleBaseline));
});
