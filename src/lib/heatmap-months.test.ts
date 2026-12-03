import { describe, expect, it } from 'vitest';

import { heatmapMonthLabels } from './heatmap-months';

describe('heatmapMonthLabels', () => {
  it('names a month once when the first column starts before the window', () => {
    expect(heatmapMonthLabels(['2026-08-30', '2026-09-06', '2026-09-13'], '2026-09-05'))
      .toEqual(['Sep', null, null]);
  });

  it('labels the first column of each new month', () => {
    expect(heatmapMonthLabels(['2026-09-13', '2026-09-20', '2026-09-27', '2026-10-04'], '2026-09-13'))
      .toEqual(['Sep', null, null, 'Oct']);
  });

  it('drops a first label that would collide with the next one', () => {
    expect(heatmapMonthLabels(['2026-09-27', '2026-10-04'], '2026-09-29'))
      .toEqual([null, 'Oct']);
  });
});
