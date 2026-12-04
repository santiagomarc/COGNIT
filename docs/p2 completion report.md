# Phase 2 Correctness & Security Hardening — Walkthrough & Completion Report

## 1. Status
**COMPLETE** — All Phase 2 findings from `COGNIT_PRODUCTION_EXECUTION_PLAN.md` and `implementation-prompts/PHASE_2_CORRECTNESS_SECURITY.md` have been implemented and verified.

---

## 2. Baseline vs. Post-Implementation Verification Gate

| Command | Phase 1 Baseline | Phase 2 Result | Notes |
|---|---|---|---|
| `npx tsc --noEmit` | ✅ Exit code 0 | ✅ Exit code 0 | Clean TypeScript check across entire repository |
| `npm run lint` | ✅ Exit code 0 | ✅ Exit code 0 | Clean; ESLint `no-console` enforced on all server actions, route handlers, and lib modules |
| `npm test` | ✅ 54 / 54 tests (9 files) | ✅ 66 / 66 tests (10 files) | 12 new automated tests in `src/lib/ai-retry.test.ts` covering backoff, classification, and action guarding |
| `npm run build` | ✅ 13 routes in 4.1s | ✅ 13 routes in 8.1s | Production build compiled cleanly with Turbopack |

---

## 3. Findings Closed (15 Total)

| ID | Finding | Resolution | Exact File & Line |
|---|---|---|---|
| **R-1** | AI retry / backoff missing | Created centralized retry wrapper `withGeminiRetry` with exponential backoff and full jitter; wired to all Gemini call sites. | [`src/lib/ai-retry.ts:83`](file:///Users/marcsantiago/Dev/cognit/src/lib/ai-retry.ts#L83) |
| **R-2** | Incomplete PDF magic bytes check | Replaced partial 4-byte check with strict 5-byte `%PDF-` check on `Uint8Array`. | [`src/app/actions/ai-generate.ts:44`](file:///Users/marcsantiago/Dev/cognit/src/app/actions/ai-generate.ts#L44) |
| **R-3** | Server Actions throw on AI failure | Created `guardAction` ensuring Server Actions resolve with `{ error, success: false }` instead of unhandled rejections. | [`src/lib/action-guard.ts:24`](file:///Users/marcsantiago/Dev/cognit/src/lib/action-guard.ts#L24) |
| **R-4** | Client modals lack try/catch around AI actions | Added try/catch and error formatting in `SemanticSearchModal.tsx`; added `try / finally` in `DeckChatWidget.tsx` guaranteeing `setIsSending(false)`. | [`src/components/ui/shared/SemanticSearchModal.tsx:64`](file:///Users/marcsantiago/Dev/cognit/src/components/ui/shared/SemanticSearchModal.tsx#L64), [`src/components/ui/shared/DeckChatWidget.tsx:182`](file:///Users/marcsantiago/Dev/cognit/src/components/ui/shared/DeckChatWidget.tsx#L182) |
| **R-5** | Unconditional embedding sync on deck chat open | Removed auto-sync on mount; added cheap `getDeckIndexStatus` probe; added visible amber "Index now" banner; auto-runs sync on first message send. | [`src/components/ui/shared/DeckChatWidget.tsx:88`](file:///Users/marcsantiago/Dev/cognit/src/components/ui/shared/DeckChatWidget.tsx#L88), [`src/app/actions/chat.ts:60`](file:///Users/marcsantiago/Dev/cognit/src/app/actions/chat.ts#L60) |
| **R-6** | Quiz SM-2 and mastery updates not atomic | Created `apply_quiz_sm2_batch` migration folding `card_mastery_state` upsert into the same CTE transaction as card SM-2 updates and `study_logs`. | [`supabase/migrations/202609060925_quiz_batch_with_mastery.sql:63`](file:///Users/marcsantiago/Dev/cognit/supabase/migrations/202609060925_quiz_batch_with_mastery.sql#L63), [`src/app/actions/quiz.ts:105`](file:///Users/marcsantiago/Dev/cognit/src/app/actions/quiz.ts#L105) |
| **R-8** | Sequential card embedding in syncEmbeddings | Created `src/lib/embeddings.ts` with batched embedding generation (100-item slices per `batchEmbedContents`). | [`src/lib/embeddings.ts:19`](file:///Users/marcsantiago/Dev/cognit/src/lib/embeddings.ts#L19), [`src/app/actions/chat.ts:133`](file:///Users/marcsantiago/Dev/cognit/src/app/actions/chat.ts#L133) |
| **R-9** | Edited cards never re-embedded | In `updateCard`, immediately kick off non-fatal re-embedding using `embedTexts` with `RETRIEVAL_DOCUMENT`. | [`src/app/actions/card.ts:111`](file:///Users/marcsantiago/Dev/cognit/src/app/actions/card.ts#L111) |
| **S-1** | Host-header poisoning on OAuth/signup redirects | Added `NEXT_PUBLIC_SITE_URL` to public env schema; implemented `resolveBaseUrl()` in `src/app/auth/actions.ts` throwing in production if unconfigured. | [`src/lib/env-public.ts:9`](file:///Users/marcsantiago/Dev/cognit/src/lib/env-public.ts#L9), [`src/app/auth/actions.ts:68`](file:///Users/marcsantiago/Dev/cognit/src/app/auth/actions.ts#L68) |
| **S-2** | Open redirect in auth callback | Hardened `/auth/callback` to reject `//` and backslashes, parsing target paths against canonical origin. | [`src/app/auth/callback/route.ts:48`](file:///Users/marcsantiago/Dev/cognit/src/app/auth/callback/route.ts#L48) |
| **S-3** | Missing security headers | Added `async headers()` in `next.config.ts` configuring CSP, HSTS, X-Content-Type-Options, Referrer-Policy, Permissions-Policy. | [`next.config.ts:23`](file:///Users/marcsantiago/Dev/cognit/next.config.ts#L23) |
| **S-4** | Clickjacking risk | Configured `X-Frame-Options: DENY` and `frame-ancestors 'none'` in CSP. | [`next.config.ts:37`](file:///Users/marcsantiago/Dev/cognit/next.config.ts#L37) |
| **S-5** | No daily AI spend ceiling | Added daily spend check (`enforceDailyAiBudget` with 300 call ceiling) and atomic reservation RPC (`reserve_ai_call` using `pg_advisory_xact_lock`). | [`src/app/actions/_shared.ts:140`](file:///Users/marcsantiago/Dev/cognit/src/app/actions/_shared.ts#L140), [`supabase/migrations/202609060915_atomic_ai_reservation.sql:1`](file:///Users/marcsantiago/Dev/cognit/supabase/migrations/202609060915_atomic_ai_reservation.sql#L1) |
| **S-6** | Incomplete RLS policies on auxiliary tables | Created migration adding missing DELETE policies for `card_mastery_state` and `deck_chat_embedding_metadata`, and confirmed `security invoker` on `get_due_cards_by_deck`. | [`supabase/migrations/202609060920_policy_completeness.sql:8`](file:///Users/marcsantiago/Dev/cognit/supabase/migrations/202609060920_policy_completeness.sql#L8) |
| **P-2** | Quiz unbounded card query | Created `select_quiz_cards` RPC prioritizing due and unmastered cards up to `p_limit`; added bounded query fallback in quiz page. | [`supabase/migrations/202609060930_quiz_card_selection_rpc.sql:4`](file:///Users/marcsantiago/Dev/cognit/supabase/migrations/202609060930_quiz_card_selection_rpc.sql#L4), [`src/app/dashboard/[deckId]/quiz/page.tsx:103`](file:///Users/marcsantiago/Dev/cognit/src/app/dashboard/%5BdeckId%5D/quiz/page.tsx#L103) |
| **P-3** | Deck details page unbounded card fetch | Bounded initial card query with `.range(0, 59)` and `{ count: 'exact' }`; added `getDeckCardsPage` Server Action and "Load more" button in `DeckCardsManager`. | [`src/app/dashboard/[deckId]/page.tsx:99`](file:///Users/marcsantiago/Dev/cognit/src/app/dashboard/%5BdeckId%5D/page.tsx#L99), [`src/app/actions/card.ts:307`](file:///Users/marcsantiago/Dev/cognit/src/app/actions/card.ts#L307), [`src/components/ui/shared/DeckCardsManager.tsx:68`](file:///Users/marcsantiago/Dev/cognit/src/components/ui/shared/DeckCardsManager.tsx#L68) |
| **P-7** | Study session grading triggers full dashboard revalidation on every card | Removed `revalidatePath('/dashboard')` from `gradeCard`; created `finishStudySession` Server Action called on session completion or "Save & Exit". | [`src/app/actions/study.ts:147`](file:///Users/marcsantiago/Dev/cognit/src/app/actions/study.ts#L147), [`src/components/ui/shared/FlashcardReviewClient.tsx:404`](file:///Users/marcsantiago/Dev/cognit/src/components/ui/shared/FlashcardReviewClient.tsx#L404) |

---

## 4. SQL Migrations Written (5 Total)

All migrations are located in `supabase/migrations/` and marked as **written but not applied to remote production**:

1. [`supabase/migrations/202609060910_ai_daily_budget.sql`](file:///Users/marcsantiago/Dev/cognit/supabase/migrations/202609060910_ai_daily_budget.sql)
   - Creates index `ai_usage_logs_user_daily_idx` on `ai_usage_logs (user_id, created_at desc)`.
2. [`supabase/migrations/202609060915_atomic_ai_reservation.sql`](file:///Users/marcsantiago/Dev/cognit/supabase/migrations/202609060915_atomic_ai_reservation.sql)
   - Creates atomic RPC `reserve_ai_call` with transaction-scoped advisory locks (`pg_advisory_xact_lock(hashtext(...))`) enforcing both rate limits and the 300-call daily budget.
3. [`supabase/migrations/202609060920_policy_completeness.sql`](file:///Users/marcsantiago/Dev/cognit/supabase/migrations/202609060920_policy_completeness.sql)
   - Adds missing `DELETE` policies on `card_mastery_state` and `deck_chat_embedding_metadata`. Re-affirms `security invoker` and user filtering on `get_due_cards_by_deck`.
4. [`supabase/migrations/202609060925_quiz_batch_with_mastery.sql`](file:///Users/marcsantiago/Dev/cognit/supabase/migrations/202609060925_quiz_batch_with_mastery.sql)
   - Updates `apply_quiz_sm2_batch` RPC to accept `correct` and upsert `card_mastery_state` inside the exact same database transaction as card updates and `study_logs`.
5. [`supabase/migrations/202609060930_quiz_card_selection_rpc.sql`](file:///Users/marcsantiago/Dev/cognit/supabase/migrations/202609060930_quiz_card_selection_rpc.sql)
   - Defines `select_quiz_cards(p_deck_id, p_limit)` with `security invoker`, prioritizing due and unmastered cards.

---

## 5. Summary of Files Modified & Created

### Files Created:
- `src/lib/ai-retry.ts`
- `src/lib/action-guard.ts`
- `src/lib/embeddings.ts`
- `src/lib/ai-retry.test.ts`
- `.env.example`
- `supabase/migrations/202609060910_ai_daily_budget.sql`
- `supabase/migrations/202609060915_atomic_ai_reservation.sql`
- `supabase/migrations/202609060920_policy_completeness.sql`
- `supabase/migrations/202609060925_quiz_batch_with_mastery.sql`
- `supabase/migrations/202609060930_quiz_card_selection_rpc.sql`

### Files Modified:
- `next.config.ts`
- `.gitignore`
- `src/lib/env-public.ts`
- `src/app/actions/_shared.ts`
- `src/app/actions/chat.ts`
- `src/app/actions/card.ts`
- `src/app/actions/quiz.ts`
- `src/app/actions/study.ts`
- `src/app/actions/ai-assist.ts`
- `src/app/actions/ai-enrich.ts`
- `src/app/actions/ai-generate.ts`
- `src/app/auth/actions.ts`
- `src/app/auth/callback/route.ts`
- `src/app/dashboard/[deckId]/page.tsx`
- `src/app/dashboard/[deckId]/quiz/page.tsx`
- `src/components/ui/shared/DeckCardsManager.tsx`
- `src/components/ui/shared/DeckChatWidget.tsx`
- `src/components/ui/shared/FlashcardReviewClient.tsx`
- `src/components/ui/shared/QuizAssessmentClient.tsx`
- `src/components/ui/shared/SemanticSearchModal.tsx`
