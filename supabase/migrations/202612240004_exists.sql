create function public.flow_username_exists(candidate text) returns boolean language sql stable security definer set search_path='' as $$select case when length(candidate) between 1 and 100 then public.flow_find_user(candidate) is not null else false end$$;
revoke execute on function public.flow_username_exists(text) from public;
grant execute on function public.flow_username_exists(text) to anon,authenticated;
