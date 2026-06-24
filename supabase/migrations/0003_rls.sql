alter table squads enable row level security;
alter table sessions enable row level security;
alter table players enable row level security;
alter table prompts enable row level security;
alter table rounds enable row level security;
alter table votes enable row level security;
alter table session_history enable row level security;

create policy "prompts_read" on prompts for select using (true);
create policy "sessions_read" on sessions for select using (true);
create policy "rounds_read" on rounds for select using (true);
create policy "votes_read" on votes for select using (true);
create policy "players_read_own" on players for select
  using (supabase_user_id = auth.uid());
