create table public.chat_conversations (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  visitor_key text,
  user_id uuid,
  title text not null default 'New conversation',
  last_message_at timestamptz not null default now()
);
create table public.chat_messages (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  conversation_id uuid not null references public.chat_conversations(id) on delete cascade,
  role text not null check (role in ('user','assistant')),
  content text not null
);
grant select on public.chat_conversations to authenticated;
grant select on public.chat_messages to authenticated;
grant all on public.chat_conversations to service_role;
grant all on public.chat_messages to service_role;
alter table public.chat_conversations enable row level security;
alter table public.chat_messages enable row level security;
create policy "staff read chats" on public.chat_conversations for select to authenticated
  using ((select public.is_smla_staff((select auth.uid()))));
create policy "staff read chat messages" on public.chat_messages for select to authenticated
  using ((select public.is_smla_staff((select auth.uid()))));
create index chat_conversations_visitor_idx on public.chat_conversations (visitor_key);
create index chat_conversations_user_idx on public.chat_conversations (user_id, last_message_at desc);
create index chat_conversations_last_idx on public.chat_conversations (last_message_at desc);
create index chat_messages_conv_idx on public.chat_messages (conversation_id, created_at);