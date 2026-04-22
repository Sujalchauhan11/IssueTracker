-- Update handle_new_user to recognize admin@1.com as admin
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, new.email, coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)));

  if new.email in ('admin@admin.com', 'admin@1.com') then
    insert into public.user_roles (user_id, role) values (new.id, 'admin');
  else
    insert into public.user_roles (user_id, role) values (new.id, 'user');
  end if;
  return new;
end;
$function$;

-- Promote admin@1.com to admin if it already exists
INSERT INTO public.user_roles (user_id, role)
SELECT id, 'admin'::app_role FROM auth.users WHERE email = 'admin@1.com'
ON CONFLICT DO NOTHING;

-- Auto-confirm any existing unconfirmed users so they can sign in
UPDATE auth.users SET email_confirmed_at = now() WHERE email_confirmed_at IS NULL;