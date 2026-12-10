-- ELMNSY — جداول وضع التحدي أونلاين
-- شغّل الملف ده مرة واحدة من SQL Editor في مشروع Supabase.

create table if not exists public.rooms (
  code        text primary key,
  host_name   text not null,
  guest_name  text,
  qids        jsonb not null default '[]'::jsonb,
  host_ans    jsonb not null default '{}'::jsonb,
  guest_ans   jsonb not null default '{}'::jsonb,
  host_done   boolean not null default false,
  guest_done  boolean not null default false,
  status      text not null default 'waiting',
  created_at  timestamptz not null default now()
);

alter table public.rooms enable row level security;

-- التحدي محتاج قراءة وكتابة من غير تسجيل دخول (اللاعبين زوار).
-- الكود نفسه هو كلمة السر، والغرفة بتتقفل لما اللاعبين يخلصوا.
drop policy if exists "rooms read"   on public.rooms;
drop policy if exists "rooms insert" on public.rooms;
drop policy if exists "rooms update" on public.rooms;

create policy "rooms read"   on public.rooms for select using (true);
create policy "rooms insert" on public.rooms for insert with check (true);
create policy "rooms update" on public.rooms for update using (true) with check (true);

-- تنظيف الغرف القديمة (أقدم من يوم) — اختياري، شغّله من Scheduled jobs لو حبيت.
-- delete from public.rooms where created_at < now() - interval '1 day';

-- صلاحيات الوصول للزوار (anon) — لازمة بعد إنشاء الجداول
grant usage on schema public to anon, authenticated;
grant select, insert, update on public.rooms to anon, authenticated;
