create extension if not exists pgcrypto;

create table if not exists public.portfolio_admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  created_at timestamptz not null default now()
);

create table if not exists public.site_content (
  id text primary key default 'main',
  hero_greeting text not null default '',
  hero_name text not null default '',
  hero_description text not null default '',
  hero_avatar_url text not null default '',
  about_paragraphs text[] not null default '{}',
  about_highlights jsonb not null default '[]'::jsonb,
  about_cta_text text not null default '',
  skills_footer text not null default '',
  contact_title text not null default '',
  contact_items jsonb not null default '[]'::jsonb,
  thank_you_text text not null default '',
  updated_at timestamptz not null default now()
);

create table if not exists public.projects (
  id text primary key default gen_random_uuid()::text,
  title text not null,
  description text not null default '',
  short_desc text not null default '',
  image_url text not null default '',
  thumbnail_fit text not null default 'cover' check (thumbnail_fit in ('cover', 'contain')),
  thumbnail_position text not null default 'center',
  thumbnail_scale numeric not null default 1 check (thumbnail_scale between 1 and 3),
  visual_type text not null default 'image' check (visual_type in ('image', 'chart')),
  chart_points jsonb not null default '[]'::jsonb,
  category text not null default 'personal' check (category in ('personal', 'team', 'design')),
  stack text[] not null default '{}',
  overview text not null default '',
  goal text not null default '',
  difficulties text[] not null default '{}',
  outputs text[] not null default '{}',
  detail_images text[] not null default '{}',
  full_page_images text[] not null default '{}',
  challenge_images text[] not null default '{}',
  project_links jsonb not null default '[]'::jsonb,
  case_study jsonb not null default '{}'::jsonb,
  link_url text not null default '',
  github_url text not null default '',
  is_published boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.skill_groups (
  id text primary key,
  category text not null,
  icon_name text not null default 'Code2' check (icon_name in ('GitBranch', 'Database', 'Code2', 'Palette')),
  color text not null default 'from-blue-500 to-cyan-500',
  sort_order integer not null default 0,
  updated_at timestamptz not null default now()
);

create table if not exists public.skill_items (
  id bigint generated always as identity primary key,
  group_id text not null references public.skill_groups(id) on delete cascade,
  label text not null,
  sort_order integer not null default 0
);

create or replace function public.is_portfolio_admin()
returns boolean
language sql
security definer
set search_path = public
as $$
  select
    coalesce(auth.jwt() ->> 'email', '') in (
      'admin@yunjis-portfolio.local',
      'yunw0117@gmail.com'
    )
    or exists (
      select 1
      from public.portfolio_admins
      where user_id = auth.uid()
    );
$$;

alter table public.portfolio_admins enable row level security;
alter table public.site_content enable row level security;
alter table public.projects enable row level security;
alter table public.skill_groups enable row level security;
alter table public.skill_items enable row level security;

drop policy if exists "Admins can read themselves" on public.portfolio_admins;
create policy "Admins can read themselves"
on public.portfolio_admins for select
using (user_id = auth.uid());

drop policy if exists "Public can read site content" on public.site_content;
create policy "Public can read site content"
on public.site_content for select
using (true);

drop policy if exists "Admins can manage site content" on public.site_content;
create policy "Admins can manage site content"
on public.site_content for all
using (public.is_portfolio_admin())
with check (public.is_portfolio_admin());

drop policy if exists "Public can read published projects" on public.projects;
create policy "Public can read published projects"
on public.projects for select
using (is_published = true);

drop policy if exists "Admins can manage projects" on public.projects;
create policy "Admins can manage projects"
on public.projects for all
using (public.is_portfolio_admin())
with check (public.is_portfolio_admin());

drop policy if exists "Public can read skill groups" on public.skill_groups;
create policy "Public can read skill groups"
on public.skill_groups for select
using (true);

drop policy if exists "Admins can manage skill groups" on public.skill_groups;
create policy "Admins can manage skill groups"
on public.skill_groups for all
using (public.is_portfolio_admin())
with check (public.is_portfolio_admin());

drop policy if exists "Public can read skill items" on public.skill_items;
create policy "Public can read skill items"
on public.skill_items for select
using (true);

drop policy if exists "Admins can manage skill items" on public.skill_items;
create policy "Admins can manage skill items"
on public.skill_items for all
using (public.is_portfolio_admin())
with check (public.is_portfolio_admin());

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'portfolio-images',
  'portfolio-images',
  true,
  10485760,
  array['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'image/svg+xml']
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Public can read portfolio images" on storage.objects;
create policy "Public can read portfolio images"
on storage.objects for select
using (bucket_id = 'portfolio-images');

drop policy if exists "Admins can upload portfolio images" on storage.objects;
create policy "Admins can upload portfolio images"
on storage.objects for insert
with check (bucket_id = 'portfolio-images' and public.is_portfolio_admin());

drop policy if exists "Admins can update portfolio images" on storage.objects;
create policy "Admins can update portfolio images"
on storage.objects for update
using (bucket_id = 'portfolio-images' and public.is_portfolio_admin())
with check (bucket_id = 'portfolio-images' and public.is_portfolio_admin());

drop policy if exists "Admins can delete portfolio images" on storage.objects;
create policy "Admins can delete portfolio images"
on storage.objects for delete
using (bucket_id = 'portfolio-images' and public.is_portfolio_admin());

insert into public.site_content (
  id,
  hero_greeting,
  hero_name,
  hero_description,
  about_paragraphs,
  about_highlights,
  about_cta_text,
  skills_footer,
  contact_title,
  contact_items,
  thank_you_text
)
values (
  'main',
  'Hi, I''m',
  'Yunji',
  '아름답고 모던한 인터페이스와 견고한 애플리케이션을 만드는 것을 좋아하는 풀스택 개발자입니다.',
  array[
    '안녕하세요. 디자인 의도를 실제로 동작하는 웹 경험으로 구현하는 김윤지입니다.',
    'React와 TypeScript를 중심으로 사용자에게 필요한 정보를 명확하게 전달하고, 자연스럽게 탐색하고 행동할 수 있는 인터페이스를 만들고 있습니다. Figma를 활용한 화면 설계부터 프론트엔드 개발, 데이터 연동, 배포와 운영까지 웹서비스 제작의 전 과정을 경험했습니다.',
    '실무에서는 126개 제품의 커머스 상세페이지를 제작하며 제품의 강점과 구매 흐름을 시각적으로 설계했습니다. 개발 프로젝트에서는 Next.js, Supabase 등의 기술을 활용해 아이디어를 실제로 사용할 수 있는 서비스로 구현했습니다.',
    '보기 좋은 화면에 그치지 않고, 사용자의 경험과 서비스의 목적을 함께 생각하는 디자이너이자 개발자가 되고자 합니다.'
  ],
  '[
    {"iconName":"Zap","title":"DESIGN TO DEVELOPMENT","description":"디자인 의도를 반응형 웹 인터페이스로 정확하게 구현합니다."},
    {"iconName":"CheckCircle2","title":"SERVICE DEVELOPMENT","description":"기획부터 개발, 배포와 운영까지 서비스 제작 과정을 경험했습니다."},
    {"iconName":"Users","title":"126 PRODUCT PAGES","description":"126개 제품의 상세페이지를 제작하며 제품별 정보 구조와 구매 흐름을 설계했습니다."}
  ]'::jsonb,
  '디자인과 개발을 연결해 아이디어를 실제 서비스로 완성합니다.',
  '많은 기술을 알고 있다는 것보다, 어떤 기술로 무엇을 만들었는지를 보여드립니다.',
  'LET’S WORK TOGETHER',
  '[
    {"label":"Email","value":"yunw0117@gmail.com","url":"mailto:yunw0117@gmail.com"},
    {"label":"Github","value":"yunji117","url":"https://github.com/yunji117"}
  ]'::jsonb,
  'Thank you for visiting.'
)
on conflict (id) do nothing;

insert into public.skill_groups (id, category, icon_name, color, sort_order)
values
  ('core-expertise', 'CORE EXPERTISE', 'Code2', 'from-blue-500 to-violet-500', 0),
  ('project-experience', 'PROJECT EXPERIENCE', 'GitBranch', 'from-cyan-500 to-blue-500', 1),
  ('familiar-with', 'FAMILIAR WITH', 'Database', 'from-purple-500 to-pink-500', 2),
  ('additional-tools', 'Additional Tools', 'Palette', 'from-amber-500 to-rose-500', 3)
on conflict (id) do nothing;

insert into public.skill_items (group_id, label, sort_order)
select group_id, label, sort_order
from (
  values
    ('core-expertise', 'React', 0),
    ('core-expertise', 'TypeScript', 1),
    ('core-expertise', 'Next.js', 2),
    ('core-expertise', 'Tailwind CSS', 3),
    ('core-expertise', 'Supabase', 4),
    ('core-expertise', 'Figma', 5),
    ('project-experience', 'JavaScript', 0),
    ('project-experience', 'HTML / CSS', 1),
    ('project-experience', 'Vite', 2),
    ('project-experience', 'Node.js', 3),
    ('project-experience', 'Express', 4),
    ('project-experience', 'REST API', 5),
    ('project-experience', 'PostgreSQL / MySQL', 6),
    ('project-experience', 'Git / GitHub', 7),
    ('project-experience', 'Vercel', 8),
    ('project-experience', 'Postman', 9),
    ('project-experience', 'npm / yarn', 10),
    ('familiar-with', 'NestJS', 0),
    ('familiar-with', 'MongoDB', 1),
    ('familiar-with', 'Firebase', 2),
    ('familiar-with', 'Docker', 3),
    ('familiar-with', 'AWS', 4),
    ('familiar-with', 'Electron', 5),
    ('familiar-with', 'Jest', 6),
    ('familiar-with', 'Blender', 7),
    ('familiar-with', 'Adobe Photoshop', 8),
    ('additional-tools', 'CapCut', 0),
    ('additional-tools', 'VLLO', 1),
    ('additional-tools', 'Notion', 2),
    ('additional-tools', 'Slack', 3),
    ('additional-tools', 'VS Code', 4),
    ('additional-tools', 'Ubuntu', 5),
    ('additional-tools', 'PowerShell', 6)
) as seed(group_id, label, sort_order)
where not exists (
  select 1
  from public.skill_items
  where public.skill_items.group_id = seed.group_id
);

-- Google 관리자 계정: yunw0117@gmail.com
insert into public.portfolio_admins (user_id, email)
select id, email
from auth.users
where email = 'yunw0117@gmail.com'
on conflict (user_id) do update set email = excluded.email;

-- Extensible project categories and subsections
begin;
create table if not exists public.project_categories (
  id text primary key default gen_random_uuid()::text,
  name text not null check (length(trim(name)) > 0),
  created_at timestamptz not null default now()
);
create unique index if not exists project_categories_name_unique
  on public.project_categories (lower(trim(name)));
insert into public.project_categories (id, name) values
  ('personal', '개인 프로젝트'), ('team', '팀 프로젝트'), ('design', '디자인 작업')
on conflict do nothing;
alter table public.project_categories enable row level security;
drop policy if exists "Public can read categories" on public.project_categories;
create policy "Public can read categories" on public.project_categories for select using (true);
drop policy if exists "Admins can add categories" on public.project_categories;
create policy "Admins can add categories" on public.project_categories for insert
  with check (public.is_portfolio_admin());
-- No UPDATE or DELETE policies: saved categories stay available.
grant select on public.project_categories to anon, authenticated;
grant insert on public.project_categories to authenticated;
alter table public.projects drop constraint if exists projects_category_check;
alter table public.projects add column if not exists sections jsonb not null default '[]'::jsonb;
alter table public.projects drop constraint if exists projects_category_fkey;
alter table public.projects add constraint projects_category_fkey
  foreign key (category) references public.project_categories(id) on delete restrict;
-- Table grants are required in addition to RLS policies.
-- Public visitors can read only published projects; only admins can write.
alter table public.projects enable row level security;
grant usage on schema public to anon, authenticated;
grant select on public.projects to anon;
grant select, insert, update, delete on public.projects to authenticated;
drop policy if exists "Public can read published projects" on public.projects;
create policy "Public can read published projects" on public.projects for select
  to anon, authenticated using (is_published = true);
drop policy if exists "Admins can manage projects" on public.projects;
create policy "Admins can manage projects" on public.projects for all
  to authenticated using (public.is_portfolio_admin())
  with check (public.is_portfolio_admin());
commit;
begin;
-- IDs also include built-in portfolio projects which have not been edited yet.
create table if not exists public.project_order (
  project_id text primary key,
  position integer not null check (position >= 0)
);
alter table public.project_order enable row level security;
grant select on public.project_order to anon, authenticated;
grant insert, update, delete on public.project_order to authenticated;
drop policy if exists "Public can read project order" on public.project_order;
create policy "Public can read project order" on public.project_order for select to anon, authenticated using (true);
drop policy if exists "Admins can manage project order" on public.project_order;
create policy "Admins can manage project order" on public.project_order for all to authenticated
  using (public.is_portfolio_admin()) with check (public.is_portfolio_admin());

-- A single transaction prevents half-saved ordering after an interrupted request.
create or replace function public.save_project_order(project_ids text[])
returns void language plpgsql security invoker set search_path = public as $$
begin
  if not public.is_portfolio_admin() then
    raise exception 'Administrator access required' using errcode = '42501';
  end if;
  if project_ids is null or exists(select 1 from unnest(project_ids) id where id is null or trim(id) = '')
    or cardinality(project_ids) <> (select count(distinct id) from unnest(project_ids) id) then
    raise exception 'Invalid project IDs' using errcode = '22023';
  end if;
  perform pg_advisory_xact_lock(hashtext('portfolio-project-order'));
  delete from public.project_order;
  insert into public.project_order(project_id, position)
    select id, (ordinality - 1)::integer from unnest(project_ids) with ordinality as items(id, ordinality);
end;
$$;
revoke all on function public.save_project_order(text[]) from public, anon;
grant execute on function public.save_project_order(text[]) to authenticated;

-- Expose the visibility of already-bundled projects without exposing private rows.
create or replace function public.get_hidden_bundled_project_ids()
returns table (project_id text)
language sql
stable
security definer
set search_path = ''
as $$
  select projects.id
  from public.projects
  where projects.id in ('1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11')
    and projects.is_published = false;
$$;

revoke all on function public.get_hidden_bundled_project_ids() from public;
grant execute on function public.get_hidden_bundled_project_ids() to anon, authenticated;

-- Section pencil editors use the existing admin-only RLS policies.
alter table public.site_content enable row level security;
alter table public.skill_groups enable row level security;
alter table public.skill_items enable row level security;
grant select on public.site_content, public.skill_groups, public.skill_items to anon;
grant select, insert, update, delete on public.site_content, public.skill_groups, public.skill_items to authenticated;
grant usage, select on sequence public.skill_items_id_seq to authenticated;
commit;
