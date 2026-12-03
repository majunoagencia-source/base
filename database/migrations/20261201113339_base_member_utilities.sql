create table public.shopping_lists (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references auth.users(id) on delete cascade,
 name text not null check(char_length(name) between 1 and 120),
 items jsonb not null check(jsonb_typeof(items)='array' and jsonb_array_length(items)<=500 and octet_length(items::text)<=65536),
 created_at timestamptz not null default now()
);
create index shopping_owner_idx on public.shopping_lists(owner_id);
create table public.tool_results (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references auth.users(id) on delete cascade,
 tool_slug text not null check(tool_slug in ('hydration','baker','cmv','price','yield','correction','cooking','density')),
 inputs jsonb not null check(jsonb_typeof(inputs)='object' and octet_length(inputs::text)<=4096),
 result double precision not null check(result>=0 and result<'Infinity'::double precision),
 created_at timestamptz not null default now()
);
create index tools_owner_idx on public.tool_results(owner_id);
alter table public.shopping_lists enable row level security;
alter table public.tool_results enable row level security;
revoke all on public.shopping_lists,public.tool_results from anon,authenticated;
grant select,insert,update,delete on public.shopping_lists to authenticated;
grant select,insert,delete on public.tool_results to authenticated;
create policy shopping_owner on public.shopping_lists for all to authenticated using(owner_id=(select auth.uid())) with check(owner_id=(select auth.uid()));
create policy tools_owner on public.tool_results for all to authenticated using(owner_id=(select auth.uid())) with check(owner_id=(select auth.uid()));
