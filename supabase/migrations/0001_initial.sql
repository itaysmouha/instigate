create table squads (
  id uuid primary key default gen_random_uuid(),
  device_fingerprint text not null,
  squad_code char(6) not null unique,
  session_count int not null default 0,
  total_missions_completed int not null default 0,
  boldness_score float not null default 0,
  tier text not null default 'free' check (tier in ('free','pro')),
  created_at timestamptz not null default now()
);

create table sessions (
  id uuid primary key default gen_random_uuid(),
  squad_id uuid references squads(id),
  session_code char(6) not null unique,
  status text not null default 'lobby' check (status in ('lobby','active','ended')),
  vibe int not null default 2 check (vibe between 1 and 4),
  context_seed text check (char_length(context_seed) <= 200),
  category_weights jsonb not null default '{"bold_social":1.0,"competition":1.0,"funny_performance":1.0,"flirty":1.0,"nightlife":1.0}',
  recalibration_counter int not null default 0,
  created_at timestamptz not null default now()
);

create table players (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references sessions(id),
  supabase_user_id uuid not null,
  nickname text not null,
  comfort_level text not null default 'social' check (comfort_level in ('chill','social','bold')),
  hard_limits jsonb not null default '[]',
  created_at timestamptz not null default now()
);

create table prompts (
  id uuid primary key default gen_random_uuid(),
  text text not null,
  category text not null,
  intensity int not null check (intensity between 1 and 4),
  requires_stranger bool not null default false,
  requires_staff bool not null default false,
  requires_flirty bool not null default false,
  is_active bool not null default true,
  created_at timestamptz not null default now()
);

create table rounds (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references sessions(id),
  selected_player_id uuid not null references players(id),
  prompt_a_id uuid not null references prompts(id),
  prompt_b_id uuid not null references prompts(id),
  winner_prompt_id uuid references prompts(id),
  status text not null default 'voting' check (status in ('voting','voting_complete','mission_active','completed','skipped')),
  round_expires_at timestamptz not null,
  completion_status text check (completion_status in ('completed','skipped')),
  fun_rating text check (fun_rating in ('too_little','right','too_much')),
  created_at timestamptz not null default now()
);

create table votes (
  id uuid primary key default gen_random_uuid(),
  round_id uuid not null references rounds(id),
  player_id uuid not null references players(id),
  chosen_prompt_id uuid not null references prompts(id),
  created_at timestamptz not null default now(),
  unique(round_id, player_id)
);

create table session_history (
  id uuid primary key default gen_random_uuid(),
  squad_id uuid not null references squads(id),
  session_id uuid not null references sessions(id),
  missions_completed int not null default 0,
  missions_skipped int not null default 0,
  avg_fun_rating float,
  top_category text,
  peak_intensity_reached int,
  created_at timestamptz not null default now()
);
