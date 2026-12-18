begin;
-- A signup can never set its own role. Only an operator updates roles by Auth UUID.
alter table public.cafe_users alter column role set default 'user';
create or replace function public.sync_cafe_user() returns trigger language plpgsql security definer set search_path='' as $$
begin
 insert into public.cafe_users(id,email,name,verified,created_at)
 values(new.id,new.email,left(new.raw_user_meta_data->>'name',40),new.email_confirmed_at is not null,new.created_at)
 on conflict(id) do update set email=excluded.email,name=excluded.name,verified=excluded.verified;
 return new;
end $$;
revoke all on function public.sync_cafe_user() from public,anon,authenticated;
drop table if exists public.cafe_admin_invites;
create or replace function public.cafe_store(op text,p jsonb,proof text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
 actor uuid:=auth.uid();
 staff boolean;
 result jsonb;
 product public.cafe_products;
 item jsonb;
 original public.cafe_records;
begin
 perform public.cafe_records_internal('staff','{}',proof);
 select exists(select from public.cafe_users where id=actor and role='admin') into staff;
 if op in ('staff','staff_logout') then return 'false'::jsonb; end if;
 if op='staff_login' then raise exception 'Sign in with your individual staff account'; end if;
 if op='identity' then return jsonb_build_object('admin',staff,'role', (select role from public.cafe_users where id=actor)); end if;
 if op='state' then
  result:=public.cafe_records_internal(op,jsonb_build_object('staff',staff),proof);
  return result||jsonb_build_object('admin',staff,
   'products',coalesce((select jsonb_agg(t order by array_position(array[6,0,7,8,9,2],id),id) from public.cafe_products t where staff or (active and not archived)),'[]'::jsonb),
   'users',case when staff then (select jsonb_agg(u order by created_at desc) from public.cafe_users u) else '[]'::jsonb end);
 end if;
 if op in ('product','archive','restore') then
  if not staff then raise exception 'Admin access required'; end if;
  if op='product' and p->>'id' is null then
   insert into public.cafe_products(name,description,category,artwork,price,stock,active)
    values(p->>'name',p->>'description',p->>'category',(p->>'artwork')::int,(p->>'price')::int,(p->>'stock')::int,(p->>'active')::boolean) returning * into product;
  elsif op='product' then
   update public.cafe_products set name=p->>'name',description=p->>'description',category=p->>'category',
    artwork=(p->>'artwork')::int,price=(p->>'price')::int,stock=(p->>'stock')::int,active=(p->>'active')::boolean,version=version+1
    where id=(p->>'id')::int and version=(p->>'version')::int and not archived returning * into product;
  else
   update public.cafe_products set archived=(op='archive'),active=false,version=version+1
    where id=(p->>'id')::int and version=(p->>'version')::int returning * into product;
  end if;
  if product.id is null then raise exception 'Inventory changed. Refresh before editing.'; end if;
  return to_jsonb(product);
 end if;
 if op='save' and p->>'kind'='order' then
  if staff or actor is null then raise exception 'Customer account required'; end if;
  for item in select value from jsonb_array_elements(p->'data'->'items') order by (value->>'id')::int loop
   select * into product from public.cafe_products where id=(item->>'id')::int and active and not archived for update;
   if product.id is null or product.price is distinct from (item->>'base')::int or product.name is distinct from item->>'name' then
    raise exception 'Menu changed. Refresh your bag.';
   end if;
   if (item->>'qty')::int not between 1 and 20 or product.stock < (item->>'qty')::int then raise exception 'Not enough stock. Refresh your bag.'; end if;
   if product.stock is not null then
    update public.cafe_products set stock=stock-(item->>'qty')::int,version=version+1 where id=product.id;
   end if;
  end loop;
  p:=jsonb_set(p,'{data,inventory}','true');
 end if;
 if op='update' then
  select * into original from public.cafe_records where id=(p->>'id')::bigint for update;
  if not staff and (actor is null or original.owner_id<>actor or p->>'status'<>'Cancelled' or original.status not in ('Received','Pending','Confirmed')) then raise exception 'Change unavailable'; end if;
 end if;
 if op<>'charge' then p:=p||jsonb_build_object('staff',staff); end if;
 result:=public.cafe_records_internal(op,p,proof);
 if op='update' and p->>'status'='Cancelled' and original.kind='order' and original.data->>'inventory'='true' then
  for item in select value from jsonb_array_elements(original.data->'items') order by (value->>'id')::int loop
   update public.cafe_products set stock=stock+(item->>'qty')::int,version=version+1 where id=(item->>'id')::int and stock is not null;
  end loop;
 end if;
 return result;
end $$;
revoke all on function public.cafe_store(text,jsonb,text) from public;
grant execute on function public.cafe_store(text,jsonb,text) to anon,authenticated;
notify pgrst,'reload schema';
commit;
