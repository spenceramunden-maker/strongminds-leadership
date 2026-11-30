alter table public.profiles add column if not exists username text;
create unique index if not exists profiles_username_lower_idx on public.profiles (lower(username));
create index if not exists profiles_phone_digits_idx on public.profiles (right(regexp_replace(coalesce(phone,''), '\D', '', 'g'), 10));

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  _name text := coalesce(nullif(new.raw_user_meta_data->>'full_name',''), split_part(coalesce(new.email,''),'@',1), 'Strong Minds Family');
begin
  insert into public.profiles (id, full_name, display_name, email, phone, sms_opt_in, preferred_contact, username)
  values (
    new.id, _name, split_part(_name,' ',1) || coalesce(' ' || left(nullif(split_part(_name,' ',2),''),1) || '.', ''),
    coalesce(new.email,''),
    nullif(new.raw_user_meta_data->>'phone',''),
    coalesce((new.raw_user_meta_data->>'sms_opt_in')::boolean, false),
    nullif(new.raw_user_meta_data->>'preferred_contact',''),
    nullif(lower(new.raw_user_meta_data->>'username'),'')
  ) on conflict (id) do nothing;
  return new;
end $$;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

create or replace function public.resolve_login_email(_identifier text)
returns text language sql stable security definer set search_path = public as $$
  select email from public.profiles
  where (position('@' in _identifier) = 0 and lower(username) = lower(trim(_identifier)))
     or (length(regexp_replace(_identifier, '\D', '', 'g')) >= 10
         and right(regexp_replace(coalesce(phone,''), '\D', '', 'g'), 10) = right(regexp_replace(_identifier, '\D', '', 'g'), 10))
  order by created_at limit 1
$$;
revoke execute on function public.resolve_login_email(text) from public, anon, authenticated;
grant execute on function public.resolve_login_email(text) to service_role;

create or replace function public.is_username_taken(_username text)
returns boolean language sql stable security definer set search_path = public as $$
  select exists(select 1 from public.profiles where lower(username) = lower(trim(_username)))
$$;
revoke execute on function public.is_username_taken(text) from public, anon, authenticated;
grant execute on function public.is_username_taken(text) to service_role;