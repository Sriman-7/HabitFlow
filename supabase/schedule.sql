create or replace function public.flow_dispatch() returns bigint language sql set search_path='' as $$
with tick as (insert into public.flow_ticks default values returning id)
select net.http_post(url:='https://YOUR_PROJECT_REF.supabase.co/functions/v1/reminders',headers:=jsonb_build_object('Content-Type','application/json','x-flow-tick',id::text),body:='{}'::jsonb,timeout_milliseconds:=50000) from tick;
$$;
revoke execute on function public.flow_dispatch() from public,anon,authenticated;
select cron.schedule('flow-push','* * * * *','select public.flow_dispatch()');
select cron.schedule('flow-trim','20 2 * * *',$job$delete from public.flow_sent where created<now()-interval '3 days';delete from public.flow_ticks where created<now()-interval '1 day'$job$);
-- Optional manual dispatch only after configuring and reviewing your own project.