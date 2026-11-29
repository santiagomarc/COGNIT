import Link from 'next/link';

import type { TopicMastery } from '@/lib/analytics';
import { topicTone } from '@/lib/topic-tone';
import { clampPage, pageCount, pageItems } from '@/lib/card-pages';

const TONE_COLOR = {
  mastered: 'var(--state-mastered)',
  lapsed: 'var(--state-lapsed)',
  ink: 'var(--ink)',
} as const;

const HEAD =
  'py-2 text-center type-label font-normal text-ink-dimmer';

const CELL =
  'py-2.5 text-center font-mono type-sm tnum';

const TOPICS_PER_PAGE = 10;

const CONTROL =
  'inline-flex h-8 shrink-0 items-center justify-center gap-1.5 rounded-[var(--radius-sm)] border border-[var(--border-control)] px-3 text-xs font-medium text-ink transition-colors hover:bg-surface-raised focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] pointer-coarse:h-11';

const PAGE_CONTROL =
  'inline-flex h-8 min-w-8 items-center justify-center rounded-[var(--radius-sm)] border px-1.5 font-mono type-sm tnum transition-colors hover:bg-surface-raised focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] pointer-coarse:h-11 pointer-coarse:min-w-11';

function pct(value: number | null): string {
  return value === null
    ? '—'
    : `${Math.round(value * 100)}%`;
}

function pageHref(page: number) {
  return `/dashboard/stats?topicPage=${page}#topics-heading`;
}

function TopicPagination({
  page,
  pages,
}: {
  page: number;
  pages: number;
}) {
  if (pages <= 1) return null;

  return (
    <nav
      aria-label="Topic mastery pages"
      className="flex items-center justify-between gap-2 border-t border-border pt-4 lg:justify-center"
    >
      {page > 1 ? (
        <Link
          href={pageHref(page - 1)}
          prefetch={false}
          className={CONTROL}
        >
          <svg
            viewBox="0 0 24 24"
            className="size-3.5"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="m15 18-6-6 6-6" />
          </svg>

          Previous
        </Link>
      ) : (
        <span
          aria-disabled="true"
          className={`${CONTROL} pointer-events-none opacity-50`}
        >
          <svg
            viewBox="0 0 24 24"
            className="size-3.5"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="m15 18-6-6 6-6" />
          </svg>

          Previous
        </span>
      )}

      <p className="type-sm text-ink-dim lg:hidden">
        Page{' '}
        <span className="font-mono tnum text-ink">
          {page}
        </span>
        {' '}of{' '}
        <span className="font-mono tnum">
          {pages}
        </span>
      </p>

      <ol className="hidden items-center gap-1 lg:flex">
        {pageItems(page, pages).map((item, index) => (
          <li key={item === 'gap' ? `gap-${index}` : item}>
            {item === 'gap' ? (
              <span
                className="flex w-8 justify-center text-ink-dimmer"
                aria-hidden="true"
              >
                …
              </span>
            ) : (
              <Link
                href={pageHref(item)}
                prefetch={false}
                aria-label={`Page ${item}`}
                aria-current={item === page ? 'page' : undefined}
                className={`${PAGE_CONTROL} ${
                  item === page
                    ? 'border-[var(--border-control)] bg-surface-raised text-ink'
                    : 'border-transparent text-ink-dim'
                }`}
              >
                {item}
              </Link>
            )}
          </li>
        ))}
      </ol>

      {page < pages ? (
        <Link
          href={pageHref(page + 1)}
          prefetch={false}
          className={CONTROL}
        >
          Next

          <svg
            viewBox="0 0 24 24"
            className="size-3.5"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="m9 18 6-6-6-6" />
          </svg>
        </Link>
      ) : (
        <span
          aria-disabled="true"
          className={`${CONTROL} pointer-events-none opacity-50`}
        >
          Next

          <svg
            viewBox="0 0 24 24"
            className="size-3.5"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="m9 18 6-6-6-6" />
          </svg>
        </span>
      )}
    </nav>
  );
}

export function TopicHeatmap({
  topics,
  page = 1,
}: {
  topics: TopicMastery[];
  page?: number;
}) {
  const pages = pageCount(
    topics.length,
    TOPICS_PER_PAGE
  );

  const currentPage = clampPage(
    Number.isSafeInteger(page) ? page : 1,
    pages
  );

  const start =
    (currentPage - 1) * TOPICS_PER_PAGE;

  const pageTopics = topics.slice(
    start,
    start + TOPICS_PER_PAGE
  );

  if (topics.length === 0) {
    return (
      <section aria-labelledby="topics-heading">
        <div className="flex items-center gap-3.5 pb-2.5">
          <h2
            id="topics-heading"
            className="shrink-0 type-label text-ink-dimmer"
          >
            Topic mastery
          </h2>

          <span
            className="rule flex-1"
            aria-hidden="true"
          />

          <span className="shrink-0 type-label text-ink-dimmer tnum">
            0 topics
          </span>
        </div>

        <p className="mt-3 type-sm text-ink-dim">
          Topics appear once enriched cards carry
          tags — three or more cards per tag.
        </p>
      </section>
    );
  }

  return (
    <section aria-labelledby="topics-heading">
      <div className="flex items-center gap-3.5 pb-2.5">
        <h2
          id="topics-heading"
          className="scroll-mt-16 shrink-0 type-label text-ink-dimmer"
        >
          Topic mastery
        </h2>

        <span
          className="rule flex-1"
          aria-hidden="true"
        />

        <span
          className="shrink-0 type-label text-ink-dimmer tnum"
          aria-live="polite"
        >
          {pages > 1
            ? `${start + 1}–${start + pageTopics.length} of `
            : ''}

          {topics.length}{' '}
          {topics.length === 1 ? 'topic' : 'topics'}
        </span>
      </div>

      <div
        role="region"
        tabIndex={0}
        aria-label={
          pages > 1
            ? `Topic mastery, page ${currentPage} of ${pages}`
            : 'Topic mastery'
        }
        className="well mt-3 scroll-mt-16 overflow-x-auto px-3.5 focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
      >
        <table className="w-full border-collapse">
          <caption className="sr-only">
            Topic mastery: cards, unseen cards,
            lapse rate, mastered share and mean
            ease per topic
          </caption>

          <thead>
            <tr className="border-b border-border">
              <th
                scope="col"
                className="py-2 pl-2.5 text-left type-label font-normal text-ink-dimmer"
              >
                Topic
              </th>

              <th scope="col" className={HEAD}>
                Cards
              </th>

              <th
                scope="col"
                className={`${HEAD} hidden sm:table-cell`}
              >
                Unseen
              </th>

              <th scope="col" className={HEAD}>
                Lapse
              </th>

              <th scope="col" className={HEAD}>
                Mastered
              </th>

              <th
                scope="col"
                className={`${HEAD} hidden sm:table-cell`}
              >
                Ease
              </th>
            </tr>
          </thead>

          <tbody>
            {pageTopics.map((topic) => {
              const tone = topicTone(topic);

              const href = topic.deck_id
                ? `/dashboard/${topic.deck_id}/study?scope=unmastered_only`
                : null;

              return (
                <tr
                  key={topic.tag}
                  className="border-b border-border last:border-b-0"
                >
                  <th
                    scope="row"
                    className="py-2.5 pr-3 text-left font-normal"
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <span
                        aria-hidden="true"
                        className="h-4 w-[2px] shrink-0 rounded-[1px]"
                        style={{
                          backgroundColor:
                            tone === 'ink'
                              ? 'var(--border-strong)'
                              : TONE_COLOR[tone],
                        }}
                      />

                      {href ? (
                        <Link
                          href={href}
                          className="truncate rounded-[var(--radius-control)] text-sm text-ink underline-offset-[3px] outline-hidden hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
                          title={`Review unmastered ${topic.tag} cards`}
                        >
                          {topic.tag}
                        </Link>
                      ) : (
                        <span className="truncate text-sm text-ink">
                          {topic.tag}
                        </span>
                      )}
                    </span>
                  </th>

                  <td className={`${CELL} text-ink-dim`}>
                    {topic.cards}
                  </td>

                  <td className={`${CELL} hidden text-ink-dim sm:table-cell`}>
                    {topic.unseen}
                  </td>

                  <td
                    className={CELL}
                    style={{
                      color:
                        tone === 'lapsed'
                          ? TONE_COLOR.lapsed
                          : 'var(--ink-dim)',
                    }}
                  >
                    {pct(topic.lapse_rate)}
                  </td>

                  <td
                    className={CELL}
                    style={{
                      color:
                        tone === 'mastered'
                          ? TONE_COLOR.mastered
                          : 'var(--ink-dim)',
                    }}
                  >
                    {pct(topic.mastered_share)}
                  </td>

                  <td className={`${CELL} hidden text-ink-dim sm:table-cell`}>
                    {topic.mean_ease === null
                      ? '—'
                      : topic.mean_ease.toFixed(2)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="mt-4">
        <TopicPagination
          page={currentPage}
          pages={pages}
        />
      </div>
    </section>
  );
}