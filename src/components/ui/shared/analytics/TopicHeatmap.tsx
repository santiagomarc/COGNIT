'use client';
import Link from 'next/link';
import { topicTone, type TopicMastery } from '@/lib/analytics';
import { useState, useRef } from 'react';
import { Pager } from '@/components/ui/shared/Pager';
import { clampPage, pageCount } from '@/lib/card-pages';

const TONE_COLOR = {
  mastered: 'var(--state-mastered)',
  lapsed: 'var(--state-lapsed)',
  ink: 'var(--ink)',
} as const;

const HEAD = 'py-2 text-center type-label font-normal text-ink-dimmer';
const CELL = 'py-2.5 text-center font-mono type-sm tnum';

const TOPICS_PER_PAGE = 10;

function pct(value: number | null): string {
  return value === null ? '—' : `${Math.round(value * 100)}%`;
}

/**
 * Topic mastery as a real table (plan §5.3, A11Y-06): a screen reader gets
 * column headers for every number, and the headers stay visible on a phone —
 * where Unseen and Ease drop out rather than the meaning of the rest.
 * The row's hue is a state (mastered or lapsing), and only its tick and its
 * one number carry it (§2.2).
 */
export function TopicHeatmap({ topics }: { topics: TopicMastery[] }) {
  const [page, setPage] = useState(1);
const listRef = useRef<HTMLDivElement>(null);

const pages = pageCount(topics.length, TOPICS_PER_PAGE);
const currentPage = clampPage(page, pages);
const start = (currentPage - 1) * TOPICS_PER_PAGE;
const pageTopics = topics.slice(start, start + TOPICS_PER_PAGE);

function goToPage(next: number) {
  setPage(next);
  listRef.current?.focus({ preventScroll: true });
  listRef.current?.scrollIntoView({ block: 'nearest' });
}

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
        <span className="rule flex-1" aria-hidden="true" />
        <span className="shrink-0 type-label text-ink-dimmer tnum">
          0 topics
        </span>
      </div>

      <p className="mt-3 type-sm text-ink-dim">
        Topics appear once enriched cards carry tags — three or more cards per tag.
      </p>
    </section>
  );
}

  return (
  <section aria-labelledby="topics-heading">
    <div className="flex items-center gap-3.5 pb-2.5">
      <h2
        id="topics-heading"
        className="shrink-0 type-label text-ink-dimmer"
      >
        Topic mastery
      </h2>

      <span className="rule flex-1" aria-hidden="true" />

      <span className="shrink-0 type-label text-ink-dimmer tnum">
        {pages > 1
          ? `${start + 1}–${start + pageTopics.length} of `
          : ''}
        {topics.length} {topics.length === 1 ? 'topic' : 'topics'}
      </span>
    </div>

    <div
      ref={listRef}
      role="region"
      tabIndex={-1}
      aria-label={
        pages > 1
          ? `Topic mastery, page ${currentPage} of ${pages}`
          : 'Topic mastery'
      }
      className="well mt-3 scroll-mt-16 overflow-x-auto px-3.5 outline-hidden"
    >
      <table className="w-full border-collapse">
        <caption className="sr-only">Topic mastery: cards, unseen cards, lapse rate, mastered share and mean ease per topic</caption>
        <thead>
          <tr className="border-b border-border">
            <th scope="col" className="py-2 pl-2.5 text-left type-label font-normal text-ink-dimmer">Topic</th>
            <th scope="col" className={HEAD}>Cards</th>
            <th scope="col" className={`${HEAD} hidden sm:table-cell`}>Unseen</th>
            <th scope="col" className={HEAD}>Lapse</th>
            <th scope="col" className={HEAD}>Mastered</th>
            <th scope="col" className={`${HEAD} hidden sm:table-cell`}>Ease</th>
          </tr>
        </thead>
        <tbody>
          {pageTopics.map((topic) => {
            const tone = topicTone(topic);
            const href = topic.deck_id ? `/dashboard/${topic.deck_id}/study?scope=unmastered_only` : null;
            return (
              <tr key={topic.tag} className="border-b border-border last:border-b-0">
                <th scope="row" className="py-2.5 pr-3 text-left font-normal">
                  <span className="flex min-w-0 items-center gap-2">
                    <span
                      aria-hidden="true"
                      className="h-4 w-[2px] shrink-0 rounded-[1px]"
                      style={{ backgroundColor: tone === 'ink' ? 'var(--border-strong)' : TONE_COLOR[tone] }}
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
                      <span className="truncate text-sm text-ink">{topic.tag}</span>
                    )}
                  </span>
                </th>
                <td className={`${CELL} text-ink-dim`}>{topic.cards}</td>
                <td className={`${CELL} hidden text-ink-dim sm:table-cell`}>{topic.unseen}</td>
                <td className={CELL} style={{ color: tone === 'lapsed' ? TONE_COLOR.lapsed : 'var(--ink-dim)' }}>{pct(topic.lapse_rate)}</td>
                <td className={CELL} style={{ color: tone === 'mastered' ? TONE_COLOR.mastered : 'var(--ink-dim)' }}>{pct(topic.mastered_share)}</td>
                <td className={`${CELL} hidden text-ink-dim sm:table-cell`}>{topic.mean_ease === null ? '—' : topic.mean_ease.toFixed(2)}</td>
              </tr>
            );
          })}
                </tbody>
      </table>
    </div>

    <div className="mt-4">
      <Pager
        label="Topic mastery pages"
        page={currentPage}
        pages={pages}
        onPageChange={goToPage}
      />
    </div>
  </section>
);
}