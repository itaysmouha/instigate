create or replace function advance_round_if_complete()
returns trigger as $$
declare
  v_count int;
  p_count int;
  is_expired bool;
begin
  select count(*) into v_count from votes where round_id = new.round_id;
  select count(*) into p_count from players where session_id = (
    select session_id from rounds where id = new.round_id
  );
  select now() > round_expires_at into is_expired from rounds where id = new.round_id;
  if v_count >= p_count or is_expired then
    update rounds set
      status = 'voting_complete',
      winner_prompt_id = (
        select chosen_prompt_id from votes
        where round_id = new.round_id
        group by chosen_prompt_id
        order by count(*) desc limit 1
      )
    where id = new.round_id and status = 'voting';
  end if;
  return new;
end;
$$ language plpgsql;

create trigger on_vote_inserted
after insert on votes
for each row execute function advance_round_if_complete();

create index idx_prompts_filter on prompts(intensity, category) where is_active = true;
create index idx_votes_round on votes(round_id);
create index idx_rounds_session on rounds(session_id, status);
create index idx_players_session on players(session_id);
