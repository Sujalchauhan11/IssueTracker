
create or replace function public.set_ticket_id()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.ticket_id is null or new.ticket_id = '' then
    new.ticket_id := 'TKT-' || lpad(nextval('public.issues_ticket_seq')::text, 5, '0');
  end if;
  return new;
end; $$;

create or replace function public.touch_last_updated()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  new.last_updated := now();
  return new;
end; $$;
