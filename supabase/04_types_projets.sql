-- ═══════════════════════════════════════════════════════════════
--  Tirelire v4.6 — Distinction Épargne vs Dépense prévue
--  À coller UNE FOIS dans Supabase → SQL Editor → New query → Run
--  (après 01, 02 et 03). Sans danger si vous le relancez.
-- ═══════════════════════════════════════════════════════════════

-- Note sur les comptes & la synchro personnelle (table public.user_data) :
--   Le champ `kind` ('saving' | 'expense') de chaque projet est déjà inclus
--   dans la colonne JSONB `data` de `public.user_data`. Aucune modification
--   n'est nécessaire sur `01_comptes_et_sync.sql`.

-- 1) TYPE DE PROJET SUR LES PROJETS PARTAGÉS -------------------------------
alter table public.shared_projects
  add column if not exists project_kind text not null default 'saving';

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'shared_projects_project_kind_check'
      and conrelid = 'public.shared_projects'::regclass
  ) then
    alter table public.shared_projects
      add constraint shared_projects_project_kind_check
      check (project_kind in ('saving', 'expense'));
  end if;
end $$;

create index if not exists shared_projects_kind_idx
  on public.shared_projects(owner_id, project_kind);

-- 2) PAGE PUBLIQUE : expose project_kind (tout en conservant sp_total + contributors)
create or replace function public.public_project(p_slug text)
returns json language sql security definer stable set search_path = public as $$
  select json_build_object(
    'slug', sp.slug,
    'title', sp.title,
    'description', sp.description,
    'project_kind', sp.project_kind,
    'goal', sp.goal,
    'amount', public.sp_total(sp.id),
    'status', sp.status,
    'icon', sp.icon,
    'color', sp.color,
    'created_at', sp.created_at,
    'owner', (select username from public.profiles where id = sp.owner_id),
    'members', (select count(*) from public.shared_members m where m.project_id = sp.id),
    'contributors', coalesce((
      select json_agg(json_build_object('name', t.name, 'amount', t.total) order by t.total desc)
      from (
        select coalesce(pr.username, 'Anonyme') as name, sum(c.amount) as total
        from public.shared_contributions c
        left join public.profiles pr on pr.id = c.user_id
        where c.project_id = sp.id and c.status = 'validated'
        group by c.user_id, pr.username
      ) t
    ), '[]'::json)
  )
  from public.shared_projects sp
  where sp.slug = lower(p_slug) and sp.is_public;
$$;
revoke all on function public.public_project(text) from public;
grant execute on function public.public_project(text) to anon, authenticated;

-- 3) MES PROJETS REJOINTS : expose project_kind (tout en conservant sp_total + mine)
create or replace function public.my_joined_projects()
returns json language sql security definer stable set search_path = public as $$
  select coalesce(json_agg(json_build_object(
    'id', sp.id,
    'slug', sp.slug,
    'title', sp.title,
    'description', sp.description,
    'project_kind', sp.project_kind,
    'goal', sp.goal,
    'amount', public.sp_total(sp.id),
    'status', sp.status,
    'icon', sp.icon,
    'color', sp.color,
    'owner', (select username from public.profiles where id = sp.owner_id),
    'mine', coalesce((
      select sum(c.amount)
      from public.shared_contributions c
      where c.project_id = sp.id and c.user_id = auth.uid() and c.status = 'validated'
    ), 0),
    'joined_at', m.joined_at
  ) order by m.joined_at desc), '[]'::json)
  from public.shared_members m
  join public.shared_projects sp on sp.id = m.project_id
  where m.user_id = auth.uid();
$$;
revoke all on function public.my_joined_projects() from public;
grant execute on function public.my_joined_projects() to authenticated;
