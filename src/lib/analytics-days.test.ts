import { describe, expect, it } from 'vitest';

import { loadSeries } from '@/lib/analytics';
import { dailyLinkSeries } from '@/lib/synthesis/insights';

/* 7 am on 3 December in Manila is still 2 December in UTC. */
const EARLY = new Date('2026-12-02T23:00:00Z');

describe('analytics days in the user’s zone', () => {
  it('starts the forecast the day after the user’s today', () => {
    expect(loadSeries([], EARLY)[0].date).toBe('2026-12-03');
    expect(loadSeries([{ due_date: '2026-12-04', cards: 7 }], EARLY, 'Asia/Manila')[0]).toMatchObject({ date: '2026-12-04', cards: 7 });
  });

  it('counts an early-morning drill on the day the user did it', () => {
    const attempt = { drillId: 'd', createdAt: '2026-12-02T23:00:00+00:00', coverage: [], missingCardIds: [], contradictedCardIds: [], outsideClaimCount: 0 };

    expect(dailyLinkSeries([attempt], EARLY, 2).map((p) => [p.date, p.attempts])).toEqual([['2026-12-01', 0], ['2026-12-02', 1]]);
    expect(dailyLinkSeries([attempt], EARLY, 2, 'Asia/Manila').map((p) => [p.date, p.attempts])).toEqual([['2026-12-02', 0], ['2026-12-03', 1]]);
  });
});
