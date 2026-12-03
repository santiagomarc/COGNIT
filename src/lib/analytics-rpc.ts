import { isMissingFunction } from '@/lib/rpc-fallback';

type RpcResult = { data: unknown; error: { message: string; code?: string } | null };

type SnapshotClient = {
  rpc: (fn: 'get_analytics_snapshot', args: { p_now: string; p_days: number; p_tz?: string }) => PromiseLike<RpcResult>;
};

/**
 * The Stats snapshot with its days cut in the user's zone. Until migration
 * 202612030900 is pushed the database only knows UTC days, so this falls back
 * and says which zone the dates it returns are in.
 */
export async function readAnalyticsSnapshot(
  supabase: SnapshotClient,
  input: { now: string; days: number; timeZone: string }
): Promise<RpcResult & { timeZone: string }> {
  const args = { p_now: input.now, p_days: input.days };

  if (input.timeZone !== 'UTC') {
    const local = await supabase.rpc('get_analytics_snapshot', { ...args, p_tz: input.timeZone });
    if (!isMissingFunction(local.error)) {
      return { data: local.data, error: local.error, timeZone: input.timeZone };
    }
  }

  const utc = await supabase.rpc('get_analytics_snapshot', args);
  return { data: utc.data, error: utc.error, timeZone: 'UTC' };
}
