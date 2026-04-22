
-- Roles enum and table
create type public.app_role as enum ('admin', 'user');

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role public.app_role not null,
  created_at timestamptz not null default now(),
  unique (user_id, role)
);

alter table public.user_roles enable row level security;

-- Security definer role check (avoids RLS recursion)
create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.user_roles
    where user_id = _user_id and role = _role
  )
$$;

-- Anyone authenticated can read their own roles; admins read all
create policy "users read own roles" on public.user_roles
  for select to authenticated using (user_id = auth.uid());
create policy "admins read all roles" on public.user_roles
  for select to authenticated using (public.has_role(auth.uid(), 'admin'));

-- Profiles (for display name)
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  email text,
  created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
create policy "users view own profile" on public.profiles
  for select to authenticated using (id = auth.uid());
create policy "admins view all profiles" on public.profiles
  for select to authenticated using (public.has_role(auth.uid(), 'admin'));
create policy "users update own profile" on public.profiles
  for update to authenticated using (id = auth.uid());

-- Issues table
create table public.issues (
  id uuid primary key default gen_random_uuid(),
  ticket_id text not null unique,
  user_id uuid references auth.users(id) on delete cascade not null,
  customer_name text not null,
  description text not null,
  status text not null default 'Open' check (status in ('Open','In Progress','Resolved')),
  date timestamptz not null default now(),
  last_updated timestamptz not null default now()
);
alter table public.issues enable row level security;

-- Auto-generate ticket id like TKT-00001
create sequence public.issues_ticket_seq start 1;
create or replace function public.set_ticket_id()
returns trigger language plpgsql as $$
begin
  if new.ticket_id is null or new.ticket_id = '' then
    new.ticket_id := 'TKT-' || lpad(nextval('public.issues_ticket_seq')::text, 5, '0');
  end if;
  return new;
end; $$;
create trigger issues_set_ticket_id before insert on public.issues
  for each row execute function public.set_ticket_id();

-- Update last_updated on changes
create or replace function public.touch_last_updated()
returns trigger language plpgsql as $$
begin
  new.last_updated := now();
  return new;
end; $$;
create trigger issues_touch before update on public.issues
  for each row execute function public.touch_last_updated();

-- RLS: users can see/insert their own; admins can see/update/delete all
create policy "users view own issues" on public.issues
  for select to authenticated using (user_id = auth.uid());
create policy "admins view all issues" on public.issues
  for select to authenticated using (public.has_role(auth.uid(), 'admin'));
create policy "users create own issues" on public.issues
  for insert to authenticated with check (user_id = auth.uid());
create policy "admins update issues" on public.issues
  for update to authenticated using (public.has_role(auth.uid(), 'admin'));
create policy "admins delete issues" on public.issues
  for delete to authenticated using (public.has_role(auth.uid(), 'admin'));

-- On signup: create profile and grant role (admin if email matches predefined admin)
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, new.email, coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)));

  if new.email = 'admin@admin.com' then
    insert into public.user_roles (user_id, role) values (new.id, 'admin');
  else
    insert into public.user_roles (user_id, role) values (new.id, 'user');
  end if;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
