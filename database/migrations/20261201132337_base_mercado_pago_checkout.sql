-- Additive: preserve legacy subscriptions/Stripe migrations.
create table public.billing_intents (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 plan_id uuid not null references public.plans(id) on delete restrict,
 price_cents integer not null check(price_cents>0),
 interval text not null check(interval in ('month','year')),
 name text not null,
 provider_subscription_id text unique,
 checkout_url text,
 state text not null default 'creating' check(state in ('creating','pending','authorized','paused','cancelled')),
 provider_version bigint not null default -1,
 created_at timestamptz not null default now()
);
create unique index billing_intents_open_user_idx on public.billing_intents(user_id) where state <> 'cancelled';
create index billing_intents_plan_idx on public.billing_intents(plan_id);
create table public.billing_payments (
 provider_payment_id text primary key,
 intent_id uuid not null references public.billing_intents(id) on delete cascade,
 status text not null,
 modified bigint not null,
 period_end timestamptz not null
);
create index billing_payments_intent_idx on public.billing_payments(intent_id,status,period_end);
alter table public.billing_intents enable row level security;
alter table public.billing_payments enable row level security;
revoke all on public.billing_intents,public.billing_payments from public,anon,authenticated;
grant all on public.billing_intents,public.billing_payments to service_role;

-- All associations originate from an intent created server-side for a verified user.
-- Row lock serializes concurrent subscription/payment notifications.
create function public.apply_mp_event(p_intent uuid,p_subscription text,p_customer text,p_version bigint,p_status text,p_payment jsonb default null)
returns void language plpgsql security invoker set search_path='' as $$
declare item public.billing_intents; paid_until timestamptz; access_status text;
begin
 select * into strict item from public.billing_intents where id=p_intent for update;
 if p_status not in ('pending','authorized','paused','cancelled') or p_version<0 or p_subscription !~ '^[a-zA-Z0-9-]{1,120}$' then raise exception 'Invalid provider state'; end if;
 if item.provider_subscription_id is not null and item.provider_subscription_id<>p_subscription then raise exception 'Subscription mismatch'; end if;
 if p_version>=item.provider_version then
  update public.billing_intents set provider_subscription_id=p_subscription,provider_version=p_version,state=p_status where id=p_intent;
 end if;
 if p_payment is not null then
  if exists(select 1 from public.billing_payments where provider_payment_id=p_payment->>'id' and intent_id<>p_intent) then raise exception 'Payment ownership mismatch'; end if;
  insert into public.billing_payments(provider_payment_id,intent_id,status,modified,period_end)
  values(p_payment->>'id',p_intent,p_payment->>'status',(p_payment->>'modified')::bigint,(p_payment->>'period_end')::timestamptz)
  on conflict(provider_payment_id) do update set status=excluded.status,modified=excluded.modified,period_end=excluded.period_end
  where excluded.modified>=public.billing_payments.modified;
 end if;
 select * into strict item from public.billing_intents where id=p_intent;
 select max(period_end) into paid_until from public.billing_payments where intent_id=p_intent and status='approved';
 access_status:=case when item.state='cancelled' then 'canceled' when item.state='authorized' and paid_until>now() then 'active' when item.state='authorized' then 'past_due' else item.state end;
 insert into public.subscriptions(user_id,plan_id,provider_subscription_id,provider_customer_id,status,current_period_end,last_event_created)
 values(item.user_id,item.plan_id,'mp:'||p_subscription,p_customer,access_status,coalesce(paid_until,'epoch'::timestamptz),item.provider_version)
 on conflict(provider_subscription_id) do update set status=excluded.status,current_period_end=excluded.current_period_end,last_event_created=excluded.last_event_created,updated_at=now();
 insert into public.billing_events(event_id,type,event_created)
 values('mp:'||p_subscription||':'||p_version||':'||coalesce(p_payment->>'id','none')||':'||coalesce(p_payment->>'modified','0')||':'||coalesce(p_payment->>'status',p_status),'mercado_pago',p_version)
 on conflict do nothing;
end $$;
revoke all on function public.apply_mp_event(uuid,text,text,bigint,text,jsonb) from public,anon,authenticated;
grant execute on function public.apply_mp_event(uuid,text,text,bigint,text,jsonb) to service_role;
