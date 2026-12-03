import { describe, expect, it } from 'vitest';

import { pendingCreateDeckNext, requestOpenCreateDeck, requestOpenCreateDeckForPdf } from './dashboard-events';

describe('create-deck requests', () => {
  it('remembers that the deck is for a PDF until a plain request replaces it', () => {
    requestOpenCreateDeckForPdf();
    expect(pendingCreateDeckNext()).toBe('pdf');

    requestOpenCreateDeck();
    expect(pendingCreateDeckNext()).toBeNull();
  });
});
