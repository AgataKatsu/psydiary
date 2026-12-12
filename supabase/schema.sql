-- «Дневник»: схема базы для Supabase (часть Б).
-- Запускать целиком в Dashboard → SQL Editor → New query. Можно запускать повторно.
-- Принцип: «по умолчанию доступа нет». Все таблицы под RLS; роли anon (без входа) права не получают.
-- Все примеры и тестовые данные вымышленные. Ключ service_role в приложение не кладём никогда.

-- =========================================================
-- 1. Таблицы
-- =========================================================

-- Профиль: роль выбирается при регистрации и потом не меняется (право на изменение столбца role не выдаётся).
create table if not exists public.profiles (
  id           uuid primary key references auth.users (id) on delete cascade,
  role         text not null check (role in ('client', 'therapist')),
  display_name text not null default '' check (char_length(display_name) <= 100),
  created_at   timestamptz not null default now()
);

-- Записи-ситуации клиента (8 полей из PRD). Статус записи не хранится: вычисляется в приложении.
create table if not exists public.entries (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null default auth.uid() references auth.users (id) on delete cascade,
  date            date not null,
  time            text not null default '00:00' check (time ~ '^[0-2][0-9]:[0-5][0-9]$'),
  situation       text not null default '' check (char_length(situation) <= 20000),
  thoughts        text not null default '' check (char_length(thoughts) <= 20000),
  feelings        text not null default '' check (char_length(feelings) <= 20000),
  body_sensations text not null default '' check (char_length(body_sensations) <= 20000),
  urge            text not null default '' check (char_length(urge) <= 20000),
  actions         text not null default '' check (char_length(actions) <= 20000),
  notes           text not null default '' check (char_length(notes) <= 20000),
  status_override text check (status_override in ('done', 'not_done')),
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create index if not exists entries_user_date_idx on public.entries (user_id, date);

create table if not exists public.gratitudes (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  date       date not null,
  text       text not null check (char_length(text) between 1 and 2000),
  created_at timestamptz not null default now()
);
create index if not exists gratitudes_user_date_idx on public.gratitudes (user_id, date);

-- Доступ психолога к дневнику клиента. Пишется только функциями ниже (create_share_code, redeem_share, revoke_share).
-- Доступ действует, пока клиент сам не отзовёт его (срок у активного доступа нет). Срок есть только у кода-приглашения.
create table if not exists public.shares (
  id           uuid primary key default gen_random_uuid(),
  client_id    uuid not null references auth.users (id) on delete cascade,
  therapist_id uuid references auth.users (id) on delete cascade,
  code_hash    text not null,
  status       text not null default 'pending' check (status in ('pending', 'active', 'revoked')),
  expires_at   timestamptz not null,
  created_at   timestamptz not null default now(),
  revoked_at   timestamptz
);
create index if not exists shares_client_idx on public.shares (client_id);
create index if not exists shares_therapist_idx on public.shares (therapist_id);
create index if not exists shares_code_idx on public.shares (code_hash) where status = 'pending';
-- Одна активная связь на пару клиент–психолог
create unique index if not exists shares_one_active_idx on public.shares (client_id, therapist_id) where status = 'active';

-- Заметки психолога к записи клиента: два поля на запись (для клиента / только психологу),
-- поэтому не больше одной строки на сочетание (запись, психолог, видимость).
create table if not exists public.therapist_notes (
  id                uuid primary key default gen_random_uuid(),
  entry_id          uuid not null references public.entries (id) on delete cascade,
  client_id         uuid not null references auth.users (id) on delete cascade,
  therapist_id      uuid not null default auth.uid() references auth.users (id) on delete cascade,
  text              text not null default '' check (char_length(text) <= 20000),
  visible_to_client boolean not null default false,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  unique (entry_id, therapist_id, visible_to_client)
);
create index if not exists therapist_notes_entry_idx on public.therapist_notes (entry_id);
create index if not exists therapist_notes_client_idx on public.therapist_notes (client_id);

-- Неудачные вводы кода приглашения (для ограничения частоты). Прав на таблицу не выдаётся никому:
-- пишет и читает её только функция redeem_share.
create table if not exists public.share_attempts (
  user_id      uuid not null references auth.users (id) on delete cascade,
  attempted_at timestamptz not null default now()
);
create index if not exists share_attempts_user_idx on public.share_attempts (user_id, attempted_at);

-- =========================================================
-- 2. Вспомогательные функции и триггеры
-- =========================================================

create or replace function public.set_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at = now();
  return new;
end $$;

drop trigger if exists entries_set_updated_at on public.entries;
create trigger entries_set_updated_at before update on public.entries
  for each row execute function public.set_updated_at();

drop trigger if exists therapist_notes_set_updated_at on public.therapist_notes;
create trigger therapist_notes_set_updated_at before update on public.therapist_notes
  for each row execute function public.set_updated_at();

-- Профиль создаётся при регистрации. Роль берём из данных регистрации, допустимы только client и therapist.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_role text := coalesce(new.raw_user_meta_data ->> 'role', 'client');
begin
  if v_role not in ('client', 'therapist') then
    v_role := 'client';
  end if;
  insert into public.profiles (id, role, display_name)
  values (new.id, v_role, left(coalesce(new.raw_user_meta_data ->> 'display_name', ''), 100));
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- client_id заметки всегда берётся из записи (подделать нельзя)
create or replace function public.therapist_notes_fill_client()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  select e.user_id into new.client_id from public.entries e where e.id = new.entry_id;
  if new.client_id is null then
    raise exception 'entry_not_found';
  end if;
  return new;
end $$;

drop trigger if exists therapist_notes_fill_client_trg on public.therapist_notes;
create trigger therapist_notes_fill_client_trg before insert on public.therapist_notes
  for each row execute function public.therapist_notes_fill_client();

-- Роль вошедшего
create or replace function public.my_role()
returns text language sql stable security definer set search_path = '' as $$
  select role from public.profiles where id = auth.uid()
$$;

-- Есть ли у вошедшего психолога активный доступ к дневнику этого клиента
create or replace function public.is_active_therapist_of(p_client uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.shares s
    where s.client_id = p_client and s.therapist_id = auth.uid() and s.status = 'active'
  )
$$;

-- Есть ли активная связь между вошедшим и другим пользователем (в любую сторону): чтобы видеть имя друг друга
create or replace function public.has_active_share_with(p_other uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.shares s
    where s.status = 'active'
      and ((s.client_id = auth.uid() and s.therapist_id = p_other)
        or (s.therapist_id = auth.uid() and s.client_id = p_other))
  )
$$;

-- =========================================================
-- 3. Приглашение психолога: код создаёт клиент, вводит психолог
-- =========================================================

-- Клиент создаёт одноразовый код на 48 часов. Открытый код возвращается один раз, в базе только хеш.
-- Прежние неиспользованные коды этого клиента отзываются.
create or replace function public.create_share_code()
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_raw  text := upper(encode(extensions.gen_random_bytes(5), 'hex'));
  v_exp  timestamptz := now() + interval '48 hours';
begin
  if auth.uid() is null or public.my_role() is distinct from 'client' then
    raise exception 'not_client';
  end if;
  update public.shares set status = 'revoked', revoked_at = now()
   where client_id = auth.uid() and status = 'pending';
  insert into public.shares (client_id, code_hash, expires_at)
  values (auth.uid(), encode(extensions.digest(v_raw, 'sha256'), 'hex'), v_exp);
  return jsonb_build_object('code', substr(v_raw, 1, 5) || '-' || substr(v_raw, 6, 5), 'expires_at', v_exp);
end $$;

-- Психолог вводит код: связь становится активной.
-- Не больше 10 неверных кодов за 15 минут. Отказ по коду возвращается как {"error": ...}, а не исключением:
-- исключение откатило бы и запись о попытке.
create or replace function public.redeem_share(p_code text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_hash  text;
  v_share public.shares%rowtype;
  v_name  text;
begin
  if auth.uid() is null or public.my_role() is distinct from 'therapist' then
    raise exception 'not_therapist';
  end if;
  -- параллельные запросы одного пользователя идут по очереди, иначе они обошли бы счётчик
  perform pg_advisory_xact_lock(hashtext(auth.uid()::text));
  delete from public.share_attempts where user_id = auth.uid() and attempted_at < now() - interval '15 minutes';
  if (select count(*) from public.share_attempts where user_id = auth.uid()) >= 10 then
    return jsonb_build_object('error', 'too_many_attempts');
  end if;
  v_hash := encode(extensions.digest(upper(regexp_replace(coalesce(p_code, ''), '[^A-Za-z0-9]', '', 'g')), 'sha256'), 'hex');
  select * into v_share from public.shares
   where code_hash = v_hash and status = 'pending' and expires_at > now()
   for update;
  if not found then
    insert into public.share_attempts (user_id) values (auth.uid());
    return jsonb_build_object('error', 'invalid_code');
  end if;
  if exists (select 1 from public.shares s
              where s.client_id = v_share.client_id and s.therapist_id = auth.uid() and s.status = 'active') then
    raise exception 'already_shared';
  end if;
  update public.shares set therapist_id = auth.uid(), status = 'active' where id = v_share.id;
  select display_name into v_name from public.profiles where id = v_share.client_id;
  return jsonb_build_object('client_id', v_share.client_id, 'display_name', v_name);
end $$;

-- Клиент отзывает доступ (или неиспользованный код)
create or replace function public.revoke_share(p_share_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  update public.shares set status = 'revoked', revoked_at = now()
   where id = p_share_id and client_id = auth.uid() and status in ('pending', 'active');
  if not found then
    raise exception 'share_not_found';
  end if;
end $$;

-- =========================================================
-- 4. Права и RLS: по умолчанию доступа нет
-- =========================================================

revoke all on public.profiles, public.entries, public.gratitudes, public.shares, public.therapist_notes, public.share_attempts from anon, authenticated;

grant select on public.profiles to authenticated;
grant update (display_name) on public.profiles to authenticated;      -- роль менять нельзя
grant select, insert, update, delete on public.entries to authenticated;
grant select, insert, update, delete on public.gratitudes to authenticated;
grant select on public.shares to authenticated;                        -- пишется только функциями
grant select, insert, delete on public.therapist_notes to authenticated;
grant update (text) on public.therapist_notes to authenticated;        -- менять можно только текст

alter table public.profiles        enable row level security;
alter table public.entries         enable row level security;
alter table public.gratitudes      enable row level security;
alter table public.shares          enable row level security;
alter table public.therapist_notes enable row level security;
alter table public.share_attempts  enable row level security; -- политик нет: прямого доступа нет

-- Профили: свой и тех, с кем есть активная связь
drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles for select to authenticated
  using (id = (select auth.uid()) or public.has_active_share_with(id));
drop policy if exists profiles_update_own on public.profiles;
create policy profiles_update_own on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- Записи: клиент полностью управляет своими; психолог только читает при активном доступе
drop policy if exists entries_select on public.entries;
create policy entries_select on public.entries for select to authenticated
  using (user_id = (select auth.uid()) or public.is_active_therapist_of(user_id));
drop policy if exists entries_insert on public.entries;
create policy entries_insert on public.entries for insert to authenticated
  with check (user_id = (select auth.uid()) and public.my_role() = 'client');
drop policy if exists entries_update on public.entries;
create policy entries_update on public.entries for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
drop policy if exists entries_delete on public.entries;
create policy entries_delete on public.entries for delete to authenticated
  using (user_id = (select auth.uid()));

-- Благодарности: так же
drop policy if exists gratitudes_select on public.gratitudes;
create policy gratitudes_select on public.gratitudes for select to authenticated
  using (user_id = (select auth.uid()) or public.is_active_therapist_of(user_id));
drop policy if exists gratitudes_insert on public.gratitudes;
create policy gratitudes_insert on public.gratitudes for insert to authenticated
  with check (user_id = (select auth.uid()) and public.my_role() = 'client');
drop policy if exists gratitudes_delete on public.gratitudes;
create policy gratitudes_delete on public.gratitudes for delete to authenticated
  using (user_id = (select auth.uid()));

-- Доступы: каждый видит только свои строки; записи только через функции
drop policy if exists shares_select on public.shares;
create policy shares_select on public.shares for select to authenticated
  using (client_id = (select auth.uid()) or therapist_id = (select auth.uid()));

-- Заметки психолога: свои (пока доступ активен) и те, что открыты клиенту.
-- Скрытые заметки клиенту не отдаются ни интерфейсом, ни API, ни Realtime.
drop policy if exists notes_select on public.therapist_notes;
create policy notes_select on public.therapist_notes for select to authenticated
  using (
    (therapist_id = (select auth.uid()) and public.is_active_therapist_of(client_id))
    or (client_id = (select auth.uid()) and visible_to_client)
  );
drop policy if exists notes_insert on public.therapist_notes;
create policy notes_insert on public.therapist_notes for insert to authenticated
  with check (
    therapist_id = (select auth.uid())
    and public.my_role() = 'therapist'
    and public.is_active_therapist_of(client_id)
  );
drop policy if exists notes_update on public.therapist_notes;
create policy notes_update on public.therapist_notes for update to authenticated
  using (therapist_id = (select auth.uid()) and public.is_active_therapist_of(client_id))
  with check (therapist_id = (select auth.uid()) and public.is_active_therapist_of(client_id));
drop policy if exists notes_delete on public.therapist_notes;
create policy notes_delete on public.therapist_notes for delete to authenticated
  using (therapist_id = (select auth.uid()) and public.is_active_therapist_of(client_id));

-- Функции: вызывать может только вошедший пользователь (не anon)
-- Функции триггеров вызывать напрямую незачем (на срабатывание триггеров это право не влияет)
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.therapist_notes_fill_client() from public, anon, authenticated;
revoke execute on function public.create_share_code() from public, anon;
revoke execute on function public.redeem_share(text) from public, anon;
revoke execute on function public.revoke_share(uuid) from public, anon;
revoke execute on function public.my_role() from public, anon;
revoke execute on function public.is_active_therapist_of(uuid) from public, anon;
revoke execute on function public.has_active_share_with(uuid) from public, anon;
grant execute on function public.create_share_code() to authenticated;
grant execute on function public.redeem_share(text) to authenticated;
grant execute on function public.revoke_share(uuid) to authenticated;
grant execute on function public.my_role() to authenticated;
grant execute on function public.is_active_therapist_of(uuid) to authenticated;
grant execute on function public.has_active_share_with(uuid) to authenticated;

-- =========================================================
-- 5. Realtime: психолог видит изменения без перезагрузки (с учётом RLS)
-- =========================================================
do $$
declare t text;
begin
  foreach t in array array['entries', 'gratitudes', 'shares', 'therapist_notes'] loop
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t
    ) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;
