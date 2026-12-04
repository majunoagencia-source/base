create table public.billing_coupons (
 id uuid primary key default gen_random_uuid(),
 code text not null unique check(code ~ '^[A-Z0-9_-]{3,40}$'),
 percent_off integer not null check(percent_off between 1 and 99),
 plan_id uuid not null references public.plans(id) on delete restrict,
 billing_mode text not null default 'production' check(billing_mode in ('test','production')),
 active boolean not null default false,
 expires_at timestamptz not null,
 max_uses integer not null default 1 check(max_uses between 1 and 100000),
 used_count integer not null default 0 check(used_count>=0),
 restricted_user_id uuid references auth.users(id) on delete restrict,
 created_at timestamptz not null default now()
);
create index billing_coupons_plan_idx on public.billing_coupons(plan_id);
create index billing_coupons_user_idx on public.billing_coupons(restricted_user_id);
alter table public.billing_coupons enable row level security;
revoke all on public.billing_coupons from public,anon,authenticated;
grant select on public.billing_coupons to authenticated;
grant insert(code,percent_off,plan_id,billing_mode,active,expires_at,max_uses,restricted_user_id),
 update(code,percent_off,plan_id,billing_mode,active,expires_at,max_uses,restricted_user_id) on public.billing_coupons to authenticated;
grant all on public.billing_coupons to service_role;
create policy coupons_admin on public.billing_coupons for all to authenticated
 using((select base_private.has_role(array['admin','superadmin'])))
 with check((select base_private.has_role(array['admin','superadmin'])));

alter table public.billing_intents
 add column coupon_id uuid references public.billing_coupons(id) on delete restrict,
 add column coupon_code text,
 add column base_price_cents integer,
 add column discount_percent integer not null default 0 check(discount_percent between 0 and 99);
create index billing_intents_coupon_idx on public.billing_intents(coupon_id);

-- Preview is service-only. No coupon catalogue is exposed to members.
create function public.quote_billing_plan(p_user uuid,p_plan uuid,p_code text,p_mode text)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare plan public.plans; coupon public.billing_coupons; amount integer; discount integer:=0;
begin
 if p_mode is null or p_mode not in ('test','production') then raise exception 'Invalid environment'; end if;
 select * into plan from public.plans where id=p_plan and active and currency='brl' and price_cents>0;
 if not found then raise exception 'Plan unavailable'; end if;
 amount:=plan.price_cents;
 if nullif(btrim(p_code),'') is not null then
  select * into coupon from public.billing_coupons where code=upper(btrim(p_code)) and active
   and plan_id=p_plan and billing_mode=p_mode and expires_at>now() and used_count<max_uses
   and (restricted_user_id is null or restricted_user_id=p_user);
  if not found then raise exception 'Coupon unavailable'; end if;
  discount:=coupon.percent_off;
  amount:=round(plan.price_cents::numeric*(100-discount)/100)::integer;
 end if;
 -- BASE floor in centavos; provider may apply additional account/method restrictions.
 if amount<100 then raise exception 'Discounted amount below BASE minimum'; end if;
 return jsonb_build_object('plan_id',plan.id,'name',plan.name,'interval',plan.interval,
  'base_price_cents',plan.price_cents,'price_cents',amount,'discount_percent',discount,
  'coupon_id',coupon.id,'coupon_code',coupon.code);
end $$;

create function public.create_coupon_billing_intent(p_user uuid,p_plan uuid,p_code text,p_mode text,p_expected_price integer)
returns public.billing_intents language plpgsql security invoker set search_path='' as $$
declare quote jsonb; result public.billing_intents;
begin
 -- Serialize consumption of the last available use and lock plan terms for snapshot.
 perform 1 from public.plans where id=p_plan for share;
 perform 1 from public.billing_coupons where code=upper(btrim(p_code)) for update;
 quote:=public.quote_billing_plan(p_user,p_plan,p_code,p_mode);
 if quote->>'coupon_id' is null or p_expected_price is null or (quote->>'price_cents')::integer<>p_expected_price
 then raise exception 'Quote changed'; end if;
 insert into public.billing_intents(user_id,plan_id,name,interval,price_cents,billing_mode,coupon_id,coupon_code,base_price_cents,discount_percent)
 values(p_user,p_plan,quote->>'name',quote->>'interval',(quote->>'price_cents')::integer,p_mode,
  (quote->>'coupon_id')::uuid,quote->>'coupon_code',(quote->>'base_price_cents')::integer,(quote->>'discount_percent')::integer)
 returning * into result;
 update public.billing_coupons set used_count=used_count+1 where id=result.coupon_id;
 return result;
end $$;
revoke all on function public.quote_billing_plan(uuid,uuid,text,text),public.create_coupon_billing_intent(uuid,uuid,text,text,integer) from public,anon,authenticated;
grant execute on function public.quote_billing_plan(uuid,uuid,text,text),public.create_coupon_billing_intent(uuid,uuid,text,text,integer) to service_role;

alter table public.checkout_attempts add column last_quote timestamptz not null default 'epoch';
create function public.reserve_billing_quote(p_user uuid) returns boolean language plpgsql security invoker set search_path='' as $$
declare touched integer;
begin
 insert into public.checkout_attempts(user_id,last_attempt,last_quote) values(p_user,'epoch',now())
 on conflict(user_id) do update set last_quote=now() where public.checkout_attempts.last_quote<now()-interval '2 seconds';
 get diagnostics touched=row_count; return touched>0;
end $$;
revoke all on function public.reserve_billing_quote(uuid) from public,anon,authenticated;
grant execute on function public.reserve_billing_quote(uuid) to service_role;
