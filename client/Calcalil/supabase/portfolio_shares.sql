-- Family Portfolio Shares tool (/portfolio-shares)
-- Run once in the Supabase dashboard → SQL Editor.

create table if not exists public.portfolios (
  id                 uuid primary key default gen_random_uuid(),
  user_id            uuid not null references auth.users(id) on delete cascade,
  name               text not null,
  current_value      numeric not null default 0 check (current_value >= 0),
  current_value_date date,
  created_at         timestamptz not null default now()
);

create table if not exists public.portfolio_members (
  id           uuid primary key default gen_random_uuid(),
  portfolio_id uuid not null references public.portfolios(id) on delete cascade,
  user_id      uuid not null references auth.users(id) on delete cascade,
  name         text not null,
  created_at   timestamptz not null default now()
);

create table if not exists public.portfolio_transactions (
  id           uuid primary key default gen_random_uuid(),
  portfolio_id uuid not null references public.portfolios(id) on delete cascade,
  member_id    uuid not null references public.portfolio_members(id) on delete cascade,
  user_id      uuid not null references auth.users(id) on delete cascade,
  tx_date      date not null,
  type         text not null check (type in ('deposit', 'withdrawal')),
  amount       numeric not null check (amount > 0),
  value_before numeric not null check (value_before >= 0),
  note         text,
  created_at   timestamptz not null default now()
);

create index if not exists portfolio_members_portfolio_idx on public.portfolio_members(portfolio_id);
create index if not exists portfolio_transactions_portfolio_idx on public.portfolio_transactions(portfolio_id);

-- Row Level Security: each user sees and edits only their own rows
alter table public.portfolios             enable row level security;
alter table public.portfolio_members      enable row level security;
alter table public.portfolio_transactions enable row level security;

drop policy if exists "own portfolios" on public.portfolios;
create policy "own portfolios" on public.portfolios
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "own portfolio members" on public.portfolio_members;
create policy "own portfolio members" on public.portfolio_members
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "own portfolio transactions" on public.portfolio_transactions;
create policy "own portfolio transactions" on public.portfolio_transactions
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());
