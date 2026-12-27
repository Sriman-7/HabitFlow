create table public.flow_state (
 owner uuid primary key default auth.uid() references auth.users(id) on delete cascade,
 rev integer not null default 0 check(rev>=0),
 data jsonb not null check(jsonb_typeof(data)='object' and octet_length(data::text)<5000000)
);
create table public.flow_devices (
 endpoint text primary key check(length(endpoint)<1800),
 owner uuid not null default auth.uid() references public.flow_state(owner) on delete cascade,
 keys jsonb not null
);
create index flow_devices_user on public.flow_devices(owner);
create table public.flow_sent (
 endpoint text references public.flow_devices(endpoint) on delete cascade,
 slot text not null,
 created timestamptz default now(),
 primary key(endpoint,slot)
);
alter table public.flow_state enable row level security;
alter table public.flow_devices enable row level security;
alter table public.flow_sent enable row level security;
revoke all on public.flow_state, public.flow_devices, public.flow_sent from anon, authenticated;
grant select,insert,update on public.flow_state to authenticated;
grant select,insert,update,delete on public.flow_devices to authenticated;
grant all on public.flow_state, public.flow_devices, public.flow_sent to service_role;
create policy own_state on public.flow_state for all to authenticated using (owner=auth.uid()) with check(owner=auth.uid());
create policy own_devices on public.flow_devices for all to authenticated using (owner=auth.uid()) with check(owner=auth.uid());
