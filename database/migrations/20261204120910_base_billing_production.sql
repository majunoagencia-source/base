-- Additive environment isolation. Existing rows remain explicitly test.
alter table public.billing_intents add column billing_mode text not null default 'test' check (billing_mode in ('test','production'));
drop index public.billing_intents_open_user_idx;
create unique index billing_intents_open_user_idx on public.billing_intents(user_id,billing_mode) where state <> 'cancelled';
-- Keep the six-argument service-only function for compatibility. New gateway always
-- supplies the environment to this guarded overload before applying any event.
create function public.apply_mp_event(p_intent uuid,p_subscription text,p_customer text,p_version bigint,p_status text,p_payment jsonb,p_mode text)
returns void language plpgsql security invoker set search_path='' as $$
declare item public.billing_intents;
begin
 select * into strict item from public.billing_intents where id=p_intent for update;
 if p_mode is null or p_mode not in ('test','production') or item.billing_mode<>p_mode then raise exception 'Billing environment mismatch'; end if;
 perform public.apply_mp_event(p_intent,p_subscription,p_customer,p_version,p_status,p_payment);
end $$;
revoke all on function public.apply_mp_event(uuid,text,text,bigint,text,jsonb,text) from public,anon,authenticated;
grant execute on function public.apply_mp_event(uuid,text,text,bigint,text,jsonb,text) to service_role;
