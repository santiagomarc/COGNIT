
/* Landing feature showcase. Visual previews are illustrative. */

import { Search } from 'lucide-react';
import { RevealOnScroll } from '@/components/motion';
import { Kbd } from '@/components/ui/Kbd';

/* PDF import, card writing and SM-2 scheduling are told once, in How It Works above. */
const features = [
  {
    stat: '4',
    title: 'Grades, on the home row',
    description:
      'Again, hard, good, easy — bound to 1 through 4, with the interval each one buys shown before you commit.',
  },
  {
    stat: '2',
    title: 'Themes, both first-class',
    description:
      'A true-neutral light and dark theme. Colour marks scheduler state, and one burnt orange marks the next step.',
  },
  {
    stat: '⌘K',
    title: 'Keyboard first',
    description:
      'Jump to any deck, start a session or flip a theme without reaching for the mouse.',
  },
];

function FeaturePreview({ index }: { index: number }) {
  if (index === 0) {
    const grades = [
      { key: '1', name: 'Again', time: '1m', color: 'var(--state-lapsed)' },
      { key: '2', name: 'Hard', time: '10m', color: 'var(--state-due)' },
      { key: '3', name: 'Good', time: '4d', color: 'var(--state-mastered)' },
      { key: '4', name: 'Easy', time: '9d', color: 'var(--state-neutral)' },
    ];

    return (
      <div className="grid w-full grid-cols-2 gap-1.5 lg:grid-cols-4">
        {grades.map((grade) => (
          <div
            key={grade.key}
            className="key pointer-events-none min-w-0 !cursor-default"
            style={{ borderTopColor: grade.color }}
          >
            <span className="kk">{grade.key}</span>
            <span className="kn">{grade.name}</span>
            <span className="ki">{grade.time}</span>
          </div>
        ))}
      </div>
    );
  }

  if (index === 1) {
    return (
      <div className="grid w-full max-w-[255px] grid-cols-2 gap-2">
        <div className="rounded-lg border border-[#e4e4e7] bg-[#fbfbfc] p-2.5 text-[#18181b] shadow-sm">
          <p className="text-xs font-semibold">Light</p>
          <div className="mt-3 rounded border border-[#e4e4e7] bg-white p-2">
            <div className="h-1.5 w-3/4 rounded bg-[#d4d4d8]" />
            <div className="mt-1.5 h-1.5 w-1/2 rounded bg-[#e4e4e7]" />
          </div>
        </div>
        <div className="rounded-lg border border-[#3f3f46] bg-[#131316] p-2.5 text-[#fafafa] shadow-sm">
          <p className="text-xs font-semibold">Dark</p>
          <div className="mt-3 rounded border border-[#3f3f46] bg-[#09090b] p-2">
            <div className="h-1.5 w-3/4 rounded bg-[#6f6f79]" />
            <div className="mt-1.5 h-1.5 w-1/2 rounded bg-[#3f3f46]" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-[440px] rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] p-3 shadow-sm">
      <div className="flex items-center gap-2 border-b border-border pb-2.5 text-ink-dim">
        <Search className="size-4 shrink-0" />
        <span className="min-w-0 flex-1 truncate text-xs">
          Search decks or actions…
        </span>
        <Kbd>⌘K</Kbd>
      </div>
      <div className="mt-2 rounded-md bg-[var(--surface-raised)] px-3 py-2 text-xs font-semibold text-ink">
        Start today&apos;s review
      </div>
      <p className="px-3 pt-2 text-xs text-ink-dim">
        Open Automata Theory
      </p>
    </div>
  );
}

export function FeatureGrid() {
  const cardBase =
    'surface group relative flex min-w-0 flex-col overflow-hidden rounded-xl border border-border p-5 transition-[border-color,box-shadow] duration-200 hover:border-[var(--border-strong)] hover:shadow-md sm:p-6';

  return (
    <section className="py-20 sm:py-24">
      <div className="mx-auto max-w-6xl px-6">
        <div className="mb-10 flex flex-col gap-4 lg:mb-12 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-[600px]">
            <p className="type-label text-ink-dimmer">
              Features
            </p>
            <h2 className="mt-3 font-serif type-display-lg leading-[1.08] tracking-[-0.02em] text-balance text-ink">
              Made for the{' '}
              <em className="font-normal">daily review</em>
            </h2>
          </div>
          <p className="max-w-xs leading-relaxed text-ink-dim lg:pb-1">
            Quick to grade, easy to read, no mouse needed.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {features.map((feature, i) => {
            const isWide = i === features.length - 1;
            const span = isWide ? 'sm:col-span-2' : 'lg:min-h-[300px]';

            return (
              <RevealOnScroll
                key={feature.title}
                delay={i * 0.05}
                className={`${cardBase} ${span}`}
              >
                <span className="absolute right-5 top-4 font-mono text-xs font-semibold text-ink-dimmer">
                  {feature.stat}
                </span>

                {isWide ? (
                  <div className="grid gap-5 pt-6 lg:grid-cols-[0.85fr_1.15fr] lg:items-center lg:gap-8">
                    <div>
                      <h3 className="font-serif type-display-sm leading-tight tracking-[-0.02em] text-ink">
                        {feature.title}
                      </h3>
                      <p className="mt-2 max-w-md text-sm leading-relaxed text-ink-dim">
                        {feature.description}
                      </p>
                    </div>
                    <div
                      aria-hidden="true"
                      className="well flex min-h-[145px] items-center justify-center p-3"
                    >
                      <FeaturePreview index={i} />
                    </div>
                  </div>
                ) : (
                  <>
                    <div
                      aria-hidden="true"
                      className="well mb-5 mt-7 flex min-h-[130px] items-center justify-center overflow-hidden p-3"
                    >
                      <FeaturePreview index={i} />
                    </div>
                    <div className="mt-auto">
                      <h3 className="font-serif type-display-sm leading-tight tracking-[-0.02em] text-ink">
                        {feature.title}
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed text-ink-dim">
                        {feature.description}
                      </p>
                    </div>
                  </>
                )}
              </RevealOnScroll>
            );
          })}
        </div>
      </div>
    </section>
  );
}
