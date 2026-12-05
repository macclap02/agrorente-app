create table if not exists public.crops (
  id text primary key,
  name text not null,
  image_url text,
  summary text,
  full_description text,
  agronomy text,
  inputs text,
  profitability text,
  climate text,
  cycle_days int,
  created_at timestamptz default now()
);

alter table public.crops enable row level security;

-- Lecture publique (tout le monde peut lire)
do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'crops' and policyname = 'crops read all'
  ) then
    create policy "crops read all"
      on public.crops
      for select
      using (true);
  end if;
end $$;
