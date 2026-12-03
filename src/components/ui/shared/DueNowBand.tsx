'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

import { Button } from '@/components/ui/button';
import { catchUp } from '@/lib/catch-up';
import type { ForecastDay } from '@/lib/dashboard-forecast';
import { pageShortcutBlocked } from '@/lib/hotkeys';

const WEEKDAY = new Intl.DateTimeFormat('en-US', { weekday: 'short', timeZone: 'UTC' });

type DueNowBandProps = {
  totalDue: number;
  /** Never-studied cards across the account — available, not owed. */
  totalNew?: number;
  /** Decks with at least one card due, most due first. */
  dueDecks: { deckId: string; deckTitle: string; dueCount: number }[];
  /** Whole days since the oldest overdue card came due; null when clear. */
  oldestOverdueDays: number | null;
  estimatedMinutes: number;
  /** Where "start session" goes. Null when the account has no decks at all. */
  sessionHref: string | null;
  /** Cards per session: the chunk "Start session" opens, and what its sub-copy names. */
  chunkSize: number;
  /** The seven days after today. See `buildSevenDayForecast`. */
  forecastDays: ForecastDay[];
  /**
   * Synthesis drills due now across the account (spec §4.1). `href` is the
   * launcher of the deck with the most due; null when none are due.
   */
  dueDrills: { total: number; deckCount: number; href: string | null };
};

/** How many decks the by-deck list names before it summarises. */
const NAMED_DECKS = 3;

/**
 * The dashboard's primary band — the one `.raised` object on the screen
 * (Run 6, Task 2.2).
 *
 * Three readings, in the order a user actually asks for them: how much is due
 * now, when the rest arrives, and where it is. The middle one used to be a
 * full-width section of its own two scroll-lengths further down, and the third
 * was a horizontally-scrolling chip run that was unreadable at nine due decks.
 *
 * "Import PDF" is gone from this page entirely — it belongs to a deck, and the
 * deck page already has it.
 *
 * Drills due (micro-synthesis spec §4.1) are a fourth reading, kept to the
 * sub-line: cards remain the hero figure, and a drill is never a lock.
 */
export function DueNowBand({
  totalDue,
  totalNew = 0,
  dueDecks,
  oldestOverdueDays,
  estimatedMinutes,
  sessionHref,
  chunkSize,
  forecastDays,
  dueDrills,
}: DueNowBandProps) {
  const router = useRouter();
  const hasWork = totalDue > 0;
  const showDrills = dueDrills.total > 0 && dueDrills.href !== null;

  /*
   * `S` starts a session (§7.3). The keycap beside the button is only honest if
   * the binding exists, so it is implemented here rather than drawn.
   */
  useEffect(() => {
    if (!sessionHref) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (pageShortcutBlocked(event)) return;
      if (
        event.target instanceof HTMLInputElement ||
        event.target instanceof HTMLTextAreaElement ||
        event.target instanceof HTMLSelectElement ||
        (event.target instanceof HTMLElement && event.target.isContentEditable)
      ) {
        return;
      }

      // Never steal a browser or OS chord.
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.key.toLowerCase() !== 's') return;

      event.preventDefault();
      router.push(sessionHref);
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [router, sessionHref]);

  const deckWord = dueDecks.length === 1 ? 'deck' : 'decks';
  const named = dueDecks.slice(0, NAMED_DECKS);
  const remaining = dueDecks.slice(NAMED_DECKS);
  const remainingDue = remaining.reduce((sum, deck) => sum + deck.dueCount, 0);

  const backlog = catchUp(totalDue, chunkSize);

  const forecastTotal = forecastDays.reduce((sum, day) => sum + day.count, 0);
  const forecastPeak = Math.max(1, ...forecastDays.map((day) => day.count));

  return (
    <section className="raised spec flex flex-col p-4 md:px-[22px] md:py-4">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-4">
          {/* The one hero figure on the screen. */}
          <p
            className="shrink-0 type-readout font-semibold leading-[0.86] tracking-[-0.045em] md:type-readout-lg"
            style={{ color: hasWork ? 'var(--state-due)' : 'var(--ink)' }}
          >
            {totalDue}
          </p>

          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-ink">
              {hasWork ? (
                <>
                  {totalDue === 1 ? 'card' : 'cards'} due across <span className="font-mono tnum">{dueDecks.length}</span>{' '}
                  {deckWord}
                </>
              ) : (
                'All caught up'
              )}
            </p>
            <p className="mt-0.5 truncate text-xs text-ink-dim">
              {hasWork ? (
                <>
                  {oldestOverdueDays !== null && oldestOverdueDays > 0 ? (
                    <>
                      oldest is <span className="font-mono tnum">{oldestOverdueDays}</span>{' '}
                      {oldestOverdueDays === 1 ? 'day' : 'days'} overdue ·{' '}
                    </>
                  ) : null}
                  est. <span className="font-mono tnum">{estimatedMinutes}</span> min
                  {totalNew > 0 ? (
                    <>
                      {' · '}<span className="font-mono tnum">{totalNew}</span> new
                    </>
                  ) : null}
                </>
              ) : totalNew > 0 ? (
                <>
                  No reviews owed · <span className="font-mono tnum">{totalNew}</span> new{' '}
                  {totalNew === 1 ? 'card' : 'cards'} to learn
                </>
              ) : showDrills ? (
                'No cards due'
              ) : (
                'No reviews scheduled. Study ahead or add new material.'
              )}
              {showDrills && dueDrills.href ? (
                <>
                  {' · '}
                  <Link
                    href={dueDrills.href}
                    className="rounded-[var(--radius-sm)] underline-offset-[3px] outline-hidden hover:text-ink hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
                  >
                    <span className="font-mono tnum" style={{ color: 'var(--state-due)' }}>
                      {dueDrills.total}
                    </span>{' '}
                    {dueDrills.total === 1 ? 'drill' : 'drills'} due
                    {dueDrills.deckCount > 1 ? (
                      <>
                        {' '}in <span className="font-mono tnum">{dueDrills.deckCount}</span> decks
                      </>
                    ) : null}
                  </Link>
                </>
              ) : null}
            </p>
            {backlog ? (
              <p className="mt-0.5 text-xs text-ink-dim">
                At <span className="font-mono tnum text-ink">{backlog.pace}</span> a day, this backlog clears in about{' '}
                <span className="font-mono tnum text-ink">{backlog.days}</span> days.
              </p>
            ) : null}
          </div>
        </div>

        {/* The dashboard's one filled button (§7.2). */}
        {sessionHref ? (
          <div className="flex shrink-0 flex-col gap-1.5 max-sm:w-full sm:items-end">
            <Button
              asChild
              variant="primary"
              size="lg"
              className="gap-2 max-sm:w-full border-brand bg-brand font-semibold text-white shadow-sm transition-[background-color,border-color,box-shadow] duration-200 hover:border-brand-hover hover:bg-brand-hover hover:text-white hover:shadow-md focus-visible:border-brand-hover focus-visible:bg-brand-hover"
            >
              <Link href={sessionHref}>
                {hasWork ? 'Start session' : 'Study ahead'}
              </Link>
            </Button>
            {hasWork && dueDecks[0] ? (
              <p className="max-w-[16rem] truncate type-sm text-ink-dim sm:text-right">
                Starts with <span className="text-ink">{dueDecks[0].deckTitle}</span> ·{' '}
                <span className="font-mono tnum text-ink">{Math.min(chunkSize, dueDecks[0].dueCount)}</span> of{' '}
                <span className="font-mono tnum text-ink">{dueDecks[0].dueCount}</span>
              </p>
            ) : null}
          </div>
        ) : null}
      </div>

      {forecastDays.length > 0 || dueDecks.length > 0 ? (
        <>
          <div className="rule rule--soft my-3.5" />

          <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:gap-7">
            {/*
              The seven days AFTER today. Today is the hero figure two inches
              above; at 519 due it would be ~4.6x the tallest projected column
              and flatten every other bar to a stub (see buildSevenDayForecast).
            */}
            {forecastDays.length > 0 ? (
              <div className="w-full lg:w-[400px] lg:shrink-0">
                <p className="type-label text-ink-dimmer">
                  Next 7 days · <span className="tnum text-ink">{forecastTotal}</span>{' '}
                  {forecastTotal === 1 ? 'card' : 'cards'}
                </p>
                {/* Seven zeros under a large due count read as broken, so say it. */}
                {forecastTotal === 0 ? (
                  <p className="mt-2 text-sm text-ink-dim">Nothing else falls due this week.</p>
                ) : (
                  <div className="mt-2 grid grid-flow-col auto-cols-fr items-end gap-2">
                    {forecastDays.map((day) => {
                      const heightPercent =
                        day.count === 0 ? 0 : Math.max(6, (day.count / forecastPeak) * 100);

                      return (
                        <div key={day.date} className="flex flex-col items-center gap-[5px]">
                          <span className="font-mono type-sm leading-none tnum text-ink-dim" aria-hidden="true">
                            {day.count}
                          </span>
                          {/* Capped width: a bar stretched across a seventh of the
                              band stops reading as a bar and starts reading as a slab. */}
                          <span
                            className="flex h-[52px] w-full max-w-[30px] items-end"
                            aria-hidden="true"
                          >
                            <span
                              className="block w-full rounded-t-[3px] bg-ink-dim"
                              style={{ height: `${heightPercent}%` }}
                            />
                          </span>
                          <span className="type-label text-ink-dimmer">
                            <span className="sr-only">
                              {day.count} {day.count === 1 ? 'card' : 'cards'} on{' '}
                            </span>
                            {WEEKDAY.format(new Date(`${day.date}T00:00:00Z`))}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            ) : null}

            {forecastDays.length > 0 && dueDecks.length > 0 ? (
              <div className="rule--v max-lg:hidden" aria-hidden="true" />
            ) : null}

            {dueDecks.length > 0 ? (
              <div className="min-w-0 flex-1">
                <p className="type-label text-ink-dimmer">
                  Due now, by deck
                </p>
                <ul className="mt-2 flex flex-col gap-[5px]">
                  {named.map((deck) => (
                    <li key={deck.deckId}>
                      <Link
                        href={`/dashboard/${deck.deckId}/study?scope=due&count=${chunkSize}`}
                        className="group flex items-baseline gap-3 rounded-[var(--radius-sm)] outline-hidden focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
                      >
                        <span className="min-w-0 flex-1 truncate type-sm text-ink-dim group-hover:text-ink">
                          {deck.deckTitle}
                        </span>
                        <span
                          className="font-mono type-sm tnum"
                          style={{ color: 'var(--state-due)' }}
                        >
                          {deck.dueCount}
                        </span>
                      </Link>
                    </li>
                  ))}
                  {remaining.length > 0 ? (
                    <li className="flex items-baseline gap-3">
                      <span className="flex-1 text-xs text-ink-dimmer">
                        + {remaining.length} more {remaining.length === 1 ? 'deck' : 'decks'}
                      </span>
                      <span className="font-mono text-xs tnum text-ink-dimmer">{remainingDue}</span>
                    </li>
                  ) : null}
                </ul>
              </div>
            ) : null}
          </div>
        </>
      ) : null}
    </section>
  );
}
