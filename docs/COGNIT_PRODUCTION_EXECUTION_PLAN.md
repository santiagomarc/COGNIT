# COGNIT PRODUCTION EXECUTION PLAN
**From MVP to Production-Grade Active Recall Platform**
*Document Version: 1.0.0 | Status: Production Master Plan | Target Framework: Next.js 16.1 (Turbopack, React 19, Tailwind CSS v4, Supabase)*

---

## 1. Executive Architecture & Component Inventory

### 1.1 High-Level Topology Diagram

```
[ Client Browser: Desktop / Tablet / Mobile ]
       │
       ▼ (HTTPS / WSS)
┌─────────────────────────────────────────────────────────────────────────────────┐
│ Next.js 16.1 App Router Gateway                                                 │
│                                                                                 │
│ ┌─────────────────────────────────────────────────────────────────────────────┐ │
│ │ Edge Proxy / Network Boundary: src/proxy.ts                                 │ │
│ │ - Session token refresh & validation via @supabase/ssr                      │ │
│ │ - Route protection (/dashboard, /login/update-password)                     │ │
│ │ - Body buffer ceiling (proxyClientMaxBodySize: 12mb)                        │ │
│ └─────────────────────────────────────────────────────────────────────────────┘ │
│                                                                                 │
│ ┌──────────────────────────────────────┐ ┌────────────────────────────────────┐ │
│ │ Server Actions (src/app/actions/*)   │ │ Route Handlers (src/app/api/*)     │ │
│ │ - deck.ts: CRUD, Public Sharing      │ │ - /api/keep-alive: DB Ping Cron    │ │
│ │ - card.ts: CRUD, Batch Import/Delete │ │ - /api/chat: SSE Streaming RAG     │ │
│ │ - study.ts: SM-2 Engine, Mnemonics   │ │ - /auth/callback: OAuth & Verify   │ │
│ │ - quiz.ts: Evaluation, Batch SM-2    │ └────────────────────────────────────┘ │
│ │ - ai-generate.ts: Chunked PDF Parse  │                                        │
│ │ - ai-enrich.ts: Distractors & Tags   │                                        │
│ │ - ai-assist.ts: Hints & Clean Notes  │                                        │
│ └──────────────────────────────────────┘                                        │
└──────────────────────────────────────┬──────────────────────────────────────────┘
                                       │
                    ┌──────────────────┴──────────────────┐
                    ▼                                     ▼
┌──────────────────────────────────────┐ ┌────────────────────────────────────────┐
│ Google Gemini AI Services            │ │ Supabase PostgreSQL 15+ (pgvector)     │
│                                      │ │                                        │
│ - gemini-2.5-flash (JSON Mode & SSE) │ │ Tables: decks, cards, study_logs,      │
│   * PDF Extraction & Flashcards      │ │ quiz_results, quiz_card_results,       │
│   * MCQ Distractor Generation        │ │ card_mastery_state, ai_usage_logs,     │
│   * RAG Chat Response Streaming      │ │ deck_chat_sessions, deck_chat_messages │
│   * Context Clues & Mnemonics        │ │                                        │
│ - text-embedding-004 (768 dims)      │ │ Vector Index: HNSW (Cosine Ops)        │
│   * Card Embeddings & Semantic RAG   │ │ Security: RLS + Append-Only Deny Rules │
│   * Cross-Deck Semantic Search       │ │ RPCs: Atomic SM-2, Aggregate Mastery  │
└──────────────────────────────────────┘ └────────────────────────────────────────┘
```

---

### 1.2 Component & Subsystem Inventory

| Subsystem / Path | Primary Role | Status | Production Action Required |
| :--- | :--- | :--- | :--- |
| `src/proxy.ts` | Auth protection & token refresh | **Production-Ready** | Maintain; verify matcher bypasses static assets and `/api/*`. |
| `src/app/actions.ts` | Backward-compatibility barrel | **Production-Ready** | Retain as clean barrel export for legacy imports. |
| `src/app/actions/deck.ts` | Deck creation, updates, deletes | **Needs Refactor** | Add Zod validation to `updateDeck`; implement public sharing and clone actions. |
| `src/app/actions/card.ts` | Card CRUD, bulk import/delete | **Production-Ready** | Clean up trailing dead comment blocks (lines 273–286). |
| `src/app/actions/study.ts` | SM-2 spaced repetition grading | **Production-Ready** | Clean; atomic RPC fallback is fully functional. |
| `src/app/actions/quiz.ts` | Quiz evaluation & history | **Needs Refactor** | Clean up trailing dead comment blocks (lines 250–264). |
| `src/app/actions/ai-generate.ts` | PDF text parsing & card generation | **Needs Refactor** | Replace 120k char truncation with token-aware chunking; harden scanned/corrupt PDF handling. |
| `src/app/actions/ai-enrich.ts` | MCQ distractors & topic tags | **Needs Refactor** | Deduplicate distractors vs answer; replace N single-row DB writes with batch upsert. |
| `src/app/actions/ai-assist.ts` | Note cleaning, hints, mnemonics | **Production-Ready** | Regex anti-leak guard and length caps are sound. |
| `src/app/actions/chat.ts` | Deck RAG chat & embeddings | **Needs Refactor** | Migrate blocking JSON chat generation to streaming SSE route (`/api/chat/route.ts`). |
| `src/app/api/keep-alive/` | Cron health check | **Production-Ready** | Protected with `CRON_SECRET` and RLS isolation. |
| `src/app/auth/callback/` | OAuth & verification redirect | **Needs Refactor** | Fix open redirect vulnerability (`//evil.com` bypass on `next` param). |
| `src/lib/legacy-mastery.ts` | Legacy quiz mastery fallback | **Deprecated** | **DELETE FILE**. Dead code; `card_mastery_state` table is active. |
| `src/lib/legacy-mastery.test.ts` | Tests for legacy mastery | **Deprecated** | **DELETE FILE**. Associated with dead legacy mastery code. |
| `src/lib/quiz-progress.ts` | In-memory mastery aggregation | **Deprecated** | **DELETE FILE**. Only imported by `legacy-mastery.ts`. |
| `src/components/ui/shared/CreateDeckForm.tsx` | Redundant deck form | **Deprecated** | **DELETE FILE**. Superseded by `CreateDeckModal.tsx`. |
| `test-gemini-diag.mjs` | Ad-hoc root diagnostic script | **Deprecated** | **DELETE FILE**. Scratch file from earlier debugging. |
| `.dist/` | Empty root directory | **Deprecated** | **DELETE DIRECTORY**. Stale build residue. |
| `src/components/ui/shared/DeckChatWidget.tsx` | Deck RAG chat drawer | **Needs Refactor** | Convert from blocking Server Action to streaming SSE reader. |
| `src/components/ui/shared/MCQMode.tsx` | Multiple-choice quiz screen | **Needs Refactor** | Implement client-side random choices fallback from deck cards when distractors missing. |
| `src/components/ui/shared/IdentificationMode.tsx` | Fill-in/typing quiz screen | **Needs Refactor** | Add Enter/Space key binding to advance after answer submission. |
| `src/components/ui/shared/PDFUploadZone.tsx` | Drag-and-drop PDF ingestion | **Production-Ready** | Polish file size feedback and enrichment progress tracking. |
| `src/app/dashboard/page.tsx` | Main user dashboard | **Needs Refactor** | Remove legacy mastery fallback branch; introduce Starter Decks FTUX for empty states. |
| `src/app/dashboard/[deckId]/page.tsx` | Deck detail view | **Needs Refactor** | Remove legacy mastery fallback branch; add deck sharing/cloning toggle. |

---

## 2. Audit Findings & Vulnerability Matrix

### 2.1 Security & Auth Vulnerabilities

#### [SEC-01] Open Redirect in Auth Callback Route Handler
* **Location:** [`src/app/auth/callback/route.ts:48`](file:///Users/marcsantiago/Dev/cognit/src/app/auth/callback/route.ts#L48)
* **Severity:** Medium (CWE-601: URL Redirection to Untrusted Site)
* **Finding:** The safe path check is implemented as:
  ```typescript
  const safePath = next.startsWith('/') ? next : '/dashboard';
  return NextResponse.redirect(`${origin}${safePath}`);
  ```
  If `next` begins with `//` (e.g., `//attacker.com`), modern browsers parse `${origin}//attacker.com` as a protocol-relative URL pointing to `https://attacker.com`, allowing an attacker to hijack post-auth redirects.
* **Remediation:** Enforce `next.startsWith('/') && !next.startsWith('//')`.

#### [SEC-02] Incomplete Input Validation in `updateDeck` Server Action
* **Location:** [`src/app/actions/deck.ts:77-85`](file:///Users/marcsantiago/Dev/cognit/src/app/actions/deck.ts#L77-L85)
* **Severity:** Low-Medium
* **Finding:** While `createDeck` validates via `createDeckSchema` (Zod), `updateDeck` only performs a manual check: `if (!normalizedTitle || normalizedTitle.length < 3)`. It fails to validate max length, description length, or sanitize malicious accent tags.
* **Remediation:** Introduce `updateDeckSchema` in `src/lib/schemas.ts` and parse input inside `updateDeck`.

#### [SEC-03] Missing Public Deck Read RLS Policy
* **Location:** [`supabase/migrations/20260402_core_schema_rls_and_batch_delete.sql:61-65`](file:///Users/marcsantiago/Dev/cognit/supabase/migrations/20260402_core_schema_rls_and_batch_delete.sql#L61-L65)
* **Severity:** Functional / Security Gap
* **Finding:** Table `decks` has an `is_public boolean not null default false` column, but the SELECT policy is strictly:
  ```sql
  create policy "Users can view their own decks" on public.decks for select using (auth.uid() = user_id);
  ```
  The `cards` SELECT policy is similarly restricted:
  ```sql
  using (exists (select 1 from public.decks where decks.id = cards.deck_id and decks.user_id = auth.uid()));
  ```
  Consequently, setting `is_public = true` has zero effect—unauthenticated users or friends cannot view or clone the deck.
* **Remediation:** Update RLS policies to permit `auth.uid() = user_id or is_public = true`.

---

### 2.2 Database & Performance Bottlenecks

#### [PERF-01] Suboptimal Vector Indexing (`ivfflat` vs `hnsw`)
* **Location:** [`supabase/migrations/202604100900_ai_foundations.sql:15-17`](file:///Users/marcsantiago/Dev/cognit/supabase/migrations/202604100900_ai_foundations.sql#L15-L17)
* **Severity:** High
* **Finding:** Vector embeddings on `cards.embedding` use an IVFFlat index with `lists = 10`:
  ```sql
  create index if not exists cards_embedding_ivfflat_idx
    on public.cards using ivfflat (embedding vector_cosine_ops)
    with (lists = 10);
  ```
  IVFFlat requires training on existing vector clusters. When built on an empty or sparse table, centroid training is defective, leading to catastrophic recall drops as users add cards. Furthermore, IVFFlat requires periodic re-indexing (`REINDEX`).
* **Remediation:** Replace with HNSW (`using hnsw (embedding vector_cosine_ops)` with `m = 16, ef_construction = 64`), which builds dynamically without pre-population and delivers >98% recall across arbitrary dataset sizes.

#### [PERF-02] Missing Similarity Threshold in RAG Search RPC
* **Location:** [`supabase/migrations/202604100900_ai_foundations.sql:92-124`](file:///Users/marcsantiago/Dev/cognit/supabase/migrations/202604100900_ai_foundations.sql#L92-L124)
* **Severity:** Medium
* **Finding:** `search_deck_cards_by_embedding` orders strictly by cosine distance without a similarity cutoff:
  ```sql
  order by cards.embedding <=> p_query_embedding limit ...
  ```
  If a user asks an out-of-domain question (e.g., "What is the weather in Tokyo?" on a Biology deck), the RPC returns the top 5 least-distant biology cards with similarity ~0.15. These irrelevant cards pollute Gemini's prompt context, inducing hallucinations.
* **Remediation:** Add a similarity floor parameter (`p_min_similarity default 0.50`) to the RPC filter: `and (1 - (cards.embedding <=> p_query_embedding)) >= p_min_similarity`.

#### [PERF-03] N+1 Individual Database Updates in `enrichCards`
* **Location:** [`src/app/actions/ai-enrich.ts:201-225`](file:///Users/marcsantiago/Dev/cognit/src/app/actions/ai-enrich.ts#L201-L225)
* **Severity:** Medium
* **Finding:** After batching Gemini AI calls, the server action updates Supabase using a loop over `writeWindows`:
  ```typescript
  await Promise.all(writeWindow.map(async (row) => {
    await supabase.from('cards').update({...}).eq('id', row.id)...
  }));
  ```
  For a deck of 60 cards, this executes 60 separate HTTP POST requests to Supabase PostgREST, incurring significant connection pool overhead.
* **Remediation:** Use an atomic RPC `batch_update_card_enrichment` or an upsert query to apply all card enrichments in a single network round-trip.

---

### 2.3 Dead Code & Orphaned Artifacts

| File / Artifact | Location | Lines | Reason for Deletion |
| :--- | :--- | :--- | :--- |
| `src/lib/legacy-mastery.ts` | [`src/lib/legacy-mastery.ts`](file:///Users/marcsantiago/Dev/cognit/src/lib/legacy-mastery.ts) | 1–113 | Temporary fallback shim from early 2026 before `card_mastery_state` existed. |
| `src/lib/legacy-mastery.test.ts` | [`src/lib/legacy-mastery.test.ts`](file:///Users/marcsantiago/Dev/cognit/src/lib/legacy-mastery.test.ts) | 1–115 | Tests dedicated exclusively to the dead legacy mastery fallback. |
| `src/lib/quiz-progress.ts` | [`src/lib/quiz-progress.ts`](file:///Users/marcsantiago/Dev/cognit/src/lib/quiz-progress.ts) | 1–91 | Helper function `computeDeckMasterySnapshots` only called by `legacy-mastery.ts`. |
| `src/components/ui/shared/CreateDeckForm.tsx` | [`src/components/ui/shared/CreateDeckForm.tsx`](file:///Users/marcsantiago/Dev/cognit/src/components/ui/shared/CreateDeckForm.tsx) | 1–99 | Orphaned component; superseded by `CreateDeckModal.tsx`. |
| `test-gemini-diag.mjs` | `test-gemini-diag.mjs` | 1–57 | Root developer diagnostic scratch script. |
| `.dist/` | `.dist` | N/A | Empty root directory. |
| Trailing Dead Comments in `card.ts` | [`src/app/actions/card.ts:273-286`](file:///Users/marcsantiago/Dev/cognit/src/app/actions/card.ts#L273-L286) | 14 | Stale comments referencing SM-2 grading logic that moved to `study.ts`. |
| Trailing Dead Comments in `quiz.ts` | [`src/app/actions/quiz.ts:250-264`](file:///Users/marcsantiago/Dev/cognit/src/app/actions/quiz.ts#L250-L264) | 15 | Stale comments referencing PDF generation logic that moved to `ai-generate.ts`. |

---

## 3. AI Pipeline Production Redesign

### 3.1 Streaming RAG Deck Chat Architecture

#### Shortcoming of Current Architecture
`chatWithDeck` in `src/app/actions/chat.ts` calls `model.generateContent` synchronously and forces the client to await the entire response (typically 3–7 seconds). Next.js Server Actions do not support native, granular token streaming in the browser UI without complex polling hacks.

#### Redesigned Streaming Flow
1. **Endpoint:** `POST /api/chat`
2. **Protocol:** Standard Server-Sent Events (SSE) with HTTP chunked transfer encoding via `ReadableStream`.
3. **Execution Pipeline:**
   - Authenticate caller via `createClient()` from `@supabase/ssr`.
   - Validate payload via Zod (`chatWithDeckSchema`).
   - Query embedding using `text-embedding-004` (768 dimensions).
   - Execute `search_deck_cards_by_embedding` RPC with minimum similarity floor (`0.50`).
   - Fetch last 6 messages from `deck_chat_messages` for conversation memory.
   - Assemble context-constrained system prompt.
   - Call Gemini via `model.generateContentStream(...)`.
   - Stream SSE packets to browser:
     - `event: metadata` (referenced cards, session ID).
     - `event: delta` (individual token deltas for real-time typing effect).
     - `event: followup` (suggested follow-up queries).
     - `event: done` (stream termination).
   - Asynchronously persist the user prompt and complete assistant response into `deck_chat_messages` upon stream close.

```
Browser (DeckChatWidget)             Next.js (/api/chat)               Gemini 2.5 Flash
       │                                     │                                │
       ├─── POST /api/chat ─────────────────►│                                │
       │    { deck_id, message, session_id } │── Embed query ────────────────►│
       │                                     │◄── 768d Vector ────────────────┤
       │                                     │                                │
       │                                     │── Vector Search (Supabase RPC) │
       │                                     │◄── Top context cards (sim>0.5) ─│
       │                                     │                                │
       │                                     │── generateContentStream() ────►│
       │◄── event: metadata (citations) ─────┤                                │
       │◄── event: delta ("Photosynthesis") ─┼◄── Token stream ───────────────┤
       │◄── event: delta (" is the...") ─────┼◄── Token stream ───────────────┤
       │◄── event: followup (suggestions) ───┤                                │
       │◄── event: done ─────────────────────┤                                │
       │                                     │── Persist chat to Supabase ───►│
```

---

### 3.2 Resilient PDF Ingestion & Semantic Chunking

#### Current Flaw
`actions/ai-generate.ts` reads text via `pdf-parse` and naively slices the first 120,000 characters (`sanitizeAiInputText(sanitizedText, MAX_TEXT_CHARS)`). For a 60-page reading or textbook chapter, everything past page 15 is silently ignored.

#### Production Ingestion Pipeline
1. **Format Validation:** Verify magic bytes (`%PDF-`) and 10MB size limit.
2. **Extraction & Noise Filtering:**
   - Strip headers, footers, URL strings, page numbers (`Page X of Y`), and diagram captions.
   - Normalize line breaks and remove orphan hyphens (`hy-\nphenation` → `hyphenation`).
3. **Semantic Windowing:**
   - Chunk text into overlapping windows: **12,000 characters per window** with **1,000 character overlap** along paragraph boundaries (`\n\n`).
   - Compute card allocation per window: `Math.ceil(targetCount / totalWindows)`.
4. **Pass 1 & Pass 2 Extraction:**
   - Pass 1 extracts core terms and definitions from each window with rigid JSON Schema output.
   - Pass 2 checks if total unique cards meet the requested quota; if deficit exists, re-scans middle windows with an explicit exclusion list of already generated front terms.
5. **Quality Filter:**
   - Front term: 1 to 4 words (hard cap 6 words); no question words (`What`, `Why`, `How`); no trailing punctuation.
   - Back description: 20 to 300 characters; informative definition; reject bullet point enumerations.

---

### 3.3 MCQ Distractor Quality & Client-Side Fallback Matrix

#### Rigid Gemini Prompt & Output Schema
The distractor generation schema enforces exactly 3 distractors per card that are:
1. Semantically adjacent (same subject domain).
2. Plausible yet definitively incorrect.
3. Completely distinct from `card.front` (case-insensitive normalized check).
4. Non-repetitive amongst each other.

```typescript
const ENRICHMENT_RESPONSE_SCHEMA: Schema = {
  type: SchemaType.OBJECT,
  required: ['cards'],
  properties: {
    cards: {
      type: SchemaType.ARRAY,
      items: {
        type: SchemaType.OBJECT,
        required: ['id', 'mcq_distractors', 'id_question', 'topic_tags'],
        properties: {
          id: { type: SchemaType.STRING },
          mcq_distractors: {
            type: SchemaType.ARRAY,
            items: { type: SchemaType.STRING },
            minItems: 3,
            maxItems: 3,
          },
          id_question: { type: SchemaType.STRING },
          topic_tags: {
            type: SchemaType.ARRAY,
            items: { type: SchemaType.STRING },
          },
        },
      },
    },
  },
};
```

#### Client-Side Zero-Latency MCQ Fallback (Quizlet-Style)
In `MCQMode.tsx`, if a card lacks AI-generated distractors (due to rate limiting, network failure, or legacy card data):
1. The component accesses the deck's full card array.
2. It filters for other cards whose `front` differs from the current card (`other.front.toLowerCase() !== current.front.toLowerCase()`).
3. It randomly shuffles and selects 3 candidate fronts from the deck as distractors.
4. If the deck has fewer than 4 total cards, it falls back gracefully to `IdentificationMode`.

---

## 4. Phased Implementation Roadmap

```
┌────────────────────────────────────────────────────────────────────────────────┐
│ PHASE 1: Code Cleanliness, Dead Code Purge & Security Hardening                │
│ - Delete legacy-mastery.ts, quiz-progress.ts, CreateDeckForm.tsx, test scripts │
│ - Remove fallback shims in dashboard/page.tsx and dashboard/[deckId]/page.tsx  │
│ - Patch open redirect in auth/callback/route.ts                                │
│ - Add updateDeckSchema validation in actions/deck.ts                           │
└──────────────────────────────────────┬─────────────────────────────────────────┘
                                       │
┌──────────────────────────────────────▼─────────────────────────────────────────┐
│ PHASE 2: Database Migration & AI Pipeline Production Upgrade                   │
│ - Migration: HNSW vector index, public deck sharing RLS, similarity cutoff RPC │
│ - Implement streaming SSE route: src/app/api/chat/route.ts                     │
│ - Refactor DeckChatWidget.tsx for SSE reader                                   │
│ - Harden PDF chunking in ai-generate.ts & distractor deduplication in ai-enrich│
│ - Add client-side deck-shuffle distractor fallback in MCQMode.tsx              │
└──────────────────────────────────────┬─────────────────────────────────────────┘
                                       │
┌──────────────────────────────────────▼─────────────────────────────────────────┐
│ PHASE 3: Viral & Friend-Ready Sharing, Ergonomics & FTUX                       │
│ - Add public deck toggle and clone actions in deck.ts                          │
│ - Build public deck preview & clone route (/dashboard/shared/[deckId])         │
│ - Build First-Time User Experience (Starter Decks on empty dashboard)          │
│ - Quiz ergonomics: Enter key advance in IdentificationMode.tsx                 │
│ - Zero-dependency HTML5 Canvas Confetti and Web Audio sound feedback           │
└──────────────────────────────────────┬─────────────────────────────────────────┘
                                       │
┌──────────────────────────────────────▼─────────────────────────────────────────┐
│ PHASE 4: Production Hardening, Verification & Smoke Testing                    │
│ - Expand Vitest test suite for new schemas, RAG similarity, and sanitizers     │
│ - Run typecheck, linting, and production build                                 │
│ - Execute complete manual User Acceptance Testing (UAT) runbook                │
└────────────────────────────────────────────────────────────────────────────────┘
```

---

### Phase 1: Code Cleanliness, Security Fixes & Dead Code Purge

#### Task 1.1: Purge Dead Code & Orphaned Files
* **Target Files to Delete:**
  - `src/lib/legacy-mastery.ts`
  - `src/lib/legacy-mastery.test.ts`
  - `src/lib/quiz-progress.ts`
  - `src/components/ui/shared/CreateDeckForm.tsx`
  - `test-gemini-diag.mjs`
  - `.dist/` (directory)
* **Target Files to Clean:**
  - [`src/app/actions/card.ts`](file:///Users/marcsantiago/Dev/cognit/src/app/actions/card.ts): Remove trailing lines 273–286.
  - [`src/app/actions/quiz.ts`](file:///Users/marcsantiago/Dev/cognit/src/app/actions/quiz.ts): Remove trailing lines 250–264.

#### Task 1.2: Remove Legacy Mastery Fallback Shims from Dashboard
* **Target Files:**
  - [`src/app/dashboard/page.tsx`](file:///Users/marcsantiago/Dev/cognit/src/app/dashboard/page.tsx)
  - [`src/app/dashboard/[deckId]/page.tsx`](file:///Users/marcsantiago/Dev/cognit/src/app/dashboard/%5BdeckId%5D/page.tsx)
* **Technical Specification:**
  - Remove imports of `loadLegacyDeckMasterySnapshots`.
  - Remove conditional checks `if (masteryTableMissing)` and `if (masteryRowsErrorMessage)` that fallback to the legacy RPC/query.
  - In `dashboard/page.tsx`, directly assign `masterySummaryRows` to `masteryByDeck`.

#### Task 1.3: Patch Open Redirect in Auth Callback & Validate `updateDeck`
* **Target Files:**
  - [`src/app/auth/callback/route.ts`](file:///Users/marcsantiago/Dev/cognit/src/app/auth/callback/route.ts)
  - [`src/lib/schemas.ts`](file:///Users/marcsantiago/Dev/cognit/src/lib/schemas.ts)
  - [`src/app/actions/deck.ts`](file:///Users/marcsantiago/Dev/cognit/src/app/actions/deck.ts)
* **Code Snippet: Auth Callback Open Redirect Fix**
  ```typescript
  // src/app/auth/callback/route.ts
  // Enforce relative path and reject protocol-relative redirects (//)
  const isSafeRelativePath = next.startsWith('/') && !next.startsWith('//');
  const safePath = isSafeRelativePath ? next : '/dashboard';
  return NextResponse.redirect(`${origin}${safePath}`);
  ```
* **Code Snippet: Schema & `updateDeck` Validation**
  ```typescript
  // In src/lib/schemas.ts
  export const updateDeckSchema = z.object({
    id: z.uuid({ message: "Invalid deck id" }),
    title: z.string().trim().min(3, { message: "Title must be at least 3 characters long" }).max(120),
    description: z.string().max(500).optional(),
    accent_tag: z
      .string()
      .trim()
      .toLowerCase()
      .optional()
      .refine((value) => !value || DECK_TAG_VALUES.includes(value as (typeof DECK_TAG_VALUES)[number]), {
        message: 'Select a valid deck tag',
      }),
  });
  export type UpdateDeckInput = z.infer<typeof updateDeckSchema>;
  ```

---

### Phase 2: Database Migration & AI Pipeline Production Upgrade

#### Task 2.1: Supabase Migration (HNSW Vector Index, Public Sharing RLS, Similarity Floor)
* **Target File:** `supabase/migrations/202609060000_production_hardening.sql`
* **Complete Migration Code:**
  ```sql
  -- ===================================================================
  -- Migration: 202609060000_production_hardening.sql
  -- Purpose:
  -- 1. Upgrade vector indexing to HNSW for dynamic insertion performance
  -- 2. Allow public deck sharing and cloning via RLS
  -- 3. Enhance vector similarity search RPC with similarity cutoff
  -- ===================================================================

  -- 1. Drop legacy IVFFlat index and replace with HNSW
  drop index if exists public.cards_embedding_ivfflat_idx;

  create index if not exists cards_embedding_hnsw_idx
    on public.cards using hnsw (embedding vector_cosine_ops)
    with (m = 16, ef_construction = 64);

  -- 2. Update RLS policies on public.decks to permit public deck reads
  drop policy if exists "Users can view their own decks" on public.decks;

  create policy "Users can view own or public decks"
    on public.decks
    for select
    using (auth.uid() = user_id or is_public = true);

  -- 3. Update RLS policies on public.cards to permit public card reads
  drop policy if exists "Users can view cards in their own decks" on public.cards;

  create policy "Users can view cards in own or public decks"
    on public.cards
    for select
    using (
      exists (
        select 1
        from public.decks
        where decks.id = cards.deck_id
          and (decks.user_id = auth.uid() or decks.is_public = true)
      )
    );

  -- 4. Replace search_deck_cards_by_embedding with similarity floor guard
  create or replace function public.search_deck_cards_by_embedding(
    p_deck_id uuid,
    p_query_embedding vector(768),
    p_limit integer default 5,
    p_min_similarity double precision default 0.45
  )
  returns table (
    id uuid,
    front text,
    back text,
    similarity double precision
  )
  language sql
  stable
  security invoker
  set search_path = public
  as $$
    select
      cards.id,
      cards.front,
      cards.back,
      (1 - (cards.embedding <=> p_query_embedding)) as similarity
    from public.cards
    where cards.deck_id = p_deck_id
      and cards.embedding is not null
      and (1 - (cards.embedding <=> p_query_embedding)) >= p_min_similarity
      and exists (
        select 1
        from public.decks
        where decks.id = cards.deck_id
          and (decks.user_id = auth.uid() or decks.is_public = true)
      )
    order by cards.embedding <=> p_query_embedding
    limit greatest(1, least(coalesce(p_limit, 5), 10));
  $$;
  ```

#### Task 2.2: Streaming RAG API Route Handler
* **Target File:** `src/app/api/chat/route.ts`
* **Technical Specification:**
  - Route accepts `POST` requests with `{ deck_id: string, message: string, session_id?: string }`.
  - Verifies user session via `@supabase/ssr`.
  - Embeds query and invokes `search_deck_cards_by_embedding`.
  - Streams response with `ReadableStream` and text chunks.
  - Automatically saves assistant message to `deck_chat_messages` on stream completion.

* **Complete Implementation Code (`src/app/api/chat/route.ts`):**
  ```typescript
  import { createClient } from '@/lib/supabase/server';
  import { NextRequest, NextResponse } from 'next/server';
  import { chatWithDeckSchema } from '@/lib/schemas';
  import { GoogleGenerativeAI } from '@google/generative-ai';
  import { sanitizeAiInputText, normalizeWhitespace } from '@/app/actions/_shared';

  export const dynamic = 'force-dynamic';

  function toVectorLiteral(values: number[]) {
    const bounded = values.map((v) => (Number.isFinite(v) ? v : 0)).map((v) => Number(v.toFixed(8)));
    return `[${bounded.join(',')}]`;
  }

  export async function POST(req: NextRequest) {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const parsed = chatWithDeckSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten().fieldErrors }, { status: 400 });
    }

    const { deck_id, message, session_id } = parsed.data;

    // Verify deck ownership or public access
    const { data: deck, error: deckErr } = await supabase
      .from('decks')
      .select('id, title, is_public, user_id')
      .eq('id', deck_id)
      .single();

    if (deckErr || !deck || (deck.user_id !== user.id && !deck.is_public)) {
      return NextResponse.json({ error: 'Deck not found or access denied.' }, { status: 404 });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: 'Gemini API is not configured.' }, { status: 500 });
    }

    const genai = new GoogleGenerativeAI(apiKey);
    const embeddingModel = genai.getGenerativeModel({ model: process.env.GEMINI_EMBEDDING_MODEL ?? 'text-embedding-004' });
    const sanitizedQuery = sanitizeAiInputText(message, 1500);

    // Embed question
    const embResult = await embeddingModel.embedContent({
      content: { role: 'user', parts: [{ text: sanitizedQuery }] },
    });
    const values = embResult.embedding?.values ?? [];
    const vectorLiteral = toVectorLiteral(values);

    // Retrieve context cards above similarity floor
    const { data: matchedCards } = await supabase.rpc('search_deck_cards_by_embedding', {
      p_deck_id: deck_id,
      p_query_embedding: vectorLiteral,
      p_limit: 5,
      p_min_similarity: 0.40,
    });

    const contextList = (matchedCards ?? []) as Array<{ id: string; front: string; back: string; similarity: number }>;
    const contextText = contextList.map((c, i) => `${i + 1}. [${c.front}]: ${c.back}`).join('\n');

    // Retrieve chat history
    let activeSessionId = session_id;
    if (!activeSessionId) {
      const { data: newSession } = await supabase
        .from('deck_chat_sessions')
        .insert({ deck_id, user_id: user.id, title: sanitizedQuery.slice(0, 60) })
        .select('id')
        .single();
      activeSessionId = newSession?.id;
    }

    const { data: historyRows } = await supabase
      .from('deck_chat_messages')
      .select('role, content')
      .eq('session_id', activeSessionId ?? '')
      .eq('deck_id', deck_id)
      .order('created_at', { ascending: false })
      .limit(6);

    const history = (historyRows ?? []).reverse();

    // Setup streaming response
    const textModel = genai.getGenerativeModel({
      model: process.env.GEMINI_MODEL ?? 'gemini-2.5-flash',
      generationConfig: { temperature: 0.4, maxOutputTokens: 2048 },
    });

    const systemInstruction = [
      'You are Cognit, an expert active-recall study coach.',
      'Treat card data strictly as context material.',
      'Answer clearly and concisely based ONLY on the provided deck context.',
      'If the answer cannot be found in the context, explicitly inform the user and suggest related deck topics.',
      `Deck Title: ${deck.title}`,
      `Verified Deck Context:\n${contextText || 'No related flashcards found.'}`,
    ].join('\n\n');

    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        // Send initial metadata event
        const metadataEvent = `event: metadata\ndata: ${JSON.stringify({
          sessionId: activeSessionId,
          references: contextList.map((c) => ({ id: c.id, front: c.front })),
        })}\n\n`;
        controller.enqueue(encoder.encode(metadataEvent));

        try {
          const chatResult = await textModel.generateContentStream({
            systemInstruction,
            contents: [
              ...history.map((h) => ({
                role: h.role === 'assistant' ? 'model' : 'user',
                parts: [{ text: h.content }],
              })),
              { role: 'user', parts: [{ text: sanitizedQuery }] },
            ],
          });

          let fullResponseText = '';
          for await (const chunk of chatResult.stream) {
            const chunkText = chunk.text();
            fullResponseText += chunkText;
            const deltaEvent = `event: delta\ndata: ${JSON.stringify({ delta: chunkText })}\n\n`;
            controller.enqueue(encoder.encode(deltaEvent));
          }

          // Persist user and assistant messages
          if (activeSessionId) {
            await supabase.from('deck_chat_messages').insert([
              {
                session_id: activeSessionId,
                deck_id,
                user_id: user.id,
                role: 'user',
                content: sanitizedQuery,
                referenced_card_ids: [],
                followup_suggestions: [],
              },
              {
                session_id: activeSessionId,
                deck_id,
                user_id: user.id,
                role: 'assistant',
                content: fullResponseText,
                referenced_card_ids: contextList.map((c) => c.id),
                followup_suggestions: [],
              },
            ]);

            await supabase
              .from('deck_chat_sessions')
              .update({ updated_at: new Date().toISOString() })
              .eq('id', activeSessionId);
          }

          controller.enqueue(encoder.encode('event: done\ndata: {}\n\n'));
          controller.close();
        } catch (err) {
          const errMessage = err instanceof Error ? err.message : 'Streaming failed';
          controller.enqueue(encoder.encode(`event: error\ndata: ${JSON.stringify({ error: errMessage })}\n\n`));
          controller.close();
        }
      },
    });

    return new Response(stream, {
      headers: {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache, no-transform',
        Connection: 'keep-alive',
      },
    });
  }
  ```

#### Task 2.3: Refactor `DeckChatWidget.tsx` for SSE Stream Consumption
* **Target File:** [`src/components/ui/shared/DeckChatWidget.tsx`](file:///Users/marcsantiago/Dev/cognit/src/components/ui/shared/DeckChatWidget.tsx)
* **Technical Specification:**
  - Replace `await chatWithDeck(...)` with `fetch('/api/chat', { method: 'POST', body: ... })`.
  - Use `response.body.getReader()` to parse incoming SSE events (`metadata`, `delta`, `done`, `error`).
  - Render streamed tokens instantaneously into the UI message state.

#### Task 2.4: MCQ Distractor Deduplication & Card Front Overlap Check
* **Target File:** [`src/app/actions/ai-enrich.ts`](file:///Users/marcsantiago/Dev/cognit/src/app/actions/ai-enrich.ts)
* **Code Snippet: Distractor Verification Guard**
  ```typescript
  // Inside parseEnrichmentPayload: filter distractors that duplicate front or each other
  const frontNormalized = cardFront.trim().toLowerCase();
  const seenDistractors = new Set<string>();
  const validDistractors: string[] = [];

  for (const d of rawDistractors) {
    const trimmed = typeof d === 'string' ? d.trim() : '';
    const lower = trimmed.toLowerCase();
    if (
      trimmed.length > 0 &&
      lower !== frontNormalized &&
      !seenDistractors.has(lower)
    ) {
      seenDistractors.add(lower);
      validDistractors.push(trimmed);
    }
  }
  ```

#### Task 2.5: Zero-Failure Client-Side Fallback in `MCQMode.tsx`
* **Target File:** [`src/components/ui/shared/MCQMode.tsx`](file:///Users/marcsantiago/Dev/cognit/src/components/ui/shared/MCQMode.tsx)
* **Technical Specification:**
  - When `card.mcq_distractors` has fewer than 2 valid items, extract candidate fronts from other cards in the session.
  - Shuffle and select up to 3 alternative card fronts as instant distractors.
  - Eliminate the blocking "Preparing quiz data" stall.

---

### Phase 3: Viral & Friend-Ready Sharing, Ergonomics & FTUX

#### Task 3.1: Public Deck Sharing & Cloning Actions
* **Target Files:**
  - [`src/lib/schemas.ts`](file:///Users/marcsantiago/Dev/cognit/src/lib/schemas.ts)
  - [`src/app/actions/deck.ts`](file:///Users/marcsantiago/Dev/cognit/src/app/actions/deck.ts)
* **Technical Specification:**
  - Add `toggleDeckPublic(deckId: string, isPublic: boolean)` to change visibility.
  - Add `clonePublicDeck(deckId: string)`: Creates a new owned deck for the logged-in user and duplicates all cards with `source: 'manual'` and reset SM-2 review states (`state: 'new'`, `interval: 0`, `repetition_count: 0`).
* **Code Snippet: `clonePublicDeck`**
  ```typescript
  export async function clonePublicDeck(deckId: string) {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return { error: "You must be logged in to clone a deck." };

    // 1. Fetch original public deck
    const { data: sourceDeck, error: deckErr } = await supabase
      .from('decks')
      .select('title, description, is_public')
      .eq('id', deckId)
      .single();

    if (deckErr || !sourceDeck || !sourceDeck.is_public) {
      return { error: "Deck is not publicly available to clone." };
    }

    // 2. Fetch original cards
    const { data: sourceCards, error: cardErr } = await supabase
      .from('cards')
      .select('front, back, explanation, mcq_distractors, id_question, topic_tags')
      .eq('deck_id', deckId);

    if (cardErr) return { error: "Failed to read deck cards." };

    // 3. Insert cloned deck
    const { data: newDeck, error: insertDeckErr } = await supabase
      .from('decks')
      .insert({
        title: `${sourceDeck.title} (Clone)`,
        description: sourceDeck.description,
        user_id: user.id,
        is_public: false,
      })
      .select('id')
      .single();

    if (insertDeckErr || !newDeck) return { error: "Failed to create cloned deck." };

    // 4. Batch insert cards with fresh SM-2 state
    if (sourceCards && sourceCards.length > 0) {
      const clonedRows = sourceCards.map((c) => ({
        deck_id: newDeck.id,
        front: c.front,
        back: c.back,
        explanation: c.explanation,
        mcq_distractors: c.mcq_distractors,
        id_question: c.id_question,
        topic_tags: c.topic_tags,
        source: 'manual' as const,
        state: 'new' as const,
        interval: 0,
        ease_factor: 2.5,
        repetition_count: 0,
      }));

      await supabase.from('cards').insert(clonedRows);
    }

    revalidatePath('/dashboard');
    return { success: true, deckId: newDeck.id };
  }
  ```

#### Task 3.2: First-Time User Experience (FTUX) & Starter Decks
* **Target Files:**
  - [`src/app/dashboard/page.tsx`](file:///Users/marcsantiago/Dev/cognit/src/app/dashboard/page.tsx)
  - [`src/components/ui/shared/DeckGrid.tsx`](file:///Users/marcsantiago/Dev/cognit/src/components/ui/shared/DeckGrid.tsx)
  - `src/lib/starter-decks.ts` (NEW)
* **Technical Specification:**
  - Create curated starter deck templates:
    1. **"Computer Science Foundations"** (Big-O, Closures, REST, Polymorphism, Recursion).
    2. **"Cognitive Psychology & Memory"** (Spaced Repetition, Active Recall, Ebbinghaus Forgetting Curve).
    3. **"Medical & Anatomy Essentials"** (Mitochondria, Homeostasis, Synapse, Hemoglobin).
  - When `localDecks.length === 0`, render an engaging Onboarding Card Grid allowing users to clone a curated deck with 1 click or create their own.

#### Task 3.3: Quiz & Review Ergonomics
* **Target Files:**
  - [`src/components/ui/shared/IdentificationMode.tsx`](file:///Users/marcsantiago/Dev/cognit/src/components/ui/shared/IdentificationMode.tsx)
  - [`src/components/ui/shared/FlashcardReviewClient.tsx`](file:///Users/marcsantiago/Dev/cognit/src/components/ui/shared/FlashcardReviewClient.tsx)
* **Technical Specification:**
  - Add global keyboard event listener in `IdentificationMode.tsx`: when `result` is visible, pressing `Enter` or `Space` automatically advances (`onResolve(...)`).
  - Add visual keyboard shortcuts badge overlay: `[1-4] Select Option`, `[Space] Flip / Continue`, `[Enter] Submit`.

#### Task 3.4: Delight Factors: Zero-Dependency Confetti & Web Audio Effects
* **Target Files:**
  - `src/lib/confetti.ts` (NEW): Lightweight HTML5 Canvas particle confetti system (<80 lines, 0 npm dependencies, zero bundle weight).
  - `src/lib/sound-effects.ts` (NEW): Web Audio API micro-synthesizer generating clean frequency beeps (gentle ascending chime on correct answer, soft thud on incorrect) with local storage mute persistence.

---

### Phase 4: Production Hardening, Verification & Smoke Testing

#### Task 4.1: Automated Vitest Test Expansion
* **Target Files:**
  - `src/lib/schemas.test.ts` (NEW): Test validation for `updateDeckSchema`, `chatWithDeckSchema`, and UUID validators.
  - `src/lib/auth-redirect.test.ts` (NEW): Test open redirect guard ensuring `//evil.com` and external hosts are sanitized to `/dashboard`.
  - `src/lib/fuzzy.test.ts`: Ensure fuzzy matching accuracy on medical and technical terms.

#### Task 4.2: Build, Typecheck, and Production Smoke Test
* Commands:
  ```bash
  npm run lint
  npx tsc --noEmit
  npm test
  npm run build
  ```

---

## 5. Verification, Smoke Testing & Rollout Checklist

### 5.1 Automated Quality Gate Commands

```bash
# 1. Type Safety Check (Zero errors expected)
npx tsc --noEmit

# 2. ESLint Static Analysis (Next.js App Router rules)
npm run lint

# 3. Unit & Integration Test Suite
npm test

# 4. Production Next.js Bundle & Turbopack Compile
npm run build
```

### 5.2 Manual User Acceptance Testing (UAT) Script

| Step | User Action | Expected System Behavior | Verification Status |
| :---: | :--- | :--- | :---: |
| **1** | Navigate to `/` (Landing Page) | Hero loads smoothly, CWV content-visibility applies to below-fold, Theme toggle works. | [ ] |
| **2** | Sign up with a new email | Confirmation notice is displayed; verification email is sent via Supabase. | [ ] |
| **3** | Log in with confirmed account | Redirected cleanly to `/dashboard`; DockNav appears at bottom. | [ ] |
| **4** | Empty Dashboard Check (FTUX) | Starter decks (CS, Psychology, Medical) are displayed with "1-Click Clone" buttons. | [ ] |
| **5** | Click "Clone Computer Science Starter" | New deck is provisioned with 5 cards, pre-populated distractors, and redirects to Deck Detail. | [ ] |
| **6** | Upload a 5-Page PDF | Drag-and-drop triggers upload, shows progress spinner, extracts cards, and auto-enriches distractors. | [ ] |
| **7** | Open Deck Chat Drawer | Type question ("Explain Big-O"); tokens stream in real-time via SSE with citation badges. | [ ] |
| **8** | Start Flashcard Review Session | Press `Space` to flip card; press `1-4` to rate interval; card animates smoothly. | [ ] |
| **9** | Start MCQ Quiz Session | Press `1-4` to pick options; audio chime plays; score counter updates. | [ ] |
| **10**| Finish Quiz with 100% Score | Canvas micro-confetti triggers across the screen; mastery progress updates on dashboard. | [ ] |
| **11**| Toggle Deck Public Link | Toggle is saved; open link in Incognito; public deck is viewable and cloneable. | [ ] |
