'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, m, useReducedMotion } from 'framer-motion';
import { useRouter } from 'next/navigation';

import { createDeck } from '@/app/actions/deck';
import { checkCreateDeck } from '@/lib/form-checks';
import { DECK_TAG_OPTIONS } from '@/lib/deck-tags';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { motionTransitions } from '@/lib/motion-configs';
import { OPEN_CREATE_DECK_EVENT, pendingCreateDeckNext } from '@/lib/dashboard-events';
import { opensCreateDeck } from '@/lib/shell-hotkeys';
import { useModalDialog } from '@/lib/use-modal-dialog';
import { toast } from 'sonner';

/**
 * Create a deck (design system §7.8).
 *
 * This used to be a *tile* that flipped between a "quick actions" face and a
 * form, wedged into the lower cell of a `grid-rows-[7fr_5fr]` stats column —
 * five-twelfths of a third of the dashboard for the most important entry point
 * a new user has (defect F-06). It is a real dialog now, opened from a button
 * in the due-now band, and the tile is gone.
 *
 * The `OPEN_CREATE_DECK_EVENT` listener is kept: the onboarding panel lives in
 * a different part of the tree and still asks for this by name.
 */
/** `defaultOpen`: mounted by a trigger (LazyShellDialogs loads this on first use, PERF-13). */
export function CreateDeckModal({ defaultOpen = false }: { defaultOpen?: boolean } = {}) {
  const router = useRouter();
  const [open, setOpen] = useState(defaultOpen);
  const [next, setNext] = useState(pendingCreateDeckNext);
  const [isLoading, setIsLoading] = useState(false);
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [draftTitle, setDraftTitle] = useState('');
  const [accentTag, setAccentTag] = useState('');
  const formRef = useRef<HTMLFormElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const reduced = useReducedMotion();

  const handleClose = useCallback(() => {
    if (!isLoading) setOpen(false);
  }, [isLoading]);

  /*
   * Escape, the Tab trap and focus restore come from the shared hook (§9).
   * Restore has to read `document.activeElement` rather than a trigger ref,
   * because this dialog now has three triggers in different parts of the tree:
   * the due-now band's button, the onboarding panel and the command palette.
   */
  const dialogRef = useModalDialog({
    open,
    onClose: handleClose,
    initialFocus: () => inputRef.current,
  });

  useEffect(() => {
    const handleOpenRequest = () => {
      setNext(pendingCreateDeckNext());
      setOpen(true);
    };
    window.addEventListener(OPEN_CREATE_DECK_EVENT, handleOpenRequest);
    return () => window.removeEventListener(OPEN_CREATE_DECK_EVENT, handleOpenRequest);
  }, []);

  /*
   * ⌘N / Ctrl+N, on every chromed route (sidebar plan §5.7). It lived in
   * CreateDeckPanel, which only Today renders, so the keycap shown beside
   * "New deck" was a lie everywhere else (design system §11 item 7).
   */
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (!opensCreateDeck(event)) return;

      event.preventDefault();
      setNext(null);
      setOpen(true);
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  async function handleSubmit() {
    setFieldError(null);
    const title = draftTitle.trim();

    const parsed = checkCreateDeck({
      title,
      accent_tag: accentTag || undefined,
    });
    if (!parsed.ok) {
      const msg = parsed.fieldErrors.title?.[0];
      setFieldError(msg ?? 'Invalid input');
      return;
    }

    const submittedTitle = title;
    setOpen(false);
    setIsLoading(true);
    try {
      const result = await createDeck(parsed.data);
      if (result?.error) {
        setDraftTitle(submittedTitle);
        setOpen(true);
        toast.error(typeof result.error === 'string' ? result.error : 'Failed to create deck');
      } else {
        formRef.current?.reset();
        setDraftTitle('');
        setAccentTag('');
        setFieldError(null);
        // Opening the new deck is the confirmation; a toast on top said it twice (COPY-05).
        if (result?.deckId) {
          router.push(`/dashboard/${result.deckId}${next === 'pdf' ? '?add=pdf' : ''}`);
        } else {
          toast.success('Deck created');
        }
      }
    } catch (err) {
      setDraftTitle(submittedTitle);
      setOpen(true);
      console.error('[CreateDeckModal] error creating deck:', err);
      toast.error('Unable to create deck right now. Please refresh the page and try again.');
    } finally {
      setIsLoading(false);
    }
  }

  /*
   * No trigger of its own. The shell layout mounts this once for the whole
   * chromed subtree and the buttons that open it live where the user is —
   * which is also what repairs the case this component could not serve before:
   * it used to be rendered inside the due-now band, and the due-now band is not
   * rendered when the account has no decks, so the onboarding panel's "write
   * your own" dispatched its open event at nothing.
   */
  return (
    <>
      <AnimatePresence>
        {open ? (
          <div className="fixed inset-0 z-[var(--z-modal)] flex items-center justify-center">
            {/* The scrim (§7.8) — `--z-overlay`, and the 4px blur that modal
                scrims are the only permitted use of in the product. */}
            <m.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={reduced ? { duration: 0 } : motionTransitions.panel}
              onClick={() => !isLoading && setOpen(false)}
              className="absolute inset-0 z-[var(--z-overlay)] bg-[color-mix(in_srgb,var(--bg)_80%,transparent)] backdrop-blur-[4px]"
            />

            <m.div
              ref={dialogRef}
              role="dialog"
              aria-modal="true"
              aria-labelledby="create-deck-title"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 6 }}
              transition={reduced ? { duration: 0 } : motionTransitions.panel}
              className="panel relative z-[var(--z-modal)] mx-4 w-full max-w-[480px] p-6"
            >
              <p className="type-label text-ink-dimmer">
                New deck
              </p>
              <h2 id="create-deck-title" className="mt-2 text-base font-semibold tracking-[-.015em]">
                {next === 'pdf' ? 'Name it, then choose your PDF' : 'Name it and start adding cards'}
              </h2>

              <form ref={formRef} action={handleSubmit} className="mt-5 space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="inline-deck-title">Deck title</Label>
                  <Input
                    ref={inputRef}
                    id="inline-deck-title"
                    name="title"
                    placeholder="e.g. Automata Theory"
                    required
                    value={draftTitle}
                    aria-invalid={!!fieldError}
                    aria-describedby={fieldError ? 'inline-title-error' : undefined}
                    onChange={(e) => {
                      setDraftTitle(e.target.value);
                      if (fieldError) setFieldError(null);
                    }}
                  />
                  {fieldError && (
                    <p id="inline-title-error" className="text-xs text-destructive" role="alert">
                      {fieldError}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="inline-deck-tag">Subject tag</Label>
                  <select
                    id="inline-deck-tag"
                    value={accentTag}
                    onChange={(event) => setAccentTag(event.target.value)}
                    className="h-[40px] w-full rounded-[var(--radius-md)] border border-[var(--border-control)] bg-surface px-3 text-base sm:text-sm outline-hidden focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
                  >
                    <option value="">None</option>
                    {DECK_TAG_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center justify-end gap-2 pt-1">
                  <Button type="button" variant="ghost" onClick={() => setOpen(false)} disabled={isLoading}>
                    Cancel
                  </Button>
                  <Button type="submit" variant="primary" disabled={isLoading}>
                    {isLoading ? 'Creating…' : 'Create deck'}
                  </Button>
                </div>
              </form>
            </m.div>
          </div>
        ) : null}
      </AnimatePresence>
    </>
  );
}
