const MONTH = new Intl.DateTimeFormat('en-US', { month: 'short', timeZone: 'UTC' });

/**
 * One label slot per week column: the month's name above the first column that
 * shows it, otherwise null.
 *
 * The first column usually starts before the window does, so each column is
 * named by its first day inside the window. A first label with the next one in
 * the very next column is dropped, because the two names would overlap.
 */
export function heatmapMonthLabels(weekStarts: readonly string[], windowStart: string): (string | null)[] {
  const months = weekStarts.map((start) =>
    MONTH.format(new Date(`${start < windowStart ? windowStart : start}T00:00:00Z`))
  );
  const labels = months.map((month, index) => (month === months[index - 1] ? null : month));
  if (labels[1]) labels[0] = null;
  return labels;
}
