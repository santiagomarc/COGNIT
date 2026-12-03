import { describe, expect, it, vi } from 'vitest';

import { readAnalyticsSnapshot } from './analytics-rpc';

const input = { now: '2026-12-03T00:00:00.000Z', days: 90, timeZone: 'Asia/Manila' };
const ok = (data: unknown) => ({ data, error: null });
const fail = (code: string) => ({ data: null, error: { message: 'nope', code } });

describe('readAnalyticsSnapshot', () => {
  it('asks for the user’s own days', async () => {
    const rpc = vi.fn().mockResolvedValue(ok('local'));

    await expect(readAnalyticsSnapshot({ rpc }, input)).resolves.toEqual({ data: 'local', error: null, timeZone: 'Asia/Manila' });
    expect(rpc).toHaveBeenCalledExactlyOnceWith('get_analytics_snapshot', { p_now: input.now, p_days: 90, p_tz: 'Asia/Manila' });
  });

  it('falls back to UTC days while the migration is not pushed', async () => {
    const rpc = vi.fn().mockResolvedValueOnce(fail('PGRST202')).mockResolvedValueOnce(ok('utc'));

    await expect(readAnalyticsSnapshot({ rpc }, input)).resolves.toEqual({ data: 'utc', error: null, timeZone: 'UTC' });
    expect(rpc).toHaveBeenLastCalledWith('get_analytics_snapshot', { p_now: input.now, p_days: 90 });
  });

  it('keeps any other failure instead of hiding it behind the fallback', async () => {
    const rpc = vi.fn().mockResolvedValue(fail('57014'));

    const result = await readAnalyticsSnapshot({ rpc }, input);

    expect(result.error?.code).toBe('57014');
    expect(rpc).toHaveBeenCalledTimes(1);
  });

  it('makes one call for a user on UTC', async () => {
    const rpc = vi.fn().mockResolvedValue(ok('utc'));

    await readAnalyticsSnapshot({ rpc }, { ...input, timeZone: 'UTC' });

    expect(rpc).toHaveBeenCalledExactlyOnceWith('get_analytics_snapshot', { p_now: input.now, p_days: 90 });
  });
});
