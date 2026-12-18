begin;
create table public.cafe_records (
 id bigint generated always as identity primary key,
 owner_id uuid not null references auth.users(id),
 email text not null, display_name text not null,
 kind text not null check(kind in ('booking','order','review')),
 data jsonb not null, status text not null, charge text unique,
 created timestamptz not null default now()
);
create index cafe_owner on public.cafe_records(owner_id,id desc);
create unique index cafe_review on public.cafe_records(owner_id) where kind='review';
create index cafe_slots on public.cafe_records((data->>'slot')) where kind='booking' and status<>'Cancelled';
create table public.cafe_subscribers(email text primary key,created timestamptz default now());
create table public.cafe_admin_sessions(token_hash text primary key,expires timestamptz not null);
alter table public.cafe_records enable row level security;
alter table public.cafe_subscribers enable row level security;
alter table public.cafe_admin_sessions enable row level security;
revoke all on public.cafe_records,public.cafe_subscribers,public.cafe_admin_sessions from public,anon,authenticated;

-- Next.js authenticates customer and staff requests before invoking this restricted gateway.
create function public.cafe_store(op text, p jsonb, proof text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 result jsonb;
 rec public.cafe_records;
 uid uuid := auth.uid();
begin
 if proof is null or encode(sha256(convert_to(proof,'UTF8')),'hex') <> '__CAFE_HASH__' then
  raise exception 'Access denied' using errcode='42501';
 end if;
 case op
 when 'subscribe' then
  insert into public.cafe_subscribers(email) values(p->>'email') on conflict do nothing;
 when 'staff_login' then
  delete from public.cafe_admin_sessions where expires<=now();
  insert into public.cafe_admin_sessions values(p->>'token',now()+interval '12 hours');
 when 'staff_logout' then
  delete from public.cafe_admin_sessions where token_hash=p->>'token';
 when 'staff' then
  return to_jsonb(exists(select from public.cafe_admin_sessions where token_hash=p->>'token' and expires>now()));
 when 'state' then
  return jsonb_build_object(
   'rows',coalesce((select jsonb_agg(r order by id desc) from (
    select id,email,kind,data,status,charge,created from public.cafe_records
    where owner_id=uid or p->>'staff'='true' order by id desc limit 200
   ) r),'[]'::jsonb),
   'reviews',coalesce((select jsonb_agg(data||jsonb_build_object('name',display_name) order by id desc) from (
    select id,data,display_name from public.cafe_records where kind='review' and status='Published' order by id desc limit 30
   ) r),'[]'::jsonb));
 when 'save' then
  if uid is null then raise exception 'Login required'; end if;
  if p->>'kind'='booking' then
   perform pg_advisory_xact_lock(hashtextextended(p->'data'->>'slot',0));
   if (select count(*) from public.cafe_records where kind='booking' and status<>'Cancelled' and data->>'slot'=p->'data'->>'slot')>=6 then
    raise exception 'Fully booked. Choose another time.';
   end if;
  elsif p->>'kind'='review' and not exists(select from public.cafe_records where owner_id=uid and kind='order' and status='Completed') then
   raise exception 'Complete an order before reviewing';
  end if;
  insert into public.cafe_records(owner_id,email,display_name,kind,data,status)
   values(uid,p->>'email',p->>'name',p->>'kind',p->'data',p->>'status') returning to_jsonb(id) into result;
 when 'record' then
  select * into rec from public.cafe_records where id=(p->>'id')::bigint and (owner_id=uid or p->>'staff'='true');
  return to_jsonb(rec);
 when 'update' then
  update public.cafe_records set status=p->>'status' where id=(p->>'id')::bigint and status=p->>'before' and (owner_id=uid or p->>'staff'='true');
  if not found then raise exception 'Refresh and try again'; end if;
 when 'attach' then
  update public.cafe_records set charge=p->>'charge' where id=(p->>'id')::bigint and owner_id=uid and charge is null and status='Awaiting payment';
  if not found then raise exception 'Charge unavailable'; end if;
 when 'charge' then
  select * into rec from public.cafe_records where charge=p->>'charge' and (owner_id=uid or p->>'staff'='true');
  return to_jsonb(rec);
 when 'paid' then
  update public.cafe_records set status='Received' where charge=p->>'charge' and status='Awaiting payment';
 else raise exception 'Unknown operation';
 end case;
 return coalesce(result,'{}'::jsonb);
end $$;
revoke all on function public.cafe_store(text,jsonb,text) from public;
grant execute on function public.cafe_store(text,jsonb,text) to anon, authenticated;
notify pgrst,'reload schema';
commit;
