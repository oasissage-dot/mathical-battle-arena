-- Mathical Battle Arena: PUBLIC nickname scoreboard, no sign-in.
-- Run ONCE in the existing project's SQL Editor. Existing tables are not changed.
-- Results are client-submitted; this is a friendly scoreboard, not a verified competition.
begin;

create table public.mathical_battles (
  id uuid primary key,
  player_one text not null check (char_length(btrim(player_one)) between 1 and 30),
  player_two text not null check (char_length(btrim(player_two)) between 1 and 30),
  creature_one text not null check (creature_one in (
    'Lunabelle','Frostwing','Flareclaw','Leafbloom','Voltstrike','Aquafinn',
    'Shadowfang','Starshine','Terrabear','Skyfeather','Mysticat','Steelosaur'
  )),
  creature_two text not null check (creature_two in (
    'Lunabelle','Frostwing','Flareclaw','Leafbloom','Voltstrike','Aquafinn',
    'Shadowfang','Starshine','Terrabear','Skyfeather','Mysticat','Steelosaur'
  )),
  hp_one smallint not null check (hp_one between 0 and 150),
  hp_two smallint not null check (hp_two between 0 and 150),
  winner smallint not null check (winner in (-1,0,1)),
  turns integer not null check (turns between 1 and 100000),
  created_at timestamptz not null default now(),
  constraint mathical_different_nicknames check (lower(btrim(player_one)) <> lower(btrim(player_two))),
  constraint mathical_valid_winner check (
    (winner = -1 and hp_one = 0 and hp_two = 0)
    or (winner = 0 and hp_one > 0 and hp_two = 0)
    or (winner = 1 and hp_one = 0 and hp_two > 0)
  )
);
comment on table public.mathical_battles is 'Public user-submitted Mathical Battle Arena results. Use nicknames, not personal information. Winner: -1 draw, 0 Player 1, 1 Player 2.';
create index mathical_battles_created_at_idx on public.mathical_battles (created_at desc, id desc);

alter table public.mathical_battles enable row level security;
-- Only read and insert; no public edits, deletes, or client-specified timestamps.
revoke all on table public.mathical_battles from public, anon, authenticated;
grant select on table public.mathical_battles to anon, authenticated;
grant insert(id,player_one,player_two,creature_one,creature_two,hp_one,hp_two,winner,turns)
  on table public.mathical_battles to anon, authenticated;
create policy "Public may read battle results"
  on public.mathical_battles for select to anon, authenticated using (true);
create policy "Public may submit completed battles"
  on public.mathical_battles for insert to anon, authenticated with check (true);

commit;
