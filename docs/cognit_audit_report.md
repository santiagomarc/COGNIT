# Cognit — Comprehensive Architectural Audit & Engineering Roadmap

> **Auditor**: Principal Software Architect review · **Date**: 2026-08-31
> **Scope**: Exhaustive first-principles examination of the `santiagomarc/cognit` repository

---

## 1. System Architecture & Component Inventory

### 1.1 Technology Stack (Verified)

| Layer | Technology | Version |
|---|---|---|
| Framework | Next.js (App Router) | 16.1.0 |
| UI Runtime | React | 19.2.3 |
| Language | TypeScript (strict) | ^5 |
| Styling | Tailwind CSS v4 + tw-animate-css | ^4 |
| UI Primitives | Radix UI (Shadcn pattern) | ^1.4.3 |
| Animation | Framer Motion | ^12.34.3 |
| Backend/DB | Supabase (PostgreSQL) | @supabase/supabase-js ^2.89 |
| Auth | Supabase Auth (Email/Password) | via @supabase/ssr ^0.8 |
| AI Engine | Google Gemini (gemini-2.5-flash) | @google/generative-ai ^0.24 |
| Embeddings | text-embedding-004 (768d) | via @google/generative-ai |
| Vector Store | pgvector (PostgreSQL extension) | via Supabase |
| File Processing | pdf-parse | ^2.4.5 |
| Validation | Zod | ^4.2.1 |
| Toast/Feedback | Sonner | ^2.0.7 |
| Testing | Vitest | ^4.0.18 |
| Fonts | Poppins + Orbitron (Google Fonts) | — |

### 1.2 System Topology

```mermaid
graph TD
    subgraph Client Layer
        LP["Landing Page (SSR)"]
        LOGIN["Login / Signup / Reset"]
        DASH["Dashboard (SSR)"]
        DECK["Deck Detail (SSR)"]
        STUDY["Study / Flashcard Review (Client)"]
        QUIZ["Quiz Assessment (Client)"]
        CHAT["Deck Chat Widget (Client)"]
    end

    subgraph Server Layer
        SA["actions.ts (2,581 lines — ALL server actions)"]
        AA["auth/actions.ts (auth-specific actions)"]
        PROXY["proxy.ts (Auth middleware)"]
        API_KA["api/keep-alive/route.ts"]
    end

    subgraph AI Subsystem
        GEMINI_JSON["Gemini JSON Model (card gen, enrichment, chat)"]
        GEMINI_TEXT["Gemini Text Model (hints, mnemonics, sanitize)"]
        GEMINI_EMB["Gemini Embedding Model (vector sync)"]
    end

    subgraph Database (Supabase PostgreSQL)
        T_DECKS["decks"]
        T_CARDS["cards (+SM2 state, embeddings, AI columns)"]
        T_STUDY["study_logs"]
        T_QUIZ["quiz_results + quiz_card_results"]
        T_MASTERY["card_mastery_state"]
        T_AI_LOG["ai_usage_logs"]
        T_CHAT_S["deck_chat_sessions"]
        T_CHAT_M["deck_chat_messages"]
        T_CHAT_E["deck_chat_embedding_metadata"]
        RPC["RPCs: grade_owned_card, delete_owned_cards_batch, get_due_cards_by_deck, get_legacy_mastery_snapshots, search_deck_cards_by_embedding"]
    end

    Client Layer --> Server Layer
    Server Layer --> AI Subsystem
    Server Layer --> Database
    PROXY --> Client Layer
```

### 1.3 Route Map

| Route | Type | Status |
|---|---|---|
| `/` | Landing page (SSR) | ✅ Production-ready |
| `/login` | Login / Signup / Reset Password (Client) | ✅ Production-ready |
| `/login/update-password` | Password reset flow | ✅ Production-ready |
| `/auth/callback` | OAuth/email confirmation callback | ✅ Production-ready |
| `/dashboard` | Protected dashboard (SSR) | ✅ Production-ready |
| `/dashboard/[deckId]` | Deck detail page (SSR) | ✅ Production-ready |
| `/dashboard/[deckId]/study` | Flashcard review session (Client) | ✅ Production-ready |
| `/dashboard/[deckId]/quiz` | Quiz assessment session (Client) | ✅ Production-ready |
| `/api/keep-alive` | DB ping to prevent Supabase hibernation | ✅ Production-ready |

### 1.4 Component Inventory (26 shared + 6 UI primitives + 5 landing + 3 system)

**System Components**: `ThemeProvider`, `ThemeToggle`, `motion` (FadeInUp/AnimatedCard wrappers)

**Landing Components**: `HeroSection`, `HowItWorks`, `SocialProof`, `FeatureGrid`, `Footer`

**Shared/Feature Components** (all under `src/components/ui/shared/`):

| Component | Lines | Purpose |
|---|---|---|
| `QuizAssessmentClient` | 36,140 B | Full quiz flow: MCQ + Identification modes, timer, scoring, SM-2 updates |
| `FlashcardReviewClient` | 28,995 B | Spaced repetition review with 4-button grading, progress tracking |
| `PDFUploadZone` | 12,308 B | PDF drag-drop upload → AI card generation |
| `DeckChatWidget` | 11,245 B | RAG-powered conversational study assistant |
| `DeckGrid` | 10,626 B | Filterable deck collection with mastery badges |
| `BulkImportModal` | 9,650 B | Multi-format text import (Term - Description) |
| `CreateDeckModal` | 9,148 B | Deck creation with accent tag selection |
| `FlashcardWithActions` | 9,075 B | Card display with edit/delete actions |
| `StudyStreakCard` | 7,909 B | Streak display + activity heatmap |
| `DeckCardsManager` | 7,521 B | Card list management with bulk operations |
| `MCQMode` | 7,256 B | Multiple-choice quiz UI |
| `QuizHistoryList` | 5,597 B | Past quiz results accordion |
| `DeckActions` | 5,653 B | Deck rename/delete dropdown |
| `ConfirmDialog` | 5,506 B | Reusable confirmation modal |
| `IdentificationMode` | 5,167 B | Type-answer quiz mode |
| `Flashcard` | 4,359 B | Flip-card visual component |
| `ActivityHeatmap` | 4,140 B | GitHub-style contribution heatmap |
| `DockNav` | 4,528 B | Bottom navigation dock |
| `BulkImportPreview` | 3,778 B | Preview parsed cards before import |
| `AddCardForm` | 3,756 B | Single card creation form |
| `CreateDeckForm` | 3,122 B | Deck form (used inside modal) |
| `PasswordStrength` | 2,829 B | Real-time password strength indicator |
| `DueTodayCard` | 2,507 B | Dashboard "due today" summary |
| `DashboardSearch` | 2,466 B | Client-side deck filtering |
| `HintButton` | 1,663 B | AI hint request button |
| `QuizHistorySection` | 1,381 B | Async wrapper for quiz history |

### 1.5 Library Modules

| Module | Purpose | Tests |
|---|---|---|
| [`sm2.ts`](file:///Users/marcsantiago/Dev/cognit/src/lib/sm2.ts) | SM-2 spaced repetition algorithm | ✅ `sm2.test.ts` |
| [`fuzzy.ts`](file:///Users/marcsantiago/Dev/cognit/src/lib/fuzzy.ts) | Levenshtein distance / similarity | ✅ `fuzzy.test.ts` |
| [`parser.ts`](file:///Users/marcsantiago/Dev/cognit/src/lib/parser.ts) | "Term - Description" line parser | ✅ `parser.test.ts` |
| [`schemas.ts`](file:///Users/marcsantiago/Dev/cognit/src/lib/schemas.ts) | All Zod validation schemas | — |
| [`study.ts`](file:///Users/marcsantiago/Dev/cognit/src/lib/study.ts) | Session config, shuffling, normalization | — |
| [`deck-tags.ts`](file:///Users/marcsantiago/Dev/cognit/src/lib/deck-tags.ts) | Deck tag parsing and serialization | — |
| [`dashboard-due.ts`](file:///Users/marcsantiago/Dev/cognit/src/lib/dashboard-due.ts) | Due-today per-deck breakdown | ✅ `dashboard-due.test.ts` |
| [`legacy-mastery.ts`](file:///Users/marcsantiago/Dev/cognit/src/lib/legacy-mastery.ts) | Backward-compatible mastery fallback | ✅ `legacy-mastery.test.ts` |
| [`quiz-progress.ts`](file:///Users/marcsantiago/Dev/cognit/src/lib/quiz-progress.ts) | Compute deck mastery from quiz history | — |
| [`server-errors.ts`](file:///Users/marcsantiago/Dev/cognit/src/lib/server-errors.ts) | Sanitize DB/AI errors for client | ✅ `server-errors.test.ts` |
| [`supabase-errors.ts`](file:///Users/marcsantiago/Dev/cognit/src/lib/supabase-errors.ts) | Detect missing tables/columns/RPCs | ✅ `supabase-errors.test.ts` |
| [`ai-feedback.ts`](file:///Users/marcsantiago/Dev/cognit/src/lib/ai-feedback.ts) | AI feedback utilities | ✅ `ai-feedback.test.ts` |
| [`motion-configs.ts`](file:///Users/marcsantiago/Dev/cognit/src/lib/motion-configs.ts) | Framer Motion animation presets | — |

### 1.6 Database Schema (17 migrations)

**Core Tables** (all have RLS enabled):

| Table | RLS Policies | Description |
|---|---|---|
| `decks` | SELECT / INSERT / UPDATE / DELETE (user_id) | Deck containers |
| `cards` | SELECT / INSERT / UPDATE / DELETE (via deck ownership) | Cards with SM-2 state + AI enrichment columns |
| `study_logs` | SELECT / INSERT (user_id) | Immutable review history |
| `quiz_results` | SELECT / INSERT (user_id) | Quiz attempt summaries |
| `quiz_card_results` | SELECT / INSERT (via quiz_results ownership) | Per-card quiz outcomes |
| `card_mastery_state` | Composite unique (user_id, deck_id, card_id) | Highest-ever quiz mastery per card |
| `ai_usage_logs` | INSERT (user_id) — **see findings** | AI rate limiting ledger |
| `deck_chat_sessions` | SELECT / INSERT / UPDATE / DELETE (user_id + deck ownership) | Chat conversations |
| `deck_chat_messages` | SELECT / INSERT / DELETE (user_id + deck ownership) | Chat messages |
| `deck_chat_embedding_metadata` | SELECT / INSERT / UPDATE (user_id) | Embedding sync state |

**RPCs** (5 defined, all `security invoker`):

- `delete_owned_cards_batch` — Atomic bulk card deletion
- `grade_owned_card` — Atomic card grading + study_log insert
- `get_due_cards_by_deck` — Due-today per-deck breakdown
- `get_legacy_mastery_snapshots` — Pre-mastery-table fallback
- `search_deck_cards_by_embedding` — Vector similarity search for RAG chat

---

## 2. Technical Debt, Gaps & Security Audit Findings

### 2.1 Critical: Security Issues

> [!CAUTION]
> **S1 — API Keys Committed to Repository**
> [`.env.local`](file:///Users/marcsantiago/Dev/cognit/.env.local) contains actual Supabase and Gemini API keys committed to the repo. The Supabase anon key and Gemini API key are plaintext. **Rotate all keys immediately** and add `.env.local` to `.gitignore` (it's already listed — verify it was added *after* the initial commit).

> [!WARNING]
> **S2 — `ai_usage_logs` Has Incomplete RLS Policies**
> The `ai_usage_logs` table (created in [`20260325_ai_usage_logs.sql`](file:///Users/marcsantiago/Dev/cognit/supabase/migrations/20260325_ai_usage_logs.sql)) has INSERT policies, but the SELECT policy used for rate limiting (`enforceAiRateLimit`) also reads from this table. If the SELECT policy is missing, rate limiting relies on the `isMissingAiUsageTableError` fallback which **silently disables rate limiting** when the error check passes. Need to verify the SELECT RLS policy exists.

> [!WARNING]
> **S3 — Keep-Alive Route Bypasses RLS**
> [`api/keep-alive/route.ts`](file:///Users/marcsantiago/Dev/cognit/src/app/api/keep-alive/route.ts) creates a direct `createClient` from `@supabase/supabase-js` (not SSR) with the anon key and queries `decks` table. This is unauthenticated and publicly accessible. While RLS protects the data, it's an information leak vector (error messages) and shouldn't query user-scoped tables.

> [!WARNING]
> **S4 — `study_logs` Missing DELETE Policy**
> Study logs are meant to be immutable, but there is also no explicit deny policy. The INSERT-only RLS is correct by design, but the immutability contract is enforced by convention, not by an explicit `FOR DELETE USING (false)` deny rule.

### 2.2 High: Architectural Concerns

> [!IMPORTANT]
> **A1 — Monolithic Server Actions File (2,581 lines)**
> [`actions.ts`](file:///Users/marcsantiago/Dev/cognit/src/app/actions.ts) contains **every** server action — deck CRUD, card CRUD, AI generation, AI enrichment, AI hints, AI mnemonics, AI chat, SM-2 grading, quiz logging, embedding sync, and all helper functions. This is the single largest maintainability risk. Should be decomposed into domain-specific modules (e.g., `actions/deck.ts`, `actions/card.ts`, `actions/ai.ts`, `actions/quiz.ts`).

> [!IMPORTANT]
> **A2 — No Generated Supabase Types**
> The project defines TypeScript types manually in [`index.ts`](file:///Users/marcsantiago/Dev/cognit/src/index.ts) rather than generating them from the Supabase schema via `supabase gen types`. This means the client-side type definitions can drift from the actual database schema, especially as migrations add columns (like `ai_hint`, `topic_tags`, `mnemonic`, `embedding`). The extensive `isMissingColumnError` fallback logic in `actions.ts` is a direct symptom of this drift.

> [!IMPORTANT]
> **A3 — Heavy Server-Rendered Dashboard Page**
> [`dashboard/page.tsx`](file:///Users/marcsantiago/Dev/cognit/src/app/dashboard/page.tsx) executes ~6 parallel Supabase queries on every request with no request-level caching or `unstable_cache`. The `study_logs` query fetches up to 5,000 + 10,000 rows for streak/heatmap calculation. This will degrade as users accumulate data.

### 2.3 Medium: Code Quality & Type Safety

| ID | Finding | Location |
|---|---|---|
| Q1 | `enrichedCount` is mutated inside `Promise.all` map — potential race condition on counter increment | [`actions.ts:1141`](file:///Users/marcsantiago/Dev/cognit/src/app/actions.ts#L1141) |
| Q2 | Multiple `revalidateTag` calls pass a non-standard `'max'` second argument — this is not a documented Next.js API | [`actions.ts:361-368`](file:///Users/marcsantiago/Dev/cognit/src/app/actions.ts#L361-L368) |
| Q3 | Non-null assertions (`!`) on env vars in both Supabase clients — will throw unclear runtime errors if misconfigured | [`server.ts:10-11`](file:///Users/marcsantiago/Dev/cognit/src/lib/supabase/server.ts#L10-L11) |
| Q4 | `logQuizResult` sequentially updates each card's SM-2 state in a for-loop (N queries) instead of batching | [`actions.ts:1511-1529`](file:///Users/marcsantiago/Dev/cognit/src/app/actions.ts#L1511-L1529) |
| Q5 | `syncEmbeddings` processes cards one-at-a-time in a for-loop — no batching or parallelism | [`actions.ts:2134-2161`](file:///Users/marcsantiago/Dev/cognit/src/app/actions.ts#L2134-L2161) |
| Q6 | `test-gemini-diag.mjs` uses `GEMINI_KEY` env var while the app uses `GEMINI_API_KEY` — inconsistent | [`test-gemini-diag.mjs:3`](file:///Users/marcsantiago/Dev/cognit/test-gemini-diag.mjs#L3) |
| Q7 | `invalidateDashboardCache` and `invalidateDeckCache` call `revalidateTag` but no `cacheTag()` declarations were found in data-fetching paths — the tags may be inert | Multiple |
| Q8 | The `explanation` field exists in both the `cards` table schema and TypeScript `Card` interface but is never written or read anywhere in the application | [`index.ts:19`](file:///Users/marcsantiago/Dev/cognit/src/index.ts#L19), schema |

### 2.4 Low: Missing Features from Documented Roadmap

Cross-referencing [`project docu.md`](file:///Users/marcsantiago/Dev/cognit/project%20docu.md) Phase markers against actual implementation:

| Roadmap Item | Status |
|---|---|
| ✅ Project Setup | Complete |
| ✅ Database Schema with RLS | Complete |
| ✅ Authentication (Email/Password) | Complete |
| ✅ Landing Page | Complete |
| ✅ Deck Management (CRUD) | Complete |
| ✅ Manual Card Entry | Complete |
| ✅ PDF-to-Deck Generator | Complete |
| ✅ Feynman Validator / Quiz Mode | Complete (MCQ + Identification) |
| ✅ SM-2 Spaced Repetition Engine | Complete |
| ✅ Dashboard Analytics (Heatmap, Streak) | Complete |
| ❌ "Weakest Concepts" list | Not implemented |
| ❌ Semantic Search (RAG) standalone | Partially implemented (embedded in deck chat only) |
| ❌ Voice Mode (Whisper API) | Not implemented |
| ❌ Public Marketplace | Not implemented |
| ❌ Optimistic UI (`useOptimistic`) | Not implemented |
| ❌ End-to-End Type Safety (generated types) | Not implemented |
| ❌ Automated Testing (Playwright E2E) | Not implemented (only Vitest unit tests exist) |
| ❌ OAuth Providers (Google/GitHub) | Not implemented |
| ❌ Export Functionality (Anki format) | Not implemented |

---

## 3. Exact Project State — Where Development Halted

### 3.1 Latest Commit Analysis

The most recent commit is **`620e386` — "added automated database keep-alive API route"**. Based on the full 30-commit git log, development progressed through these phases:

1. **Foundation** (earliest commits): Project scaffold, auth, landing page, basic CRUD
2. **Core Features**: SM-2 algorithm, study mode, quiz mode (MCQ + identification), bulk import, PDF generation
3. **AI Enrichment Wave**: Card enrichment (MCQ distractors, identification questions, topic tags), AI hints, mnemonic generation, notes sanitization
4. **Dashboard & Analytics**: Activity heatmap, streak tracking, due-today breakdown, deck mastery percentages
5. **RAG Chat**: Deck chat with pgvector embeddings, session management, conversational AI
6. **Hardening**: RLS policies, error sanitization, rate limiting, fallback compatibility layers, immutable history policies
7. **Performance**: Parallel batch processing, content-visibility optimizations, quiz RLS tightening
8. **Final commit**: Keep-alive endpoint to prevent Supabase free-tier DB hibernation

### 3.2 What Was Being Worked On Last

Based on commit trajectory and code patterns:

- The **deck chat (RAG)** feature was the most recently completed major feature — the full `202604100900_ai_foundations.sql` migration, embedding sync, vector search RPC, and `DeckChatWidget` component are all coherent and functional.
- The **keep-alive route** (final commit) suggests the app was being prepared for a persistent deployment (likely Vercel + Supabase free tier with a cron to ping the DB).
- **No work-in-progress branches** are visible. The `main` branch appears to be the single development branch.

### 3.3 Production Readiness Assessment

| Subsystem | Readiness | Notes |
|---|---|---|
| Auth (Email/Password) | 🟢 Production | Verified email gate, password reset, session refresh, error sanitization |
| Landing Page | 🟢 Production | Full marketing page with SEO metadata, robots.txt, sitemap |
| Dashboard | 🟡 Near-production | Functional but performance-sensitive with large datasets |
| Deck CRUD | 🟢 Production | Full create/read/update/delete with RLS |
| Card CRUD | 🟢 Production | Single add, bulk import, AI generation, edit, delete |
| PDF-to-Cards AI | 🟢 Production | Multi-pass generation, ranking, difficulty balancing |
| Flashcard Study (SM-2) | 🟢 Production | Full SM-2 with 4-button grading, scope options |
| Quiz (MCQ + ID) | 🟢 Production | Auto-enrichment, timer, pause/resume, history |
| AI Hints + Mnemonics | 🟢 Production | Cached, rate-limited, leak-guarded |
| Deck Chat (RAG) | 🟡 Near-production | Working but embedding sync is sequential/slow |
| Activity Analytics | 🟢 Production | Heatmap, streak, due-today breakdown |
| Rate Limiting | 🟡 Functional | Works but depends on `ai_usage_logs` table existing |
| Testing | 🟠 Partial | 7 test files (unit only), no E2E, no component tests |

---

## 4. Proposed Engineering Roadmap & Next Steps

### Phase 1: Immediate Hardening & Bug Fixes (1-2 weeks)

> Priority: High — These should be addressed before any new feature work.

#### 1.1 — Security: Rotate Leaked API Keys
- **Action**: Rotate Supabase anon key and Gemini API key immediately
- **Verify**: `.env.local` is in `.gitignore` and was never committed to git history (if so, use `git filter-repo` or BFG to scrub)
- **Files**: [`.env.local`](file:///Users/marcsantiago/Dev/cognit/.env.local), [`.gitignore`](file:///Users/marcsantiago/Dev/cognit/.gitignore)

#### 1.2 — Fix `ai_usage_logs` RLS Gap
- **Action**: Add explicit `SELECT` policy to `ai_usage_logs` so rate limiting works reliably
- **Action**: Add explicit `DELETE USING (false)` on `study_logs` and `ai_usage_logs` for immutability guarantees
- **Migration**: New migration file

#### 1.3 — Fix Race Condition in `enrichCards`
- **Action**: Replace the shared `enrichedCount` variable with a thread-safe accumulation pattern (e.g., collect results and count after `Promise.all`)
- **Files**: [`actions.ts`](file:///Users/marcsantiago/Dev/cognit/src/app/actions.ts) around line 1141

#### 1.4 — Remove Dead `explanation` Column
- **Action**: Remove `explanation` from `Card` interface and `cards` table (via migration with `ALTER TABLE ... DROP COLUMN IF EXISTS`)
- **Files**: [`index.ts`](file:///Users/marcsantiago/Dev/cognit/src/index.ts), new migration

#### 1.5 — Validate `revalidateTag` Usage
- **Action**: Audit all `revalidateTag(..., 'max')` calls — the second argument is not a documented API. Either add matching `cacheTag()` declarations in data-fetching functions or remove the tag invalidation calls
- **Files**: [`actions.ts`](file:///Users/marcsantiago/Dev/cognit/src/app/actions.ts) lines 361-368

#### 1.6 — Decompose Monolithic `actions.ts`
- **Action**: Split into domain modules: `actions/deck.ts`, `actions/card.ts`, `actions/ai-generation.ts`, `actions/quiz.ts`, `actions/chat.ts`, `actions/study.ts`, with a shared `actions/_helpers.ts` for common utilities
- **Trade-off**: Increases file count but dramatically improves navigability and reduces merge conflicts
- **Files**: [`actions.ts`](file:///Users/marcsantiago/Dev/cognit/src/app/actions.ts) (2,581 lines → ~6 files of ~400 lines each)

---

### Phase 2: High-Impact Feature Expansions (3-6 weeks)

#### 2.1 — Generated Supabase Types (End-to-End Type Safety)
- **Action**: Run `supabase gen types typescript` and integrate generated types across the codebase
- **Impact**: Eliminates all `isMissingColumnError` fallback paths, catches schema drift at compile time, removes ~100 lines of defensive column-check code
- **Prerequisites**: Ensure all migrations are applied to a local Supabase instance
- **Files**: New `src/lib/supabase/database.types.ts`, update all server action type annotations

#### 2.2 — "Weakest Concepts" Analytics
- **Action**: Aggregate `card_mastery_state` + `quiz_card_results` to identify cards with lowest success rates, display on dashboard and deck detail pages
- **Implementation**:
  - New server action `getWeakestCards(userId, limit)` — query `card_mastery_state` joined with `cards` where `correct = false`, ranked by failure count
  - New `WeakestConceptsCard` component for dashboard
  - Add topic-level aggregation using existing `topic_tags` column
- **Files**: New action in `actions/analytics.ts`, new component in `shared/WeakestConceptsCard.tsx`

#### 2.3 — Anki Export
- **Action**: Generate `.apkg` files (Anki package format) from deck cards
- **Implementation**:
  - Anki packages are SQLite databases inside ZIP archives. Use a library like `anki-apkg-export` or build a minimal writer
  - New server action `exportDeckToAnki(deckId)` that streams the file
  - Add "Export" button to `DeckActions` dropdown
- **Trade-off**: Adds a dependency but high user value for interoperability
- **Files**: New action, update [`DeckActions.tsx`](file:///Users/marcsantiago/Dev/cognit/src/components/ui/shared/DeckActions.tsx)

#### 2.4 — OAuth Login (Google/GitHub)
- **Action**: Enable OAuth providers in Supabase dashboard, update login UI
- **Implementation**:
  - Already have `auth/callback/route.ts` infrastructure
  - Add Google and GitHub OAuth buttons to [`LoginClient.tsx`](file:///Users/marcsantiago/Dev/cognit/src/app/login/LoginClient.tsx)
  - Update proxy to handle OAuth redirect params
- **Files**: [`LoginClient.tsx`](file:///Users/marcsantiago/Dev/cognit/src/app/login/LoginClient.tsx), Supabase dashboard config

#### 2.5 — Standalone Semantic Search
- **Action**: Expose the existing `search_deck_cards_by_embedding` RPC as a user-facing search feature across all decks
- **Implementation**:
  - New server action `semanticSearch(query, deckIds?)` that embeds the query and performs vector search
  - Search bar component in dashboard that returns matching cards across all decks
  - Re-use existing embedding infrastructure
- **Files**: New action, new `GlobalSearchBar` component

---

### Phase 3: Architectural Scalability & Infrastructure (4-8 weeks)

#### 3.1 — Dashboard Performance: Caching Layer
- **Action**: Wrap `loadDashboardSnapshot` with `unstable_cache` (Next.js) or React `cache()` + `cacheTag()` for request deduplication
- **Implementation**:
  - Use `cacheTag('dashboard:${userId}')` on data-fetching functions
  - Keep existing `revalidateTag` calls in mutations for invalidation
  - Reduce `study_logs` query limits — compute streak server-side with a materialized view or dedicated RPC
- **Impact**: Dashboard load time drops from O(total_study_logs) to O(1) for cached requests
- **Files**: [`dashboard/page.tsx`](file:///Users/marcsantiago/Dev/cognit/src/app/dashboard/page.tsx)

#### 3.2 — Batch Embedding Sync
- **Action**: Replace sequential embedding generation with batched parallel processing (similar to `enrichCards` pattern)
- **Implementation**:
  - Use `Promise.allSettled` with a concurrency limiter (e.g., process 5 cards simultaneously)
  - Add progress callback for client-side progress bar
- **Impact**: 10x faster embedding sync for large decks
- **Files**: [`actions.ts`](file:///Users/marcsantiago/Dev/cognit/src/app/actions.ts) `syncEmbeddings` function

#### 3.3 — Quiz Batch SM-2 Update
- **Action**: Replace the N-query sequential card update loop in `logQuizResult` with a single RPC or batch update
- **Implementation**:
  - New PostgreSQL function `batch_grade_quiz_cards(p_deck_id, p_card_updates jsonb[])` that updates all cards atomically
  - Single RPC call instead of N individual updates
- **Impact**: Quiz completion latency drops from O(N) to O(1)
- **Files**: New migration for RPC, update [`actions.ts`](file:///Users/marcsantiago/Dev/cognit/src/app/actions.ts) `logQuizResult`

#### 3.4 — E2E Testing with Playwright
- **Action**: Add Playwright test suite covering critical user flows
- **Test scenarios**:
  1. Signup → email confirm → login → dashboard
  2. Create deck → add cards → study session → verify SM-2 update
  3. Create deck → upload PDF → verify generated cards → quiz → verify mastery
  4. Auth guard: unauthenticated access to `/dashboard` redirects to `/login`
- **Files**: New `e2e/` directory, `playwright.config.ts`

#### 3.5 — Optimistic UI for Card Operations
- **Action**: Apply React 19's `useOptimistic` to card CRUD operations for instant feedback
- **Implementation**:
  - Wrap `AddCardForm`, `DeckCardsManager` delete/edit, `gradeCard` response in optimistic updates
  - Roll back on server action failure
- **Trade-off**: Increases client complexity but dramatically improves perceived performance
- **Files**: All card-mutation components

#### 3.6 — Real-Time Collaboration Foundation
- **Action**: Evaluate Supabase Realtime for deck sharing / public marketplace
- **Implementation**: 
  - Add `is_public` filtering to deck queries (column already exists but is unused)
  - Supabase Realtime subscriptions for live card count updates
  - Public deck browsing page at `/explore`
- **Files**: New route, update RLS policies to allow public SELECT on `is_public = true` decks

---

## Summary Priority Matrix

| Priority | Item | Effort | Impact |
|---|---|---|---|
| 🔴 P0 | Rotate leaked API keys | 30 min | Security |
| 🔴 P0 | Fix `ai_usage_logs` RLS + immutability policies | 1 hr | Security |
| 🟠 P1 | Decompose `actions.ts` monolith | 4 hrs | Maintainability |
| 🟠 P1 | Fix `enrichCards` race condition | 30 min | Correctness |
| 🟠 P1 | Generate Supabase types | 2 hrs | Type safety |
| 🟡 P2 | Dashboard caching layer | 4 hrs | Performance |
| 🟡 P2 | Batch embedding sync | 2 hrs | Performance |
| 🟡 P2 | Weakest concepts analytics | 6 hrs | Pedagogy |
| 🟡 P2 | OAuth providers | 3 hrs | UX |
| 🟢 P3 | Anki export | 8 hrs | Feature |
| 🟢 P3 | Standalone semantic search | 6 hrs | Feature |
| 🟢 P3 | E2E tests (Playwright) | 16 hrs | Quality |
| 🟢 P3 | Optimistic UI | 12 hrs | UX |
| 🟢 P3 | Public marketplace / explore | 24 hrs | Feature |
