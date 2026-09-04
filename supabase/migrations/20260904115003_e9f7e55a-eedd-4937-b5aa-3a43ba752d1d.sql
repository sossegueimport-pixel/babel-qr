alter table public.translation_sessions
  drop column if exists conversation_state,
  drop column if exists state_sequence,
  drop column if exists state_updated_at,
  drop column if exists last_activity_at,
  drop column if exists end_reason;

create table public.conversation_rooms (
  id uuid primary key default gen_random_uuid(),
  room_key text not null unique,
  state text not null default 'IDLE',
  state_sequence integer not null default 0,
  caller_identity text,
  end_reason text,
  last_activity_at timestamptz not null default now(),
  state_updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

grant all on public.conversation_rooms to service_role;
alter table public.conversation_rooms enable row level security;

create index conversation_rooms_activity_idx on public.conversation_rooms (last_activity_at)
  where state in ('ACCEPTED', 'ACTIVE');