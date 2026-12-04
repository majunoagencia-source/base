begin;
insert into auth.users(id,email) values
 ('00000000-0000-4000-c000-000000000001','coupon-a@example.invalid'),
 ('00000000-0000-4000-c000-000000000002','coupon-b@example.invalid');
insert into public.plans(id,name,interval,price_cents,active) values
 ('00000000-0000-4000-c000-000000000010','Fixture cupom anual','year',9700,true);
insert into public.billing_coupons(code,percent_off,plan_id,active,expires_at,max_uses,restricted_user_id) values
 ('FIXTURE98',98,'00000000-0000-4000-c000-000000000010',true,now()+interval '1 day',1,'00000000-0000-4000-c000-000000000001');
set local role service_role;
do $$
declare q jsonb; i public.billing_intents;
begin
 q:=public.quote_billing_plan('00000000-0000-4000-c000-000000000001','00000000-0000-4000-c000-000000000010',' fixture98 ','production');
 if (q->>'price_cents')::int<>194 or (q->>'base_price_cents')::int<>9700 then raise exception 'Incorrect discount'; end if;
 if (select used_count from public.billing_coupons where code='FIXTURE98')<>0 then raise exception 'Preview consumed coupon'; end if;
 begin
  perform public.quote_billing_plan('00000000-0000-4000-c000-000000000002','00000000-0000-4000-c000-000000000010','FIXTURE98','production');
  raise exception 'Wrong user accepted';
 exception when raise_exception then if sqlerrm<>'Coupon unavailable' then raise; end if; end;
 begin
  perform public.quote_billing_plan('00000000-0000-4000-c000-000000000001','00000000-0000-4000-c000-000000000010','FIXTURE98','test');
  raise exception 'Wrong mode accepted';
 exception when raise_exception then if sqlerrm<>'Coupon unavailable' then raise; end if; end;
 begin
  perform public.create_coupon_billing_intent('00000000-0000-4000-c000-000000000001','00000000-0000-4000-c000-000000000010','FIXTURE98','production',1);
  raise exception 'Client price accepted';
 exception when raise_exception then if sqlerrm<>'Quote changed' then raise; end if; end;
 if (select used_count from public.billing_coupons where code='FIXTURE98')<>0 then raise exception 'Failed reservation consumed coupon'; end if;
 i:=public.create_coupon_billing_intent('00000000-0000-4000-c000-000000000001','00000000-0000-4000-c000-000000000010','FIXTURE98','production',194);
 if i.price_cents<>194 or i.base_price_cents<>9700 or i.discount_percent<>98 or i.coupon_code<>'FIXTURE98' then raise exception 'Snapshot incorrect'; end if;
 if (select used_count from public.billing_coupons where code='FIXTURE98')<>1 then raise exception 'Reservation not consumed'; end if;
 begin
  perform public.create_coupon_billing_intent('00000000-0000-4000-c000-000000000001','00000000-0000-4000-c000-000000000010','FIXTURE98','production',194);
  raise exception 'Limit bypass';
 exception when raise_exception then if sqlerrm<>'Coupon unavailable' then raise; end if; end;
 if not public.reserve_billing_quote('00000000-0000-4000-c000-000000000002') then raise exception 'Quote throttle initial failure'; end if;
 if public.reserve_billing_quote('00000000-0000-4000-c000-000000000002') then raise exception 'Quote throttle bypass'; end if;
 if not public.reserve_checkout('00000000-0000-4000-c000-000000000002') then raise exception 'Quote blocked immediate checkout'; end if;
end $$;
reset role;
update public.billing_coupons set used_count=0,expires_at=now()-interval '1 second' where code='FIXTURE98';
set local role service_role;
do $$ begin
 begin
  perform public.quote_billing_plan('00000000-0000-4000-c000-000000000001','00000000-0000-4000-c000-000000000010','FIXTURE98','production');
  raise exception 'Expired accepted';
 exception when raise_exception then if sqlerrm<>'Coupon unavailable' then raise; end if; end;
end $$;
reset role;
update public.billing_coupons set expires_at=now()+interval '1 day',percent_off=99 where code='FIXTURE98';
set local role service_role;
do $$ begin
 begin
  perform public.quote_billing_plan('00000000-0000-4000-c000-000000000001','00000000-0000-4000-c000-000000000010','FIXTURE98','production');
  raise exception 'Below minimum accepted';
 exception when raise_exception then if sqlerrm<>'Discounted amount below BASE minimum' then raise; end if; end;
end $$;
reset role;
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-c000-000000000002","role":"authenticated"}',true);
do $$ begin
 if exists(select 1 from public.billing_coupons) then raise exception 'Member read coupon catalogue'; end if;
 begin
  perform public.quote_billing_plan('00000000-0000-4000-c000-000000000001','00000000-0000-4000-c000-000000000010','FIXTURE98','production');
  raise exception 'Member impersonated quote';
 exception when insufficient_privilege then null; end;
 begin
  update public.billing_coupons set used_count=0;
  raise exception 'Member altered usage';
 exception when insufficient_privilege then null; end;
 begin
  insert into public.billing_coupons(code,percent_off,plan_id,expires_at) values('FORGED98',98,'00000000-0000-4000-c000-000000000010',now()+interval '1 day');
  raise exception 'Member created coupon';
 exception when insufficient_privilege then null; end;
end $$;
reset role;
rollback;
select 'Coupon discount, snapshot, limits, mode/user/expiry guards, minimum, quote throttle and client denial passed; rolled back' as result;
