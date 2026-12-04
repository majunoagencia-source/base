begin;
insert into auth.users(id,email) values ('00000000-0000-4000-a000-000000000801','pix-fixture@example.invalid');
insert into public.plans(id,name,interval,price_cents,active) values ('00000000-0000-4000-a000-000000000810','Pix fixture','year',9700,true);
insert into public.billing_coupons(code,percent_off,plan_id,active,expires_at,max_uses,restricted_user_id) values ('PIXFIX98',98,'00000000-0000-4000-a000-000000000810',true,now()+interval '1 day',1,'00000000-0000-4000-a000-000000000801');
set local role service_role;
do $$
declare i public.billing_intents; o public.pix_orders; again public.pix_orders; approved timestamptz:=date_trunc('milliseconds',now());
begin
 i:=public.create_coupon_billing_intent('00000000-0000-4000-a000-000000000801','00000000-0000-4000-a000-000000000810','PIXFIX98','production',194);
 begin
  perform public.reserve_pix_order(i.user_id,i.plan_id,'production','PIXFIX98',194,i.id);
  raise exception 'FAIL accepted open recurring';
 exception when raise_exception then if sqlerrm<>'Cancel the recurring checkout before choosing Pix' then raise; end if; end;
 update public.billing_intents set state='cancelled' where id=i.id;
 begin
  perform public.reserve_pix_order(i.user_id,i.plan_id,'production','PIXFIX98',194,i.id);
  raise exception 'FAIL transfer without explicit switch';
 exception when raise_exception then if sqlerrm<>'Source checkout cannot transfer discount' then raise; end if; end;
 update public.billing_intents set pix_transfer_allowed=true where id=i.id;
 o:=public.reserve_pix_order(i.user_id,i.plan_id,'production','PIXFIX98',194,i.id);
 again:=public.reserve_pix_order(i.user_id,i.plan_id,'production','PIXFIX98',194,i.id);
 if o.id<>again.id or o.price_cents<>194 or (select used_count from public.billing_coupons where code='PIXFIX98')<>1 then raise exception 'FAIL reservation snapshot/idempotency'; end if;
 begin
  insert into public.billing_intents(user_id,plan_id,name,price_cents,interval,billing_mode) values(i.user_id,i.plan_id,'Duplicate',9700,'year','production');
  raise exception 'FAIL duplicate recurring';
 exception when raise_exception then if sqlerrm<>'Existing Pix purchase must be resolved first' then raise; end if; end;
 perform public.apply_pix_payment(o.id,'987654321','pending',1,null,'fixture','production');
 if exists(select 1 from public.subscriptions where user_id=i.user_id and status='active') then raise exception 'FAIL pending granted access'; end if;
 perform public.apply_pix_payment(o.id,'987654321','approved',2,approved,'fixture','production');
 perform public.apply_pix_payment(o.id,'987654321','approved',2,approved,'fixture','production');
 if (select current_period_end from public.subscriptions where user_id=i.user_id)<>approved+interval '1 year' or (select count(*) from public.subscriptions where user_id=i.user_id and status='active')<>1 then raise exception 'FAIL paid period'; end if;
 perform public.apply_pix_payment(o.id,'987654321','refunded',3,approved,'fixture','production');
 perform public.apply_pix_payment(o.id,'987654321','approved',2,approved,'fixture','production');
 perform public.apply_pix_payment(o.id,'987654321','approved',3,approved,'fixture','production');
 if exists(select 1 from public.subscriptions where user_id=i.user_id and status='active') then raise exception 'FAIL stale approval reactivated'; end if;
 begin
  perform public.apply_pix_payment(o.id,'987654321','approved',4,approved,'fixture','test');
  raise exception 'FAIL cross environment';
 exception when raise_exception then if sqlerrm<>'Invalid Pix event' then raise; end if; end;
end $$;
reset role;
set local role authenticated;
do $$ begin
 begin perform public.reserve_pix_order(null,null,'production','',100,null); raise exception 'FAIL member RPC'; exception when insufficient_privilege then null; end;
 begin perform 1 from public.pix_orders; raise exception 'FAIL private orders'; exception when insufficient_privilege then null; end;
end $$;
reset role;
rollback;
select 'pix reservation, transfer, paid access, replay, revocation and private permissions passed' as result;
