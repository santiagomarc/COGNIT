import { describe, expect, it } from 'vitest';

import { catchUp } from './catch-up';

describe('catchUp', () => {
  it('paces a backlog at three sessions a day', () => {
    expect(catchUp(225, 10)).toEqual({ pace: 30, days: 8 });
  });

  it('keeps the pace as the backlog shrinks, so each day takes one off', () => {
    expect(catchUp(225 - 30, 10)).toEqual({ pace: 30, days: 7 });
  });

  it('caps the pace, but never below one session', () => {
    expect(catchUp(600, 30)).toEqual({ pace: 60, days: 10 });
    expect(catchUp(600, 50)).toEqual({ pace: 60, days: 10 });
  });

  it('says nothing about a day or two of work', () => {
    expect(catchUp(60, 10)).toBeNull();
    expect(catchUp(61, 10)).toEqual({ pace: 30, days: 3 });
    expect(catchUp(0, 10)).toBeNull();
  });
});
