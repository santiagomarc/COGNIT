-- ===================================================================
-- A day is the user's day, on Stats and Insights too (follows
-- 202611100900). get_analytics_snapshot (weekly retention, effort per day,
-- upcoming load) and get_synthesis_insights (links per day) still cut days at
-- UTC midnight, which is 8 am in UTC+8.
--
-- Expand-only (docs/runbooks/migrations.md): each gets a second signature
-- taking the user's IANA zone, `p_tz`, which has no default, so calls without
-- it still reach the old function. Everything else in the bodies is unchanged.
-- The app falls back to the old signatures until this is pushed.
-- ===================================================================

-- ── 1. get_analytics_snapshot(p_tz, p_now, p_days) ───────────────────
create or replace function public.get_analytics_snapshot(
  p_tz text,
  p_now timestamptz default now(),
  p_days integer default 90
)
returns jsonb
language sql
stable
security invoker
set search_path = public
as $$
  with me as (
    select (select auth.uid()) as uid
  ),
  owned_cards as (
    select c.id, c.deck_id, c.state, c.interval, c.ease_factor, c.repetition_count,
           c.next_review_at, c.last_review_at, c.topic_tags
      from public.cards c
      join public.decks d on d.id = c.deck_id
     where d.user_id = (select uid from me)
  ),
  logs as (
    select l.card_id, l.grade, l.review_duration_ms, l.created_at,
           (l.created_at at time zone p_tz)::date as day
      from public.study_logs l
     where l.user_id = (select uid from me)
       and l.created_at >= p_now - make_interval(days => greatest(7, coalesce(p_days, 90)))
       and l.created_at <= p_now
  ),
  -- Per-card log aggregates, computed once so topic_mastery is one join, not
  -- two correlated subqueries per card × tag.
  card_logs as (
    select card_id,
           count(*)::integer as reviews,
           count(*) filter (where grade = 0)::integer as lapses
      from logs
     group by card_id
  ),
  retention_weekly as (
    select date_trunc('week', l.created_at at time zone p_tz)::date as week_start,
           count(*)::integer as reviews,
           (count(*) filter (where l.grade >= 3))::double precision / nullif(count(*), 0) as pass_rate,
           avg(l.review_duration_ms)::integer as mean_ms
      from logs l
      join owned_cards c on c.id = l.card_id
     where c.repetition_count > 0
     group by week_start
  ),
  load_30d as (
    select (next_review_at at time zone p_tz)::date as due_date, count(*)::integer as cards
      from owned_cards
     where state <> 'new'
       and next_review_at > p_now
       and next_review_at < p_now + interval '30 days'
     group by due_date
  ),
  retrievability as (
    select c.id, c.deck_id,
           power(0.9, extract(epoch from (p_now - c.last_review_at)) / 86400.0 / greatest(c.interval, 1)) as r
      from owned_cards c
     where c.state = 'review' and c.last_review_at is not null
  ),
  r_buckets as (
    -- width_bucket over [0, 1] in ten steps; r = 1 lands in bucket 10, not 11.
    select least(10, width_bucket(r, 0, 1, 10)) as bucket, count(*)::integer as cards
      from retrievability
     group by 1
  ),
  at_risk_by_deck as (
    select deck_id, count(*)::integer as cards
      from retrievability
     where r < 0.8
     group by deck_id
     order by cards desc
     limit 1
  ),
  topic_rows as (
    select t.tag, c.id, c.deck_id, c.ease_factor, c.state,
           coalesce(m.correct, false) as mastered,
           coalesce(cl.lapses, 0) as lapses,
           coalesce(cl.reviews, 0) as reviews
      from owned_cards c
      cross join lateral unnest(coalesce(c.topic_tags, '{}'::text[])) as t(tag)
      left join public.card_mastery_state m
        on m.card_id = c.id and m.user_id = (select uid from me)
      left join card_logs cl on cl.card_id = c.id
     where t.tag is not null and btrim(t.tag) <> ''
  ),
  topic_mastery as (
    select tag,
           count(*)::integer as cards,
           avg(ease_factor)::double precision as mean_ease,
           (sum(lapses))::double precision / nullif(sum(reviews), 0) as lapse_rate,
           (count(*) filter (where mastered))::double precision / count(*) as mastered_share,
           (count(*) filter (where state = 'new'))::integer as unseen,
           mode() within group (order by deck_id) as deck_id
      from topic_rows
     group by tag
    having count(*) >= 3
  ),
  effort as (
    select day,
           round((sum(review_duration_ms) / 60000.0)::numeric, 1) as minutes,
           count(*)::integer as reviews
      from logs
     group by day
  ),
  intervals as (
    select case
             when state = 'new' then 'new'
             when interval < 1 then 'learning'
             when interval < 7 then '1-6d'
             when interval < 30 then '7-29d'
             when interval < 90 then '30-89d'
             else '90d+'
           end as band,
           count(*)::integer as cards
      from owned_cards
     group by 1
  )
  select jsonb_build_object(
    'generated_at', p_now,
    'retention_weekly', coalesce((select jsonb_agg(to_jsonb(r) order by r.week_start) from retention_weekly r), '[]'::jsonb),
    'load_30d',         coalesce((select jsonb_agg(to_jsonb(l) order by l.due_date) from load_30d l), '[]'::jsonb),
    'retrievability',   coalesce((select jsonb_agg(to_jsonb(b) order by b.bucket) from r_buckets b), '[]'::jsonb),
    'topic_mastery',    coalesce((select jsonb_agg(to_jsonb(t) order by t.lapse_rate desc nulls last, t.cards desc) from topic_mastery t), '[]'::jsonb),
    'effort',           coalesce((select jsonb_agg(to_jsonb(e) order by e.day) from effort e), '[]'::jsonb),
    'intervals',        coalesce((select jsonb_agg(to_jsonb(i)) from intervals i), '[]'::jsonb),
    'totals', jsonb_build_object(
      'cards',        (select count(*) from owned_cards),
      'review_state', (select count(*) from owned_cards where state = 'review'),
      'mean_r_now',   (select avg(r) from retrievability),
      'at_risk_now',  (select count(*) from retrievability where r < 0.8),
      'at_risk_deck_id', (select deck_id from at_risk_by_deck),
      'reviews_in_window', (select count(*) from logs)
    )
  );
$$;

revoke all on function public.get_analytics_snapshot(text, timestamptz, integer) from public;
revoke execute on function public.get_analytics_snapshot(text, timestamptz, integer) from anon;
grant execute on function public.get_analytics_snapshot(text, timestamptz, integer) to authenticated;
grant execute on function public.get_analytics_snapshot(text, timestamptz, integer) to service_role;

-- ── 2. get_synthesis_insights(p_deck_id, p_tz, p_now) ────────────────
create or replace function public.get_synthesis_insights(
  p_deck_id uuid,
  p_tz text,
  p_now timestamptz default now()
)
returns jsonb
language sql
stable
security invoker
set search_path = public
as $$
  with me as (
    select (select auth.uid()) as uid
  ),
  attempts as (
    select a.id, a.drill_id, a.verdict, a.coverage, a.contradictions, a.outside_claims,
           a.missing_card_ids, a.contradicted_card_ids, a.confidence, a.duration_ms, a.created_at
      from public.synthesis_attempts a
     where a.deck_id = p_deck_id
       and a.user_id = (select uid from me)
  ),
  recent as (
    select * from attempts where created_at >= p_now - interval '30 days'
  ),
  signals as (
    select m.card_id, 'missing'::text as kind, a.created_at
      from attempts a
      cross join lateral unnest(a.missing_card_ids) as m(card_id)
    union all
    select c.card_id, 'contradicted'::text as kind, a.created_at
      from attempts a
      cross join lateral unnest(a.contradicted_card_ids) as c(card_id)
  ),
  weak as (
    select s.card_id,
           count(*) filter (where s.kind = 'missing') as missing,
           count(*) filter (where s.kind = 'contradicted') as contradicted,
           max(s.created_at) as last_at
      from signals s
     group by s.card_id
    having count(*) >= 2
  ),
  formats as (
    select d.format,
           count(*) as attempts,
           count(*) filter (where a.verdict = 'sound') as sound
      from attempts a
      join public.synthesis_drills d on d.id = a.drill_id
     where a.verdict <> 'off_target'
     group by d.format
  ),
  kinds as (
    select entry ->> 'kind' as kind, count(*) as n
      from recent r
      cross join lateral jsonb_array_elements(coalesce(r.contradictions, '[]'::jsonb)) as entry
     group by entry ->> 'kind'
  ),
  attempt_links as (
    select a.id,
           (a.created_at at time zone p_tz)::date as day,
           (select count(*)
              from jsonb_array_elements(coalesce(a.coverage, '[]'::jsonb)) as e
             where e ->> 'status' = 'covered') as covered,
           jsonb_array_length(coalesce(a.coverage, '[]'::jsonb)) as total
      from attempts a
  ),
  days as (
    select generate_series(
             (date_trunc('day', p_now at time zone p_tz) - interval '29 days')::date,
             (p_now at time zone p_tz)::date,
             interval '1 day'
           )::date as day
  ),
  daily as (
    select dy.day,
           count(al.id) as attempts,
           coalesce(sum(al.covered), 0) as links_covered,
           coalesce(sum(al.total), 0) as links_total
      from days dy
      left join attempt_links al on al.day = dy.day
     group by dy.day
  ),
  history as (
    select a.id as attempt_id,
           a.drill_id,
           d.prompt_text,
           d.format,
           a.verdict,
           (select count(*)
              from jsonb_array_elements(coalesce(a.coverage, '[]'::jsonb)) as e
             where e ->> 'status' = 'covered') as links_covered,
           jsonb_array_length(coalesce(d.required_links, '[]'::jsonb)) as links_total,
           a.duration_ms,
           a.created_at
      from attempts a
      join public.synthesis_drills d on d.id = a.drill_id
     order by a.created_at desc
     limit 20
  )
  select jsonb_build_object(
    'attempt_count', (select count(*) from attempts),
    'weak_links', coalesce((
      select jsonb_agg(jsonb_build_object(
               'card_id', w.card_id,
               'term', c.front,
               'missing', w.missing,
               'contradicted', w.contradicted,
               'last_at', w.last_at
             ) order by w.contradicted desc, w.missing desc, w.last_at desc)
        from weak w
        join public.cards c on c.id = w.card_id and c.deck_id = p_deck_id
    ), '[]'::jsonb),
    'format_rates', coalesce((
      select jsonb_agg(jsonb_build_object('format', f.format, 'attempts', f.attempts, 'sound', f.sound)
                       order by f.attempts desc)
        from formats f
    ), '[]'::jsonb),
    'outside_claims_30d', (
      select coalesce(sum(jsonb_array_length(coalesce(r.outside_claims, '[]'::jsonb))), 0) from recent r
    ),
    'misconceptions_30d', coalesce((
      select jsonb_object_agg(k.kind, k.n) from kinds k where k.kind is not null
    ), '{}'::jsonb),
    'calibration_30d', (
      select case
               when count(*) = 0 then null
               else (count(*) filter (
                       where r.confidence = 2
                          or (r.confidence = 3 and r.verdict = 'sound')
                          or (r.confidence = 1 and r.verdict <> 'sound')
                     ))::numeric / count(*)
             end
        from recent r
       where r.confidence is not null
         and r.verdict <> 'off_target'
    ),
    'daily', coalesce((
      select jsonb_agg(jsonb_build_object(
               'date', d.day,
               'attempts', d.attempts,
               'links_covered', d.links_covered,
               'links_total', d.links_total
             ) order by d.day)
        from daily d
    ), '[]'::jsonb),
    'history', coalesce((
      select jsonb_agg(to_jsonb(h) order by h.created_at desc) from history h
    ), '[]'::jsonb)
  );
$$;

revoke all on function public.get_synthesis_insights(uuid, text, timestamptz) from public;
revoke execute on function public.get_synthesis_insights(uuid, text, timestamptz) from anon;
grant execute on function public.get_synthesis_insights(uuid, text, timestamptz) to authenticated;
grant execute on function public.get_synthesis_insights(uuid, text, timestamptz) to service_role;
