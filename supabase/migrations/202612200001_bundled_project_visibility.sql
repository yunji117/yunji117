begin;

-- These IDs belong to projects already shipped in the public site bundle.
-- A visitor only needs the hidden IDs to avoid showing those bundled copies.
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

commit;
