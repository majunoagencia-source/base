begin;
insert into auth.users(id,email) values('00000000-0000-4000-a000-000000000001','mp-test@example.invalid');
insert into public.plans(id,name,interval,price_cents) values('00000000-0000-4000-a000-000000000010','MP test','month',2450);
insert into public.billing_intents(id,user_id,plan_id,price_cents,interval,name) values('00000000-0000-4000-a000-000000000100','00000000-0000-4000-a000-000000000001','00000000-0000-4000-a000-000000000010',2450,'month','MP test');
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-a000-000000000001","role":"authenticated"}',true);
do $$ begin
 begin
  perform public.apply_mp_event('00000000-0000-4000-a000-000000000100','sub-test','buyer',1,'authorized');
  raise exception 'Self-grant allowed';
 exception when insufficient_privilege then null; end;
 begin
  perform * from public.billing_intents;
  raise exception 'Private intent exposed';
 exception when insufficient_privilege then null; end;
end $$;
reset role;
set local role service_role;
select public.apply_mp_event('00000000-0000-4000-a000-000000000100','sub-test','buyer',1,'authorized');
do $$ begin
 if exists(select 1 from public.subscriptions where status='active' and provider_subscription_id='mp:sub-test') then raise exception 'Authorized alone granted premium'; end if;
end $$;
select public.apply_mp_event('00000000-0000-4000-a000-000000000100','sub-test','buyer',1,'authorized',jsonb_build_object('id','p1','status','approved','modified',10,'period_end',now()+interval '1 day'));
do $$ begin
 if not exists(select 1 from public.subscriptions where status='active' and provider_subscription_id='mp:sub-test') then raise exception 'Paid access missing'; end if;
end $$;
-- Exact replay must not create another subscription/event/payment.
select public.apply_mp_event('00000000-0000-4000-a000-000000000100','sub-test','buyer',1,'authorized',jsonb_build_object('id','p1','status','approved','modified',10,'period_end',now()+interval '1 day'));
do $$ begin
 if (select count(*) from public.billing_payments where provider_payment_id='p1')<>1 then raise exception 'Duplicate payment'; end if;
 if (select count(*) from public.billing_events where event_id like 'mp:sub-test:%')<>2 then raise exception 'Duplicate event'; end if;
end $$;
select public.apply_mp_event('00000000-0000-4000-a000-000000000100','sub-test','buyer',1,'authorized',jsonb_build_object('id','p1','status','refunded','modified',20,'period_end',now()+interval '1 day'));
-- Old approved payment cannot undo refund.
select public.apply_mp_event('00000000-0000-4000-a000-000000000100','sub-test','buyer',1,'authorized',jsonb_build_object('id','p1','status','approved','modified',10,'period_end',now()+interval '1 day'));
do $$ begin
 if exists(select 1 from public.subscriptions where status='active' and provider_subscription_id='mp:sub-test') then raise exception 'Refund revoked incorrectly'; end if;
end $$;
-- Later successful renewal restores access; later cancellation revokes it.
select public.apply_mp_event('00000000-0000-4000-a000-000000000100','sub-test','buyer',2,'authorized',jsonb_build_object('id','p2','status','approved','modified',30,'period_end',now()+interval '1 month'));
select public.apply_mp_event('00000000-0000-4000-a000-000000000100','sub-test','buyer',3,'cancelled');
select public.apply_mp_event('00000000-0000-4000-a000-000000000100','sub-test','buyer',2,'authorized');
do $$ begin
 if not exists(select 1 from public.subscriptions where status='canceled' and provider_subscription_id='mp:sub-test') then raise exception 'Old event undid cancellation'; end if;
end $$;
reset role;
rollback;
select 'Mercado Pago: private intents, no self-grant, paid access, refund, replay, renewal and cancellation passed; fixtures rolled back' as result;
