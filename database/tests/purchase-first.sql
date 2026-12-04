begin;
insert into public.plans(id,name,interval,price_cents,active) values ('00000000-0000-4000-a000-000000000910','Fixture purchase','year',9700,true);
insert into public.billing_coupons(code,percent_off,plan_id,active,expires_at,max_uses) values ('BUYFIRST98',98,'00000000-0000-4000-a000-000000000910',true,now()+interval '1 day',1);
set local role service_role;
do $$
declare o public.checkout_orders; again public.checkout_orders;
begin
 o:=public.reserve_checkout_order('00000000-0000-4000-a000-000000000920','new-buyer@example.invalid','New Buyer',repeat('a',64),'00000000-0000-4000-a000-000000000910','BUYFIRST98',194,'production','pix');
 again:=public.reserve_checkout_order(o.id,o.buyer_email,o.buyer_name,o.receipt_hash,o.plan_id,'BUYFIRST98',194,'production','pix');
 if o.id<>again.id or o.price_cents<>194 or public.checkout_recipient(o.buyer_email) is not null or (select used_count from public.billing_coupons where code='BUYFIRST98')<>1 then raise exception 'FAIL account before payment or repeated coupon'; end if;
 begin perform public.reserve_checkout_order('00000000-0000-4000-a000-000000000921',o.buyer_email,o.buyer_name,repeat('b',64),o.plan_id,'',9700,'production','card');raise exception 'FAIL duplicated purchase';exception when raise_exception then if sqlerrm<>'Existing purchase must be resolved first' then raise; end if;end;
 perform public.apply_checkout_payment(o.id,'987654322','pending',1,null,'fixture','production',null);
 if (select user_id from public.checkout_orders where id=o.id) is not null or exists(select 1 from public.subscriptions where provider_subscription_id='mp-checkout:987654322') then raise exception 'FAIL pending granted account/access';end if;
 begin perform public.apply_checkout_payment(o.id,'987654322','approved',2,now(),'fixture','production',null);raise exception 'FAIL no recipient';exception when raise_exception then if sqlerrm<>'Recipient mismatch' then raise;end if;end;
 if public.reserve_checkout_email(o.id) then raise exception 'FAIL pending access mail';end if;
 if not public.checkout_rate_limit(repeat('b',64),1) or public.checkout_rate_limit(repeat('b',64),1) then raise exception 'FAIL throttling';end if;
end $$;
reset role;
-- Only fixture creation here, not a production account provisioning simulation.
insert into auth.users(id,email) values ('00000000-0000-4000-a000-000000000901','new-buyer@example.invalid'),('00000000-0000-4000-a000-000000000902','wrong-buyer@example.invalid');
set local role service_role;
do $$
declare approved timestamptz:=date_trunc('milliseconds',now()); o public.checkout_orders;
begin
 select * into o from public.checkout_orders where id='00000000-0000-4000-a000-000000000920';
 begin perform public.apply_checkout_payment(o.id,'987654322','approved',2,approved,'fixture','production','00000000-0000-4000-a000-000000000902');raise exception 'FAIL wrong recipient';exception when raise_exception then if sqlerrm<>'Recipient mismatch' then raise;end if;end;
 begin insert into public.billing_intents(user_id,plan_id,name,price_cents,interval,billing_mode) values('00000000-0000-4000-a000-000000000901',o.plan_id,'Duplicate',9700,'year','production');raise exception 'FAIL duplicate legacy';exception when raise_exception then if sqlerrm<>'Existing checkout purchase must be resolved first' then raise;end if;end;
 perform public.apply_checkout_payment(o.id,'987654322','approved',2,approved,'fixture','production','00000000-0000-4000-a000-000000000901');
 perform public.apply_checkout_payment(o.id,'987654322','approved',2,approved,'fixture','production','00000000-0000-4000-a000-000000000901');
 if (select count(*) from public.subscriptions where provider_subscription_id='mp-checkout:987654322' and status='active' and current_period_end=approved+interval '1 year')<>1 then raise exception 'FAIL paid access period';end if;
 if not public.reserve_checkout_email(o.id) or public.reserve_checkout_email(o.id) then raise exception 'FAIL email throttle';end if;
 perform public.apply_checkout_payment(o.id,'987654322','refunded',3,approved,'fixture','production',null);
 perform public.apply_checkout_payment(o.id,'987654322','approved',2,approved,'fixture','production',null);
 if exists(select 1 from public.subscriptions where provider_subscription_id='mp-checkout:987654322' and status='active') then raise exception 'FAIL refund replay';end if;
end $$;
reset role;
set local role anon;
do $$ begin
 begin perform 1 from public.checkout_orders;raise exception 'FAIL anonymous orders';exception when insufficient_privilege then null;end;
 begin perform public.checkout_recipient('new-buyer@example.invalid');raise exception 'FAIL email catalogue';exception when insufficient_privilege then null;end;
 begin perform public.checkout_rate_limit(repeat('c',64),100);raise exception 'FAIL anonymous throttle RPC';exception when insufficient_privilege then null;end;
end $$;
reset role;
rollback;
select 'purchase-first snapshot, guest privacy, recipient binding, replay, access and mail throttle passed; rolled back' as result;
