alter table public.billing_intents add column pix_transfer_allowed boolean not null default false;
create table public.pix_orders (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 plan_id uuid not null references public.plans(id) on delete restrict,
 billing_mode text not null check(billing_mode in ('test','production')),
 name text not null,
 price_cents integer not null check(price_cents>=100),
 base_price_cents integer not null check(base_price_cents>=price_cents),
 discount_percent integer not null default 0 check(discount_percent between 0 and 99),
 coupon_id uuid references public.billing_coupons(id) on delete restrict,
 coupon_code text,
 source_intent_id uuid unique references public.billing_intents(id) on delete restrict,
 provider_payment_id text unique,
 state text not null default 'creating' check(state in ('creating','pending','in_process','authorized','approved','rejected','cancelled','refunded','charged_back','in_mediation','partially_refunded')),
 provider_version bigint not null default -1,
 paid_at timestamptz,
 period_end timestamptz,
 expires_at timestamptz not null default now()+interval '24 hours',
 created_at timestamptz not null default now()
);
create unique index pix_orders_open_user_idx on public.pix_orders(user_id,billing_mode) where state in ('creating','pending','in_process','authorized','in_mediation');
create index pix_orders_plan_idx on public.pix_orders(plan_id);
create index pix_orders_coupon_idx on public.pix_orders(coupon_id);
alter table public.pix_orders enable row level security;
revoke all on public.pix_orders from public,anon,authenticated;
grant all on public.pix_orders to service_role;

-- Serialize the two payment methods before reserving new purchases.
create function public.guard_recurring_against_pix() returns trigger language plpgsql security invoker set search_path='' as $$
begin
 perform pg_advisory_xact_lock(hashtextextended('billing:'||new.user_id::text||':'||new.billing_mode,0));
 if exists(select 1 from public.pix_orders where user_id=new.user_id and billing_mode=new.billing_mode and
   (state in ('creating','pending','in_process','authorized','in_mediation') or (state='approved' and period_end>now())))
 then raise exception 'Existing Pix purchase must be resolved first'; end if;
 return new;
end $$;
revoke all on function public.guard_recurring_against_pix() from public,anon,authenticated;
create trigger billing_intents_pix_guard before insert on public.billing_intents for each row execute function public.guard_recurring_against_pix();

create function public.reserve_pix_order(p_user uuid,p_plan uuid,p_mode text,p_code text,p_expected_price integer,p_source uuid default null)
returns public.pix_orders language plpgsql security invoker set search_path='' as $$
declare existing public.pix_orders; source public.billing_intents; offer jsonb; result public.pix_orders;
begin
 if p_mode is null or p_mode not in ('test','production') then raise exception 'Invalid environment'; end if;
 perform pg_advisory_xact_lock(hashtextextended('billing:'||p_user::text||':'||p_mode,0));
 select * into existing from public.pix_orders where user_id=p_user and billing_mode=p_mode and state in ('creating','pending','in_process','authorized','in_mediation') for update;
 if found then
  if existing.plan_id<>p_plan or existing.source_intent_id is distinct from p_source or coalesce(existing.coupon_code,'')<>coalesce(upper(btrim(p_code)),'') or existing.price_cents is distinct from p_expected_price
  then raise exception 'Another Pix purchase is pending'; end if;
  return existing;
 end if;
 if exists(select 1 from public.billing_intents where user_id=p_user and billing_mode=p_mode and state<>'cancelled')
 then raise exception 'Cancel the recurring checkout before choosing Pix'; end if;
 if exists(select 1 from public.subscriptions where user_id=p_user and status='active' and current_period_end>now())
 then raise exception 'Paid access is already active'; end if;
 perform 1 from public.plans where id=p_plan and active and interval='year' and currency='brl' for share;
 if not found then raise exception 'Annual plan unavailable'; end if;
 if p_source is not null then
  select * into source from public.billing_intents where id=p_source and user_id=p_user and plan_id=p_plan and billing_mode=p_mode and state='cancelled' and pix_transfer_allowed and interval='year' and created_at>now()-interval '24 hours' for update;
  if not found or exists(select 1 from public.billing_payments where intent_id=p_source) then raise exception 'Source checkout cannot transfer discount'; end if;
  if coalesce(source.coupon_code,'')<>coalesce(upper(btrim(p_code)),'') then raise exception 'Source coupon mismatch'; end if;
  offer:=jsonb_build_object('name',source.name,'price_cents',source.price_cents,'base_price_cents',coalesce(source.base_price_cents,source.price_cents),'discount_percent',source.discount_percent,'coupon_id',source.coupon_id,'coupon_code',source.coupon_code);
 else
  perform 1 from public.billing_coupons where code=upper(btrim(p_code)) for update;
  offer:=public.quote_billing_plan(p_user,p_plan,p_code,p_mode);
 end if;
 if (offer->>'price_cents')::integer is distinct from p_expected_price then raise exception 'Quote changed'; end if;
 insert into public.pix_orders(user_id,plan_id,billing_mode,name,price_cents,base_price_cents,discount_percent,coupon_id,coupon_code,source_intent_id)
 values(p_user,p_plan,p_mode,offer->>'name',(offer->>'price_cents')::integer,(offer->>'base_price_cents')::integer,(offer->>'discount_percent')::integer,(offer->>'coupon_id')::uuid,offer->>'coupon_code',p_source)
 returning * into result;
 if p_source is null and result.coupon_id is not null then update public.billing_coupons set used_count=used_count+1 where id=result.coupon_id; end if;
 return result;
end $$;
revoke all on function public.reserve_pix_order(uuid,uuid,text,text,integer,uuid) from public,anon,authenticated;
grant execute on function public.reserve_pix_order(uuid,uuid,text,text,integer,uuid) to service_role;

create function public.apply_pix_payment(p_order uuid,p_payment text,p_status text,p_version bigint,p_approved_at timestamptz,p_customer text,p_mode text)
returns void language plpgsql security invoker set search_path='' as $$
declare item public.pix_orders; effective_paid timestamptz; access_status text;
begin
 select * into strict item from public.pix_orders where id=p_order for update;
 if p_mode is null or item.billing_mode<>p_mode or p_payment !~ '^[0-9]{1,30}$' or p_version<0 or p_status not in ('pending','in_process','authorized','approved','rejected','cancelled','refunded','charged_back','in_mediation','partially_refunded') then raise exception 'Invalid Pix event'; end if;
 if item.provider_payment_id is not null and item.provider_payment_id<>p_payment then raise exception 'Payment mismatch'; end if;
 if p_version<item.provider_version or (p_version=item.provider_version and item.state in ('refunded','charged_back','partially_refunded') and p_status='approved') then return; end if;
 if p_status='approved' and (p_approved_at is null or p_approved_at>now()+interval '5 minutes' or p_approved_at<item.created_at-interval '5 minutes') then raise exception 'Invalid approval date'; end if;
 if item.paid_at is not null and p_approved_at is not null and item.paid_at<>p_approved_at then raise exception 'Approval date changed'; end if;
 effective_paid:=coalesce(item.paid_at,p_approved_at);
 update public.pix_orders set provider_payment_id=p_payment,state=p_status,provider_version=p_version,paid_at=effective_paid,
  period_end=case when effective_paid is not null then effective_paid+interval '1 year' end where id=p_order;
 access_status:=case when p_status='approved' and effective_paid+interval '1 year'>now() then 'active' when p_status='approved' then 'expired' when p_status in ('refunded','charged_back','partially_refunded','cancelled') then 'canceled' else 'pending' end;
 insert into public.subscriptions(user_id,plan_id,provider_subscription_id,provider_customer_id,status,current_period_end,last_event_created)
 values(item.user_id,item.plan_id,'mp-pix:'||p_payment,p_customer,access_status,coalesce(effective_paid+interval '1 year','epoch'::timestamptz),p_version)
 on conflict(provider_subscription_id) do update set status=excluded.status,current_period_end=excluded.current_period_end,last_event_created=excluded.last_event_created,updated_at=now();
 insert into public.billing_events(event_id,type,event_created) values('mp-pix:'||p_payment||':'||p_version||':'||p_status,'mercado_pago_pix',p_version) on conflict do nothing;
end $$;
revoke all on function public.apply_pix_payment(uuid,text,text,bigint,timestamptz,text,text) from public,anon,authenticated;
grant execute on function public.apply_pix_payment(uuid,text,text,bigint,timestamptz,text,text) to service_role;
