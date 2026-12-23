-- 이게 왜 SSR: 서버 전체. Supabase SQL 편집기에 그대로 붙여 넣고 실행합니다.
-- 표는 바깥에 열지 않는 ssr 스키마에 두고, 브라우저는 맨 아래 public 함수로만 드나듭니다.
-- 다시 실행해도 카드와 기록은 지워지지 않습니다.

create schema if not exists ssr;
revoke all on schema ssr from public;

-- ───────── 표 ─────────
create table if not exists ssr.players(
  id uuid primary key default gen_random_uuid(),
  token bytea not null unique,              -- 브라우저가 가진 비밀 번호의 sha256 (원본은 저장하지 않음)
  tickets int not null default 10 check (tickets between 0 and 99),
  job bigint, banned boolean not null default false,
  created_at timestamptz not null default now()
);
create table if not exists ssr.cards(
  id bigint generated always as identity primary key,
  stage smallint not null default 1,        -- 1 이름 기다림, 2 스킬 기다림, 3 완성
  strokes jsonb not null,                   -- [[색 번호, 굵기×10, x, y, x, y, …], …] 좌표는 0~500
  grade text not null check (grade in ('N','R','SR','SSR')),
  name text, skill text, effect text, fortune text,
  by1 text, by2 text, by3 text,             -- 카드에 적히는 닉네임
  u1 uuid, u2 uuid, u3 uuid,                -- 만든 사람 (셋이 서로 달라야 함)
  seed boolean not null default false,      -- 운영자가 넣은 견본
  hidden boolean not null default false,
  reports int not null default 0, skips int not null default 0,
  claimed_by uuid, claimed_until timestamptz,
  rnd double precision not null default random(),
  created_at timestamptz not null default now(), done_at timestamptz
);
create index if not exists cards_wait on ssr.cards(stage, skips, id) where stage < 3 and not hidden;
create index if not exists cards_draw on ssr.cards(grade, rnd) where stage = 3 and not hidden;
create index if not exists cards_u1 on ssr.cards(u1);
create index if not exists cards_u2 on ssr.cards(u2);
create index if not exists cards_u3 on ssr.cards(u3);
create index if not exists cards_rep on ssr.cards(reports desc, id desc) where reports > 0;
create table if not exists ssr.pulls(
  player uuid not null references ssr.players on delete cascade,
  card bigint not null references ssr.cards on delete cascade,
  n int not null default 1, last_at timestamptz not null default now(),
  primary key (player, card)
);
create index if not exists pulls_card on ssr.pulls(card);
create index if not exists pulls_last on ssr.pulls(player, last_at desc);
create table if not exists ssr.reports(
  card bigint not null references ssr.cards on delete cascade, who text not null,
  at timestamptz not null default now(), primary key (card, who)
);
create table if not exists ssr.hits(k text, m timestamptz, n int not null default 1, primary key (k, m));
create table if not exists ssr.banned_words(w text primary key);
create table if not exists ssr.config(
  one boolean primary key default true check (one),
  open boolean not null default true,       -- false 면 점검 중
  admin bytea,                              -- 관리자 열쇠의 sha256
  salt text not null default gen_random_uuid()::text,
  done int not null default 0, w1 int not null default 0, w2 int not null default 0,
  stat_at timestamptz not null default '2000-01-01'
);
insert into ssr.config default values on conflict do nothing;
insert into ssr.banned_words(w) values
 ('씨발'),('시발놈'),('시발년'),('ㅅㅂ'),('ㅆㅂ'),('병신'),('ㅂㅅ'),('좆'),('개새끼'),('썅'),('느금'),('니애미'),('니엄마'),('엠창'),
 ('섹스'),('야동'),('강간'),('몰카'),('로리콘'),('자살'),('자해'),('한남충'),('김치녀'),('된장녀'),('짱깨'),('쪽바리'),('깜둥이'),('홍어'),
 ('死ね'),('殺す'),('セックス'),('レイプ'),('チョン'),
 ('fuck'),('nigger'),('nigga'),('faggot'),('rape'),('porn'),('killyourself')
on conflict do nothing;

-- 표는 함수 말고는 아무도 못 읽음
do $$ declare t text; begin
  for t in select tablename from pg_tables where schemaname = 'ssr' loop
    execute format('alter table ssr.%I enable row level security', t);
    execute format('revoke all on ssr.%I from public, anon, authenticated', t);
  end loop; end $$;

-- ───────── 안쪽 도우미 ─────────
create or replace function ssr.fail(code text) returns void language plpgsql as $$
begin raise exception using errcode = 'P0001', message = code; end $$;

-- 접속 주소는 그대로 두지 않고 날마다 바뀌는 값으로 뭉갬
create or replace function ssr.who() returns text language plpgsql stable set search_path = ssr, pg_temp as $$
declare h json := nullif(current_setting('request.headers', true), '')::json; ip text;
begin
  ip := coalesce(h->>'cf-connecting-ip', split_part(h->>'x-forwarded-for', ',', 1), 'local');
  return left(encode(sha256(convert_to(ip || current_date || (select salt from config), 'UTF8')), 'hex'), 24);
end $$;

-- 1분에 몇 번까지
create or replace function ssr.limit_rate(what text, max_n int) returns void language plpgsql set search_path = ssr, pg_temp as $$
declare c int;
begin
  insert into hits as h (k, m) values (what || ':' || who(), date_trunc('minute', now()))
  on conflict (k, m) do update set n = h.n + 1 returning h.n into c;
  if c > max_n then perform fail('too_fast'); end if;
  if random() < .005 then delete from hits where m < now() - interval '10 minutes'; end if;
end $$;

create or replace function ssr.me(p_token uuid) returns ssr.players language plpgsql set search_path = ssr, pg_temp as $$
declare p players;
begin
  if not (select open from config) then perform fail('closed'); end if;
  select * into p from players where token = sha256(convert_to(p_token::text, 'UTF8'));
  if p.id is null then perform fail('no_player'); end if;
  if p.banned then perform fail('banned'); end if;
  return p;
end $$;

-- 글 다듬기 + 막을 말 검사
create or replace function ssr.clean(t text, max_len int, need boolean default true) returns text language plpgsql stable set search_path = ssr, pg_temp as $$
declare s text := btrim(regexp_replace(regexp_replace(coalesce(t, ''), '[\u0001-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2060-\u206f\ufeff]', ' ', 'g'), '\s+', ' ', 'g')); q text;
begin
  if s = '' then if need then perform fail('empty'); end if; return null; end if;
  if char_length(s) > max_len then perform fail('too_long'); end if;
  if s ~* 'https?:|www\.|\.(com|net|kr|jp|gg|me|io|org)([^a-z]|$)' then perform fail('link'); end if;
  if s ~ '\d{2,4}[-\s.]?\d{3,4}[-\s.]?\d{4}|\S+@\S+|(^|\s)@\w{3,}' then perform fail('contact'); end if;
  q := lower(regexp_replace(s, '[\s\.\,\-_~!\*\^0-9''"/|]', '', 'g'));
  if exists (select 1 from banned_words where position(w in q) > 0) then perform fail('bad_word'); end if;
  return s;
end $$;

-- 쓸 수 없는 닉네임은 되돌려 보내지 않고 기본 이름으로 바꿈
create or replace function ssr.nickname(t text) returns text language plpgsql stable set search_path = ssr, pg_temp as $$
begin return coalesce(clean(t, 8, false), '지나가던 오타쿠'); exception when others then return '지나가던 오타쿠'; end $$;

create or replace function ssr.roll() returns text language sql volatile as
$$ select case when r < .40 then 'N' when r < .70 then 'R' when r < .90 then 'SR' else 'SSR' end from (select random() r) x $$;

create or replace function ssr.show(c ssr.cards) returns jsonb language sql stable as $$
  select jsonb_strip_nulls(jsonb_build_object('id', c.id, 'st', c.stage, 's', c.strokes,
    'g', case when c.stage > 1 then c.grade end, 'n', c.name, 'k', c.skill, 'e', c.effect, 'f', c.fortune, 'seed', nullif(c.seed, false)))
    || jsonb_build_object('by', jsonb_build_array(coalesce(c.by1, ''), coalesce(c.by2, ''), coalesce(c.by3, ''))) $$;

create or replace function ssr.check_strokes(j jsonb) returns void language plpgsql immutable set search_path = ssr, pg_temp as $$
declare n int; bad int;
begin
  if j is null or jsonb_typeof(j) <> 'array' then perform fail('bad_drawing'); end if;
  if pg_column_size(j) > 120000 or octet_length(j::text) > 60000 then perform fail('big_drawing'); end if;
  n := jsonb_array_length(j);
  if n < 1 then perform fail('empty'); end if;
  if n > 400 then perform fail('big_drawing'); end if;
  select count(*) into bad from jsonb_array_elements(j) s
    where jsonb_typeof(s) <> 'array' or jsonb_array_length(s) < 4 or jsonb_array_length(s) % 2 = 1;
  if bad > 0 then perform fail('bad_drawing'); end if;
  select count(*) into bad from jsonb_array_elements(j) s, jsonb_array_elements(s) with ordinality v(x, i)
    where jsonb_typeof(x) <> 'number' or x::text !~ '^\d{1,3}$'
       or x::text::int > case i when 1 then 11 when 2 then 200 else 500 end;
  if bad > 0 then perform fail('bad_drawing'); end if;
end $$;

create or replace function ssr.pay(p uuid) returns int language sql set search_path = ssr, pg_temp as
$$ update players set tickets = least(99, tickets + 1), job = null where id = p returning tickets $$;

create or replace function ssr.admin(p_key text) returns void language plpgsql set search_path = ssr, pg_temp as $$
begin
  perform limit_rate('admin', 60);
  if (select admin from config) is distinct from sha256(convert_to(coalesce(p_key, ''), 'UTF8')) or length(coalesce(p_key, '')) < 12 then perform fail('no_admin'); end if;
end $$;

-- ───────── 바깥에서 부르는 함수 ─────────
-- 들어오기: 처음이면 뽑기권 10장과 함께 자리를 만듦
create or replace function public.ssr_join(p_token uuid) returns jsonb language plpgsql security definer set search_path = ssr, pg_temp as $$
declare p players; c config;
begin
  if not (select open from config) then perform fail('closed'); end if;
  select * into p from players where token = sha256(convert_to(p_token::text, 'UTF8'));
  if p.id is null then
    perform limit_rate('join', 30);
    insert into players(token) values (sha256(convert_to(p_token::text, 'UTF8')))
      on conflict (token) do update set banned = players.banned returning * into p;
  end if;
  if p.banned then perform fail('banned'); end if;
  if (select stat_at from config) < now() - interval '30 seconds' and pg_try_advisory_xact_lock(18) then
    update config set stat_at = now(),
      done = (select count(*) from cards where stage = 3 and not hidden),
      w1 = (select count(*) from cards where stage = 1 and not hidden),
      w2 = (select count(*) from cards where stage = 2 and not hidden)
      where one; -- Supabase 는 where 없는 update 를 거절함
  end if;
  select * into c from config;
  return jsonb_build_object('t', p.tickets, 'done', c.done, 'w1', c.w1, 'w2', c.w2);
end $$;

-- 일감 받기: 내가 손대지 않은 카드 하나를 90초 동안 맡음. 없으면 null
create or replace function public.ssr_take(p_token uuid, p_kind text, p_skip bigint default null) returns jsonb language plpgsql security definer set search_path = ssr, pg_temp as $$
declare p players := me(p_token); c cards; st int := case p_kind when 'name' then 1 when 'skill' then 2 end;
begin
  if st is null then perform fail('bad_kind'); end if;
  perform limit_rate('take', 40);
  if p.job is not null then
    update cards set claimed_by = null, claimed_until = null, skips = skips + (case when id = p_skip then 1 else 0 end) where id = p.job and claimed_by = p.id;
  end if;
  select * into c from cards where stage = st and not hidden and skips < 12
    and (claimed_until is null or claimed_until < now())
    and u1 is distinct from p.id and u2 is distinct from p.id and id is distinct from p_skip
    order by skips, id limit 1 for update skip locked;
  if c.id is null then update players set job = null where id = p.id; return null; end if;
  update cards set claimed_by = p.id, claimed_until = now() + interval '90 seconds' where id = c.id;
  update players set job = c.id where id = p.id;
  return show(c) || jsonb_build_object('g', c.grade);
end $$;

create or replace function public.ssr_draw(p_token uuid, p_strokes jsonb, p_nick text) returns jsonb language plpgsql security definer set search_path = ssr, pg_temp as $$
declare p players := me(p_token); c cards; nick text := nickname(p_nick);
begin
  perform limit_rate('work', 20); perform check_strokes(p_strokes);
  insert into cards(strokes, grade, by1, u1) values (p_strokes, roll(), nick, p.id) returning * into c;
  return jsonb_build_object('t', pay(p.id), 'card', show(c));
end $$;

create or replace function ssr.held(p_id bigint, p uuid, st int) returns ssr.cards language plpgsql set search_path = ssr, pg_temp as $$
declare c cards;
begin
  select * into c from cards where id = p_id for update;
  if c.id is null or c.stage <> st or c.hidden or c.claimed_by is distinct from p or c.claimed_until < now() then perform fail('late'); end if;
  return c;
end $$;

create or replace function public.ssr_name(p_token uuid, p_id bigint, p_name text, p_nick text) returns jsonb language plpgsql security definer set search_path = ssr, pg_temp as $$
declare p players := me(p_token); c cards := held(p_id, p.id, 1); nm text := clean(p_name, 16); nick text := nickname(p_nick);
begin
  perform limit_rate('work', 20);
  update cards set stage = 2, name = nm, by2 = nick, u2 = p.id, skips = 0, claimed_by = null, claimed_until = null where id = c.id returning * into c;
  return jsonb_build_object('t', pay(p.id), 'card', show(c));
end $$;

create or replace function public.ssr_skill(p_token uuid, p_id bigint, p_skill text, p_effect text, p_fortune text, p_nick text) returns jsonb language plpgsql security definer set search_path = ssr, pg_temp as $$
declare p players := me(p_token); c cards := held(p_id, p.id, 2);
  k text := clean(p_skill, 12); e text := clean(p_effect, 40); f text := clean(p_fortune, 40); nick text := nickname(p_nick);
begin
  perform limit_rate('work', 20);
  update cards set stage = 3, skill = k, effect = e, fortune = f, by3 = nick, u3 = p.id, skips = 0, claimed_by = null, claimed_until = null, done_at = now() where id = c.id returning * into c;
  return jsonb_build_object('t', pay(p.id), 'card', show(c));
end $$;

-- 뽑기: 등급을 먼저 정하고 그 등급의 완성 카드 중 하나
create or replace function public.ssr_pull(p_token uuid, p_n int) returns jsonb language plpgsql security definer set search_path = ssr, pg_temp as $$
declare p players := me(p_token); left_t int; g text; c cards; out jsonb := '[]'; r double precision;
begin
  if p_n is null or p_n not between 1 and 10 then perform fail('bad_kind'); end if;
  perform limit_rate('pull', 40);
  update players set tickets = tickets - p_n where id = p.id and tickets >= p_n returning tickets into left_t;
  if left_t is null then perform fail('no_ticket'); end if;
  for i in 1..p_n loop
    g := roll(); r := random();
    select * into c from cards where stage = 3 and not hidden and grade = g and rnd >= r order by rnd limit 1;
    if c.id is null then select * into c from cards where stage = 3 and not hidden and grade = g order by rnd limit 1; end if;
    if c.id is null then select * into c from cards where stage = 3 and not hidden order by random() limit 1; end if;
    if c.id is null then perform fail('no_cards'); end if;
    insert into pulls as x (player, card) values (p.id, c.id) on conflict (player, card) do update set n = x.n + 1, last_at = clock_timestamp();
    out := out || show(c);
  end loop;
  return jsonb_build_object('t', left_t, 'cards', out);
end $$;

-- 도감과 내가 손댄 카드 (24장씩)
create or replace function public.ssr_dex(p_token uuid, p_from int default 0) returns jsonb language plpgsql security definer set search_path = ssr, pg_temp as $$
declare p players := me(p_token);
begin
  perform limit_rate('dex', 60);
  return jsonb_build_object('total', (select count(*) from pulls x join cards c on c.id = x.card and not c.hidden where x.player = p.id),
    'cards', coalesce((select jsonb_agg(show(c) || jsonb_build_object('x', y.n) order by y.last_at desc, y.card desc) from
      (select x.* from pulls x join cards h on h.id = x.card and not h.hidden where x.player = p.id order by x.last_at desc, x.card desc offset greatest(0, p_from) limit 24) y join cards c on c.id = y.card), '[]'));
end $$;

create or replace function public.ssr_mine(p_token uuid, p_from int default 0) returns jsonb language plpgsql security definer set search_path = ssr, pg_temp as $$
declare p players := me(p_token);
begin
  perform limit_rate('dex', 60);
  return jsonb_build_object('total', (select count(*) from cards where not hidden and (u1 = p.id or u2 = p.id or u3 = p.id)),
    'cards', coalesce((select jsonb_agg(show(c) || jsonb_build_object('p', (select count(*) from pulls where card = c.id)) order by c.id desc) from cards c
      where c.id in (select id from cards where not hidden and (u1 = p.id or u2 = p.id or u3 = p.id) order by id desc offset greatest(0, p_from) limit 24)), '[]'));
end $$;

-- 링크로 들어온 카드 한 장
create or replace function public.ssr_card(p_id bigint) returns jsonb language plpgsql security definer set search_path = ssr, pg_temp as $$
declare c cards;
begin
  if not (select open from config) then perform fail('closed'); end if;
  perform limit_rate('card', 60);
  select * into c from cards where id = p_id and stage = 3 and not hidden;
  return case when c.id is not null then show(c) end;
end $$;

-- 신고: 같은 곳에서는 한 번만 셈. 완성 전 2번, 완성 뒤 3번이면 저절로 숨김
create or replace function public.ssr_report(p_token uuid, p_id bigint) returns void language plpgsql security definer set search_path = ssr, pg_temp as $$
declare p players := me(p_token);
begin
  perform limit_rate('report', 10);
  insert into reports(card, who) select id, who() from cards where id = p_id on conflict do nothing;
  if found then update cards set reports = reports + 1, hidden = hidden or (not seed and reports + 1 >= case when stage < 3 then 2 else 3 end) where id = p_id; end if;
end $$;

-- ───────── 관리자 ─────────
create or replace function public.ssr_admin_list(p_key text, p_what text, p_from int default 0) returns jsonb language plpgsql security definer set search_path = ssr, pg_temp as $$
begin
  perform admin(p_key);
  return jsonb_build_object('open', (select open from config), 'players', (select count(*) from players),
    'counts', (select jsonb_build_object('w1', count(*) filter (where stage = 1 and not hidden), 'w2', count(*) filter (where stage = 2 and not hidden), 'done', count(*) filter (where stage = 3 and not hidden), 'hidden', count(*) filter (where hidden), 'reported', count(*) filter (where reports > 0 and not hidden)) from cards),
    'cards', coalesce((select jsonb_agg(show(c) || jsonb_build_object('g', c.grade, 'r', c.reports, 'hidden', c.hidden, 'at', c.created_at)) from
      (select * from cards where case p_what when 'reported' then reports > 0 and not hidden when 'hidden' then hidden else not hidden end
       order by case when p_what = 'reported' then reports end desc nulls last, id desc offset greatest(0, p_from) limit 30) c), '[]'));
end $$;
create or replace function public.ssr_admin_hide(p_key text, p_id bigint, p_hidden boolean) returns void language plpgsql security definer set search_path = ssr, pg_temp as $$
begin
  perform admin(p_key);
  update cards set hidden = p_hidden, reports = case when p_hidden then reports else 0 end where id = p_id;
  if not p_hidden then delete from reports where card = p_id; end if;
end $$;
-- 카드의 1·2·3번째 사람을 막고 그 사람이 손댄 카드를 전부 숨김
create or replace function public.ssr_admin_ban(p_key text, p_id bigint, p_part int) returns int language plpgsql security definer set search_path = ssr, pg_temp as $$
declare u uuid; k int;
begin
  perform admin(p_key);
  select case p_part when 1 then u1 when 2 then u2 when 3 then u3 end into u from cards where id = p_id;
  if u is null then return 0; end if;
  update players set banned = true where id = u;
  update cards set hidden = true where not hidden and (u1 = u or u2 = u or u3 = u); get diagnostics k = row_count; return k;
end $$;
create or replace function public.ssr_admin_open(p_key text, p_open boolean) returns void language plpgsql security definer set search_path = ssr, pg_temp as $$
begin perform admin(p_key); update config set open = p_open where one; end $$;
create or replace function public.ssr_admin_word(p_key text, p_word text) returns void language plpgsql security definer set search_path = ssr, pg_temp as $$
declare q text := lower(regexp_replace(p_word, '[\s\.\,\-_~!\*\^0-9''"/|]', '', 'g'));
begin perform admin(p_key); if length(q) < 2 then perform fail('empty'); end if; insert into banned_words values (q) on conflict do nothing; end $$;

-- ───────── 권한: ssr_ 로 시작하는 public 함수만 열어 둠 ─────────
do $$ declare f regprocedure; begin
  for f in select p.oid::regprocedure from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'ssr' loop
    execute format('revoke all on function %s from public, anon, authenticated', f);
  end loop;
  for f in select p.oid::regprocedure from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname like 'ssr\_%' loop
    execute format('revoke all on function %s from public', f);
    execute format('grant execute on function %s to anon, authenticated', f);
  end loop; end $$;
notify pgrst, 'reload schema';
