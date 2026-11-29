import type {
  IncenseTribute,
  MemberWallet,
  PlacedHallOffering,
} from '../types/genealogy';

export type WalletChartGranularity = 'month' | 'quarter' | 'year';
export type WalletChartMode = 'periodic' | 'cumulative';

export interface WalletPeriodPoint {
  key: string;
  label: string;
  fullLabel: string;
  meritEarnedPeriod: number;
  meritEarnedCumulative: number;
  vndTopupPeriod: number;
  vndTopupCumulative: number;
  incenseCountPeriod: number;
  incenseCountCumulative: number;
  hallOfferingsCount: number;
  tributesCount: number;
  topupEventsCount: number;
  containsSampleBaseline: boolean;
}

export interface WalletPeriodSeriesResult {
  points: WalletPeriodPoint[];
  totalMeritEarned: number;
  totalVndTopup: number;
  totalIncenseActions: number;
  peakPeriodLabel: string;
  hasAnyRealActivity: boolean;
}

function getBucketKeyAndLabel(
  date: Date,
  granularity: WalletChartGranularity
): { key: string; label: string; fullLabel: string } {
  const year = date.getFullYear();
  const month = date.getMonth() + 1;

  if (granularity === 'month') {
    const mm = String(month).padStart(2, '0');
    return {
      key: `${year}-${mm}`,
      label: `T${month}/${String(year).slice(-2)}`,
      fullLabel: `Tháng ${month}/${year}`,
    };
  }

  if (granularity === 'quarter') {
    const quarter = Math.floor((month - 1) / 3) + 1;
    return {
      key: `${year}-Q${quarter}`,
      label: `Q${quarter}/${String(year).slice(-2)}`,
      fullLabel: `Quý ${quarter}/${year}`,
    };
  }

  return {
    key: `${year}`,
    label: `${year}`,
    fullLabel: `Năm ${year}`,
  };
}

function buildContinuousBuckets(
  anchorDate: Date,
  granularity: WalletChartGranularity
): Array<{ key: string; label: string; fullLabel: string; startMs: number }> {
  const buckets: Array<{
    key: string;
    label: string;
    fullLabel: string;
    startMs: number;
  }> = [];

  if (granularity === 'month') {
    const count = 12;
    for (let offset = count - 1; offset >= 0; offset -= 1) {
      const d = new Date(
        anchorDate.getFullYear(),
        anchorDate.getMonth() - offset,
        1
      );
      const meta = getBucketKeyAndLabel(d, 'month');
      buckets.push({ ...meta, startMs: d.getTime() });
    }
    return buckets;
  }

  if (granularity === 'quarter') {
    const count = 8;
    const currentQuarterIndex =
      anchorDate.getFullYear() * 4 + Math.floor(anchorDate.getMonth() / 3);
    for (let offset = count - 1; offset >= 0; offset -= 1) {
      const qIdx = currentQuarterIndex - offset;
      const year = Math.floor(qIdx / 4);
      const quarterZero = ((qIdx % 4) + 4) % 4;
      const d = new Date(year, quarterZero * 3, 1);
      const meta = getBucketKeyAndLabel(d, 'quarter');
      buckets.push({ ...meta, startMs: d.getTime() });
    }
    return buckets;
  }

  const count = 5;
  for (let offset = count - 1; offset >= 0; offset -= 1) {
    const d = new Date(anchorDate.getFullYear() - offset, 0, 1);
    const meta = getBucketKeyAndLabel(d, 'year');
    buckets.push({ ...meta, startMs: d.getTime() });
  }
  return buckets;
}

interface SampleHistoryRecord {
  date: Date;
  meritEarned: number;
  vndTopup: number;
  hallOfferingsCount: number;
  tributesCount: number;
  topupEventsCount: number;
}

function buildSampleHistoricalBaseline(anchorDate: Date): SampleHistoryRecord[] {
  const offsets: Array<{
    monthsBack: number;
    meritEarned: number;
    vndTopup: number;
    hallOfferingsCount: number;
    tributesCount: number;
    topupEventsCount: number;
  }> = [
    { monthsBack: 26, meritEarned: 350, vndTopup: 200000, hallOfferingsCount: 2, tributesCount: 2, topupEventsCount: 1 },
    { monthsBack: 18, meritEarned: 450, vndTopup: 300000, hallOfferingsCount: 3, tributesCount: 2, topupEventsCount: 1 },
    { monthsBack: 11, meritEarned: 200, vndTopup: 0, hallOfferingsCount: 1, tributesCount: 2, topupEventsCount: 1 },
    { monthsBack: 10, meritEarned: 300, vndTopup: 200000, hallOfferingsCount: 2, tributesCount: 3, topupEventsCount: 1 },
    { monthsBack: 9, meritEarned: 500, vndTopup: 500000, hallOfferingsCount: 4, tributesCount: 3, topupEventsCount: 1 },
    { monthsBack: 8, meritEarned: 150, vndTopup: 0, hallOfferingsCount: 1, tributesCount: 1, topupEventsCount: 1 },
    { monthsBack: 6, meritEarned: 400, vndTopup: 300000, hallOfferingsCount: 3, tributesCount: 2, topupEventsCount: 2 },
    { monthsBack: 4, meritEarned: 600, vndTopup: 500000, hallOfferingsCount: 4, tributesCount: 4, topupEventsCount: 2 },
    { monthsBack: 3, meritEarned: 250, vndTopup: 100000, hallOfferingsCount: 2, tributesCount: 2, topupEventsCount: 1 },
    { monthsBack: 2, meritEarned: 350, vndTopup: 200000, hallOfferingsCount: 2, tributesCount: 3, topupEventsCount: 1 },
    { monthsBack: 1, meritEarned: 450, vndTopup: 300000, hallOfferingsCount: 3, tributesCount: 2, topupEventsCount: 1 },
  ];

  return offsets.map((row) => ({
    date: new Date(
      anchorDate.getFullYear(),
      anchorDate.getMonth() - row.monthsBack,
      15,
      9,
      0,
      0
    ),
    meritEarned: row.meritEarned,
    vndTopup: row.vndTopup,
    hallOfferingsCount: row.hallOfferingsCount,
    tributesCount: row.tributesCount,
    topupEventsCount: row.topupEventsCount,
  }));
}

function resolveAnchorDate(
  wallet: MemberWallet,
  placedOfferings: PlacedHallOffering[],
  tributes: IncenseTribute[],
  explicitAnchor?: Date
): Date {
  if (explicitAnchor) return explicitAnchor;
  let maxMs = Date.now();

  for (const tx of wallet.transactions) {
    const ms = Date.parse(tx.createdAt);
    if (!Number.isNaN(ms) && ms > maxMs) maxMs = ms;
  }
  for (const off of placedOfferings) {
    const ms = Date.parse(off.placedAt);
    if (!Number.isNaN(ms) && ms > maxMs) maxMs = ms;
  }
  for (const trib of tributes) {
    const ms = Date.parse(trib.createdAt);
    if (!Number.isNaN(ms) && ms > maxMs) maxMs = ms;
  }
  return new Date(maxMs);
}

export function computeWalletPeriodSeries(params: {
  wallet: MemberWallet;
  placedOfferings?: PlacedHallOffering[];
  tributes?: IncenseTribute[];
  granularity: WalletChartGranularity;
  includeSampleBaseline?: boolean;
  anchorDate?: Date;
}): WalletPeriodSeriesResult {
  const {
    wallet,
    placedOfferings = [],
    tributes = [],
    granularity,
    includeSampleBaseline = false,
    anchorDate: explicitAnchor,
  } = params;

  const anchorDate = resolveAnchorDate(
    wallet,
    placedOfferings,
    tributes,
    explicitAnchor
  );
  const continuousBuckets = buildContinuousBuckets(anchorDate, granularity);
  const windowStartMs = continuousBuckets[0]?.startMs ?? 0;

  const bucketMap = new Map<
    string,
    {
      meritEarnedPeriod: number;
      vndTopupPeriod: number;
      hallOfferingsCount: number;
      tributesCount: number;
      topupEventsCount: number;
      containsSampleBaseline: boolean;
    }
  >();

  for (const b of continuousBuckets) {
    bucketMap.set(b.key, {
      meritEarnedPeriod: 0,
      vndTopupPeriod: 0,
      hallOfferingsCount: 0,
      tributesCount: 0,
      topupEventsCount: 0,
      containsSampleBaseline: false,
    });
  }

  let preWindowMerit = 0;
  let preWindowVnd = 0;
  let preWindowIncense = 0;
  let hasAnyRealActivity = false;

  const addRecord = (
    dateStrOrObj: string | Date,
    delta: {
      meritEarned?: number;
      vndTopup?: number;
      hallOfferingsCount?: number;
      tributesCount?: number;
      topupEventsCount?: number;
      isSample?: boolean;
    }
  ) => {
    const d =
      typeof dateStrOrObj === 'string' ? new Date(dateStrOrObj) : dateStrOrObj;
    if (Number.isNaN(d.getTime())) return;

    const merit = delta.meritEarned || 0;
    const vnd = delta.vndTopup || 0;
    const hallCount = delta.hallOfferingsCount || 0;
    const tribCount = delta.tributesCount || 0;
    const topupCount = delta.topupEventsCount || 0;

    if (!delta.isSample && (merit > 0 || vnd > 0 || hallCount > 0 || tribCount > 0)) {
      hasAnyRealActivity = true;
    }

    const { key } = getBucketKeyAndLabel(d, granularity);
    const target = bucketMap.get(key);
    if (target) {
      target.meritEarnedPeriod += merit;
      target.vndTopupPeriod += vnd;
      target.hallOfferingsCount += hallCount;
      target.tributesCount += tribCount;
      target.topupEventsCount += topupCount;
      if (delta.isSample) {
        target.containsSampleBaseline = true;
      }
      return;
    }

    // Only roll prior records into cumulative baseline (ignore future dates outside window)
    if (d.getTime() < windowStartMs) {
      preWindowMerit += merit;
      preWindowVnd += vnd;
      preWindowIncense += hallCount + tribCount;
    }
  };

  // 1. Real Công đức / Ví accumulation from completed wallet transactions
  for (const tx of wallet.transactions) {
    if (tx.status !== 'completed') continue;
    const earnedPoints = tx.virtualPointsDelta > 0 ? tx.virtualPointsDelta : 0;
    const addedVnd = tx.vndDelta > 0 ? tx.vndDelta : 0;
    const isTopup =
      tx.type === 'topup_virtual_merit' ||
      tx.type === 'topup_vnd_sandbox' ||
      tx.type === 'topup_vnd_confirmed';

    if (earnedPoints > 0 || addedVnd > 0 || isTopup) {
      addRecord(tx.createdAt, {
        meritEarned: earnedPoints,
        vndTopup: addedVnd,
        topupEventsCount: isTopup ? 1 : 0,
      });
    }
  }

  // 2. Incense & Hall Offerings frequency (prefer placedOfferings; fallback to purchase transactions if empty)
  if (placedOfferings.length > 0) {
    for (const off of placedOfferings) {
      addRecord(off.placedAt, {
        hallOfferingsCount: 1,
      });
    }
  } else {
    for (const tx of wallet.transactions) {
      if (
        tx.type === 'purchase_offering' ||
        tx.type === 'auto_purchase_event' ||
        tx.type === 'direct_transfer_pledge'
      ) {
        addRecord(tx.createdAt, {
          hallOfferingsCount: 1,
        });
      }
    }
  }

  // 3. Incense tributes from Rituals & Events guestbook
  for (const trib of tributes) {
    addRecord(trib.createdAt, {
      tributesCount: 1,
    });
  }

  // 4. Optional explicitly-labeled multi-period sample baseline
  if (includeSampleBaseline) {
    const baselineRows = buildSampleHistoricalBaseline(anchorDate);
    for (const row of baselineRows) {
      addRecord(row.date, {
        meritEarned: row.meritEarned,
        vndTopup: row.vndTopup,
        hallOfferingsCount: row.hallOfferingsCount,
        tributesCount: row.tributesCount,
        topupEventsCount: row.topupEventsCount,
        isSample: true,
      });
    }
  }

  let runningMerit = preWindowMerit;
  let runningVnd = preWindowVnd;
  let runningIncense = preWindowIncense;

  const points: WalletPeriodPoint[] = continuousBuckets.map((b) => {
    const acc = bucketMap.get(b.key)!;
    const incenseCountPeriod = acc.hallOfferingsCount + acc.tributesCount;
    runningMerit += acc.meritEarnedPeriod;
    runningVnd += acc.vndTopupPeriod;
    runningIncense += incenseCountPeriod;

    return {
      key: b.key,
      label: b.label,
      fullLabel: b.fullLabel,
      meritEarnedPeriod: acc.meritEarnedPeriod,
      meritEarnedCumulative: runningMerit,
      vndTopupPeriod: acc.vndTopupPeriod,
      vndTopupCumulative: runningVnd,
      incenseCountPeriod,
      incenseCountCumulative: runningIncense,
      hallOfferingsCount: acc.hallOfferingsCount,
      tributesCount: acc.tributesCount,
      topupEventsCount: acc.topupEventsCount,
      containsSampleBaseline: acc.containsSampleBaseline,
    };
  });

  let peakPoint: WalletPeriodPoint | null = null;
  for (const pt of points) {
    if (
      !peakPoint ||
      pt.meritEarnedPeriod + pt.incenseCountPeriod * 50 >
        peakPoint.meritEarnedPeriod + peakPoint.incenseCountPeriod * 50
    ) {
      peakPoint = pt;
    }
  }

  const totalMeritEarned = runningMerit;
  const totalVndTopup = runningVnd;
  const totalIncenseActions = runningIncense;

  return {
    points,
    totalMeritEarned,
    totalVndTopup,
    totalIncenseActions,
    peakPeriodLabel:
      peakPoint && (peakPoint.meritEarnedPeriod > 0 || peakPoint.incenseCountPeriod > 0)
        ? peakPoint.fullLabel
        : 'Chưa có dữ liệu nổi bật',
    hasAnyRealActivity,
  };
}
