-- Purchase first: no Auth account is created until a canonical payment is approved.
create table public.checkout_orders (
 id uuid primary key,
 buyer_email text not null check(length(buyer_email)<=254 and buyer_email=lower(btrim(buyer_email))),
 buyer_name text not null check(length(buyer_name) between 2 and 100),
 receipt_hash text not null check(receipt_hash ~ '^[a-f0-9]{64}$'),
 user_id uuid references auth.users(id) on delete restrict,
 plan_id uuid not null references public.plans(id) on delete restrict,
 billing_mode text not null check(billing_mode in ('test','production')),
 payment_method text not null check(payment_method in ('pix','card')),
 name text not null,
 price_cents integer not null check(price_cents>=100),
 base_price_cents integer not null check(base_price_cents>=price_cents),
 discount_percent integer not null check(discount_percent between 0 and 99),
 coupon_id uuid references public.billing_coupons(id) on delete restrict,
 coupon_code text,
 provider_payment_id text unique,
 state text not null default 'creating' check(state in ('creating','pending','in_process','authorized','approved','rejected','cancelled','refunded','charged_back','in_mediation','partially_refunded')),
 provider_version bigint not null default -1,
 paid_at timestamptz,
 period_end timestamptz,
 last_email_attempt timestamptz,
 expires_at timestamptz not null default now()+interval '24 hours',
 created_at timestamptz not null default now()
);
create unique index checkout_orders_open_email on public.checkout_orders(buyer_email,billing_mode) where state in ('creating','pending','in_process','authorized','in_mediation');
create index checkout_orders_user_idx on public.checkout_orders(user_id);
create index checkout_orders_plan_idx on public.checkout_orders(plan_id);
create index checkout_orders_coupon_idx on public.checkout_orders(coupon_id);
alter table public.checkout_orders enable row level security;
revoke all on public.checkout_orders from public,anon,authenticated;
grant all on public.checkout_orders to service_role;
create table public.checkout_rate_limits(key_hash text primary key check(key_hash ~ '^[a-f0-9]{64}$'),window_start timestamptz not null default now(),attempts integer not null default 1);
alter table public.checkout_rate_limits enable row level security;
revoke all on public.checkout_rate_limits from public,anon,authenticated;
grant all on public.checkout_rate_limits to service_role;
-- Narrow service-only Auth lookup; no e-mail catalogue is exposed to API clients.
create function public.checkout_recipient(p_email text) returns uuid language sql stable security definer set search_path='' as $$
 select id from auth.users where lower(email)=lower(btrim(p_email)) limit 1
$$;
revoke all on function public.checkout_recipient(text) from public,anon,authenticated;
grant execute on function public.checkout_recipient(text) to service_role;
create function public.checkout_rate_limit(p_key text,p_limit integer) returns boolean language plpgsql security invoker set search_path='' as $$
declare count_now integer;
begin
 if p_limit not between 1 and 1000 then raise exception 'Invalid limit'; end if;
 insert into public.checkout_rate_limits(key_hash) values(p_key)
 on conflict(key_hash) do update set attempts=case when public.checkout_rate_limits.window_start<now()-interval '1 hour' then 1 else public.checkout_rate_limits.attempts+1 end,
 window_start=case when public.checkout_rate_limits.window_start<now()-interval '1 hour' then now() else public.checkout_rate_limits.window_start end
 returning attempts into count_now;
 return count_now<=p_limit;
end $$;
revoke all on function public.checkout_rate_limit(text,integer) from public,anon,authenticated;
grant execute on function public.checkout_rate_limit(text,integer) to service_role;
create function public.reserve_checkout_order(p_id uuid,p_email text,p_name text,p_hash text,p_plan uuid,p_code text,p_expected integer,p_mode text,p_method text)
returns public.checkout_orders language plpgsql security invoker set search_path='' as $$
declare item public.checkout_orders; recipient uuid; offer jsonb;
begin
 if p_mode is null or p_mode not in ('test','production') or p_method is null or p_method not in ('pix','card') then raise exception 'Invalid checkout'; end if;
 recipient:=public.checkout_recipient(p_email);
 if recipient is not null then perform pg_advisory_xact_lock(hashtextextended('billing:'||recipient::text||':'||p_mode,0)); end if;
 perform pg_advisory_xact_lock(hashtextextended('purchase:'||lower(btrim(p_email))||':'||p_mode,0));
 select * into item from public.checkout_orders where id=p_id for update;
 if found then
  if item.buyer_email<>lower(btrim(p_email)) or item.receipt_hash<>p_hash or item.plan_id<>p_plan or item.payment_method<>p_method or item.billing_mode<>p_mode or item.price_cents<>p_expected or coalesce(item.coupon_code,'')<>coalesce(upper(btrim(p_code)),'') then raise exception 'Checkout retry mismatch'; end if;
  return item;
 end if;
 if exists(select 1 from public.checkout_orders where buyer_email=lower(btrim(p_email)) and billing_mode=p_mode and (state in ('creating','pending','in_process','authorized','in_mediation') or (state='approved' and period_end>now()))) or
 exists(select 1 from public.billing_intents where user_id=recipient and billing_mode=p_mode and state<>'cancelled') or
 exists(select 1 from public.pix_orders where user_id=recipient and billing_mode=p_mode and (state in ('creating','pending','in_process','authorized','in_mediation') or (state='approved' and period_end>now()))) or
 exists(select 1 from public.subscriptions where user_id=recipient and status='active' and current_period_end>now()) then raise exception 'Existing purchase must be resolved first'; end if;
 perform 1 from public.plans where id=p_plan and interval='year' and active and currency='brl' for share;
 if not found then raise exception 'Annual plan unavailable'; end if;
 perform 1 from public.billing_coupons where code=upper(btrim(p_code)) for update;
 offer:=public.quote_billing_plan(recipient,p_plan,p_code,p_mode);
 if (offer->>'price_cents')::integer is distinct from p_expected then raise exception 'Quote changed'; end if;
 insert into public.checkout_orders(id,buyer_email,buyer_name,receipt_hash,plan_id,billing_mode,payment_method,name,price_cents,base_price_cents,discount_percent,coupon_id,coupon_code)
 values(p_id,lower(btrim(p_email)),btrim(p_name),p_hash,p_plan,p_mode,p_method,offer->>'name',(offer->>'price_cents')::integer,(offer->>'base_price_cents')::integer,(offer->>'discount_percent')::integer,(offer->>'coupon_id')::uuid,offer->>'coupon_code') returning * into item;
 if item.coupon_id is not null then update public.billing_coupons set used_count=used_count+1 where id=item.coupon_id; end if;
 return item;
end $$;
revoke all on function public.reserve_checkout_order(uuid,text,text,text,uuid,text,integer,text,text) from public,anon,authenticated;
grant execute on function public.reserve_checkout_order(uuid,text,text,text,uuid,text,integer,text,text) to service_role;
create function public.apply_checkout_payment(p_order uuid,p_payment text,p_status text,p_version bigint,p_approved_at timestamptz,p_customer text,p_mode text,p_user uuid)
returns void language plpgsql security invoker set search_path='' as $$
declare item public.checkout_orders; effective_paid timestamptz; recipient uuid;
begin
 select * into strict item from public.checkout_orders where id=p_order for update;
 if p_mode is null or p_mode<>item.billing_mode or p_payment is null or p_payment !~ '^[0-9]{1,30}$' or p_version is null or p_version<0 or p_status is null or p_status not in ('pending','in_process','authorized','approved','rejected','cancelled','refunded','charged_back','in_mediation','partially_refunded') then raise exception 'Invalid purchase event'; end if;
 if item.provider_payment_id is not null and item.provider_payment_id<>p_payment then raise exception 'Payment mismatch'; end if;
 if p_version<item.provider_version or (p_version=item.provider_version and item.state in ('refunded','charged_back','partially_refunded') and p_status='approved') then return; end if;
 recipient:=coalesce(item.user_id,p_user);
 if p_status='approved' then
  if recipient is null or public.checkout_recipient(item.buyer_email) is distinct from recipient then raise exception 'Recipient mismatch'; end if;
  if p_approved_at is null or p_approved_at>now()+interval '5 minutes' or p_approved_at<item.created_at-interval '5 minutes' then raise exception 'Invalid approval date'; end if;
 end if;
 if item.paid_at is not null and p_approved_at is not null and item.paid_at<>p_approved_at then raise exception 'Approval date changed'; end if;
 effective_paid:=coalesce(item.paid_at,p_approved_at);
 update public.checkout_orders set provider_payment_id=p_payment,state=p_status,provider_version=p_version,paid_at=effective_paid,user_id=recipient,period_end=effective_paid+interval '1 year' where id=p_order;
 if recipient is not null and effective_paid is not null then
  insert into public.subscriptions(user_id,plan_id,provider_subscription_id,provider_customer_id,status,current_period_end,last_event_created)
  values(recipient,item.plan_id,'mp-checkout:'||p_payment,p_customer,case when p_status='approved' and effective_paid+interval '1 year'>now() then 'active' when p_status='approved' then 'expired' else 'canceled' end,effective_paid+interval '1 year',p_version)
  on conflict(provider_subscription_id) do update set status=excluded.status,current_period_end=excluded.current_period_end,last_event_created=excluded.last_event_created,updated_at=now();
 end if;
 insert into public.billing_events(event_id,type,event_created) values('mp-checkout:'||p_payment||':'||p_version||':'||p_status,'mercado_pago_checkout',p_version) on conflict do nothing;
end $$;
revoke all on function public.apply_checkout_payment(uuid,text,text,bigint,timestamptz,text,text,uuid) from public,anon,authenticated;
grant execute on function public.apply_checkout_payment(uuid,text,text,bigint,timestamptz,text,text,uuid) to service_role;
create function public.reserve_checkout_email(p_order uuid) returns boolean language plpgsql security invoker set search_path='' as $$
declare touched integer;
begin
 update public.checkout_orders set last_email_attempt=now() where id=p_order and state='approved' and user_id is not null and (last_email_attempt is null or last_email_attempt<now()-interval '60 seconds');
 get diagnostics touched=row_count; return touched=1;
end $$;
revoke all on function public.reserve_checkout_email(uuid) from public,anon,authenticated;
grant execute on function public.reserve_checkout_email(uuid) to service_role;
create function public.checkout_email(p_user uuid) returns text language sql stable security definer set search_path='' as $$ select lower(email) from auth.users where id=p_user $$;
revoke all on function public.checkout_email(uuid) from public,anon,authenticated;
grant execute on function public.checkout_email(uuid) to service_role;
create function public.guard_existing_checkout_order() returns trigger language plpgsql security invoker set search_path='' as $$
declare email_address text;
begin
 perform pg_advisory_xact_lock(hashtextextended('billing:'||new.user_id::text||':'||new.billing_mode,0));
 email_address:=public.checkout_email(new.user_id);
 perform pg_advisory_xact_lock(hashtextextended('purchase:'||email_address||':'||new.billing_mode,0));
 if exists(select 1 from public.checkout_orders where buyer_email=email_address and billing_mode=new.billing_mode and (state in ('creating','pending','in_process','authorized','in_mediation') or (state='approved' and period_end>now()))) then raise exception 'Existing checkout purchase must be resolved first'; end if;
 return new;
end $$;
revoke all on function public.guard_existing_checkout_order() from public,anon,authenticated;
create trigger billing_intents_order_guard before insert on public.billing_intents for each row execute function public.guard_existing_checkout_order();
create trigger pix_orders_order_guard before insert on public.pix_orders for each row execute function public.guard_existing_checkout_order();
