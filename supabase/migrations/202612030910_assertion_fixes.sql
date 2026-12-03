-- ===================================================================
-- Two checks in production-assertions.sql that a fresh replay of every
-- migration still failed (2026-12-03).
--
-- 14: synthesis_questions (202609210910) has two foreign keys with no
--     leading-column index, so deleting a deck or a drill scans the table.
-- 19: both batch_grade_owned_cards overloads (202609271000) keep Postgres's
--     default EXECUTE grant to PUBLIC, which `anon` inherits; 202611130900
--     revokes only `anon`'s own grant. The app calls neither.
--
-- Safe for deployed code (docs/runbooks/migrations.md): two indexes, and a
-- signed-out revoke on two functions the app does not call.
-- `authenticated` and `service_role` keep their grants.
-- ===================================================================

create index if not exists synthesis_questions_deck_fk_idx
  on public.synthesis_questions (deck_id);

create index if not exists synthesis_questions_drill_fk_idx
  on public.synthesis_questions (drill_id);

revoke execute on function public.batch_grade_owned_cards(uuid, jsonb[]) from public, anon;
revoke execute on function public.batch_grade_owned_cards(uuid, jsonb[], uuid) from public, anon;
