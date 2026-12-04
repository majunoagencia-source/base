begin;
insert into auth.users(id,email) values('00000000-0000-4000-b000-000000000001','billing-production-fixture@example.invalid');
insert into public.plans(id,name,interval,price_cents) values('00000000-0000-4000-b000-000000000010','Fixture produção','year',9700);
insert into public.billing_intents(id,user_id,plan_id,price_cents,interval,name,billing_mode) values
('00000000-0000-4000-b000-000000000020','00000000-0000-4000-b000-000000000001','00000000-0000-4000-b000-000000000010',9700,'year','Fixture produção','production'),
('00000000-0000-4000-b000-000000000021','00000000-0000-4000-b000-000000000001','00000000-0000-4000-b000-000000000010',9700,'year','Fixture teste','test');
set local role service_role;
do $$ begin
 begin
  perform public.apply_mp_event('00000000-0000-4000-b000-000000000020','fixture-prod','fixture-customer',1,'authorized',null,'test');
  raise exception 'Expected environment rejection';
 exception when raise_exception then if sqlerrm<>'Billing environment mismatch' then raise; end if; end;
 if exists(select 1 from public.subscriptions where provider_subscription_id='mp:fixture-prod') then raise exception 'Cross-environment grant'; end if;
 perform public.apply_mp_event('00000000-0000-4000-b000-000000000020','fixture-prod','fixture-customer',1,'authorized',null,'production');
 if exists(select 1 from public.subscriptions where provider_subscription_id='mp:fixture-prod' and status='active') then raise exception 'Authorized without payment granted access'; end if;
 perform public.apply_mp_event('00000000-0000-4000-b000-000000000020','fixture-prod','fixture-customer',2,'authorized',jsonb_build_object('id','fixture-payment','status','approved','modified',floor(extract(epoch from now())*1000)::bigint,'period_end',now()+interval '1 year'),'production');
 if not exists(select 1 from public.subscriptions where provider_subscription_id='mp:fixture-prod' and status='active' and current_period_end>now()) then raise exception 'Approved canonical event did not activate'; end if;
end $$;
set local role authenticated;
do $$ begin
 begin
  perform public.apply_mp_event('00000000-0000-4000-b000-000000000020','fixture-prod','fixture-customer',3,'authorized',null,'production');
  raise exception 'Client could apply payment';
 exception when insufficient_privilege then null; end;
end $$;
reset role;
rollback;
select 'Production mode isolation, payment prerequisite and client denial passed; fixtures rolled back' as result;
