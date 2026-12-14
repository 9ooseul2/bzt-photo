-- 실시간 함께 있기 "끄기 스위치" (방명록 · 영상관에서 다른 방문자 개구리 보이기)
-- Supabase 대시보드 → SQL Editor 에 붙여 넣고 Run 한 번.
--
-- 끄기: Table Editor → site_flags → key 가 realtime 인 줄의 enabled 를 false 로 바꾸고 Save
-- 켜기: 같은 칸을 true 로
-- 꺼져 있으면 그다음에 방명록 · 영상관에 들어오는 방문자부터 다른 개구리가 안 보이고 혼자 보기가 된다.
-- 방명록 쓰기 · 읽기 · 지우기와 영상은 그대로. (이미 방 안에 있던 사람은 나갈 때까지 그대로)
-- 표가 없으면 켜진 것으로 본다.

create table if not exists public.site_flags (
  key text primary key,
  enabled boolean not null default true
);

alter table public.site_flags enable row level security;

-- 누구나 읽기만 가능 (바꾸기는 대시보드에서 관리자만)
drop policy if exists "site_flags are readable by everyone" on public.site_flags;
create policy "site_flags are readable by everyone"
  on public.site_flags for select
  to anon, authenticated
  using (true);

insert into public.site_flags (key, enabled)
values ('realtime', true)
on conflict (key) do nothing;
