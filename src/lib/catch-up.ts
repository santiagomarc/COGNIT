/** Three sessions is a day's catching up; beyond this many cards it stops being a day anyone keeps. */
const MAX_PACE = 60;
const SESSIONS_PER_DAY = 3;
/** A backlog this many days deep is worth a pace; anything less is just today's work. */
const MIN_DAYS = 3;

export type CatchUp = { pace: number; days: number };

/**
 * A large due count read as one number is discouraging, so say what it is at a
 * steady pace. The pace comes from the account's cards-per-session, not from the
 * backlog, so it stays put as the backlog shrinks. Null when there is no
 * backlog to speak of. Cards that fall due later are not counted.
 */
export function catchUp(totalDue: number, sessionSize: number): CatchUp | null {
  if (totalDue <= 0 || sessionSize <= 0) return null;
  const pace = Math.max(sessionSize, Math.min(sessionSize * SESSIONS_PER_DAY, MAX_PACE));
  const days = Math.ceil(totalDue / pace);
  return days >= MIN_DAYS ? { pace, days } : null;
}
