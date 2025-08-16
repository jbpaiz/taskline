-- Taskline - Inicialização completa (PRODUÇÃO)
-- Use este arquivo no Supabase SQL Editor OU via psql.
-- É idempotente (usa IF NOT EXISTS onde possível).

-- Extensões necessárias
create extension if not exists pgcrypto;

-- =========================
-- Schema base (projetos/épicos/sprints/issues)
-- =========================
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_at timestamptz default now()
);

create table if not exists public.epics (
  id uuid primary key default gen_random_uuid(),
  project_id uuid references public.projects(id) on delete cascade,
  name text not null,
  created_at timestamptz default now()
);

create table if not exists public.sprints (
  id uuid primary key default gen_random_uuid(),
  project_id uuid references public.projects(id) on delete cascade,
  name text not null,
  start_date date,
  end_date date,
  created_at timestamptz default now()
);

create table if not exists public.issues (
  id uuid primary key default gen_random_uuid(),
  project_id uuid references public.projects(id) on delete cascade,
  epic_id uuid references public.epics(id) on delete set null,
  sprint_id uuid references public.sprints(id) on delete set null,
  title text not null,
  status text check (status in ('todo','doing','done')) default 'todo',
  start_date date,
  end_date date,
  created_at timestamptz default now()
);

create or replace view public.issues_with_sprint as
select i.*, s.name as sprint_name
from public.issues i
left join public.sprints s on s.id = i.sprint_id;

-- =========================
-- Políticas de PRODUÇÃO (ownership por created_by)
-- =========================
do $$ begin
  if not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'projects' and column_name = 'created_by'
  ) then alter table public.projects add column created_by uuid; end if;
  if not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'epics' and column_name = 'created_by'
  ) then alter table public.epics add column created_by uuid; end if;
  if not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'sprints' and column_name = 'created_by'
  ) then alter table public.sprints add column created_by uuid; end if;
  if not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'issues' and column_name = 'created_by'
  ) then alter table public.issues add column created_by uuid; end if;
end $$;

create or replace function public.set_created_by()
returns trigger language plpgsql as $$
begin
  if new.created_by is null then
    new.created_by := auth.uid();
  end if;
  return new;
end; $$;

drop trigger if exists set_created_by_projects on public.projects;
create trigger set_created_by_projects before insert on public.projects
for each row execute function public.set_created_by();

drop trigger if exists set_created_by_epics on public.epics;
create trigger set_created_by_epics before insert on public.epics
for each row execute function public.set_created_by();

drop trigger if exists set_created_by_sprints on public.sprints;
create trigger set_created_by_sprints before insert on public.sprints
for each row execute function public.set_created_by();

drop trigger if exists set_created_by_issues on public.issues;
create trigger set_created_by_issues before insert on public.issues
for each row execute function public.set_created_by();

alter table public.projects enable row level security;
alter table public.epics enable row level security;
alter table public.sprints enable row level security;
alter table public.issues enable row level security;

-- Remove políticas de DEV, se existirem
drop policy if exists anon_select_projects on public.projects;
drop policy if exists anon_select_epics on public.epics;
drop policy if exists anon_select_sprints on public.sprints;
drop policy if exists anon_select_issues on public.issues;
drop policy if exists anon_modify_projects on public.projects;
drop policy if exists anon_modify_epics on public.epics;
drop policy if exists anon_modify_sprints on public.sprints;
drop policy if exists anon_modify_issues on public.issues;

-- Políticas baseadas em ownership (created_by)
drop policy if exists projects_read on public.projects;
create policy projects_read on public.projects
for select using (auth.uid() is not null and created_by = auth.uid());
drop policy if exists projects_write on public.projects;
create policy projects_write on public.projects
for all using (created_by = auth.uid()) with check (created_by = auth.uid());

drop policy if exists epics_read on public.epics;
create policy epics_read on public.epics
for select using (auth.uid() is not null and created_by = auth.uid());
drop policy if exists epics_write on public.epics;
create policy epics_write on public.epics
for all using (created_by = auth.uid()) with check (created_by = auth.uid());

drop policy if exists sprints_read on public.sprints;
create policy sprints_read on public.sprints
for select using (auth.uid() is not null and created_by = auth.uid());
drop policy if exists sprints_write on public.sprints;
create policy sprints_write on public.sprints
for all using (created_by = auth.uid()) with check (created_by = auth.uid());

drop policy if exists issues_read on public.issues;
create policy issues_read on public.issues
for select using (auth.uid() is not null and created_by = auth.uid());
drop policy if exists issues_write on public.issues;
create policy issues_write on public.issues
for all using (created_by = auth.uid()) with check (created_by = auth.uid());

-- =========================
-- Times e memberships + RLS por time
-- =========================
create table if not exists public.teams (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_by uuid references auth.users(id),
  created_at timestamptz default now()
);

create table if not exists public.memberships (
  team_id uuid references public.teams(id) on delete cascade,
  user_id uuid references auth.users(id) on delete cascade,
  role text check (role in ('owner','member')) default 'member',
  created_at timestamptz default now(),
  primary key (team_id, user_id)
);

alter table if exists public.projects add column if not exists team_id uuid references public.teams(id) on delete cascade;
alter table if exists public.epics add column if not exists team_id uuid references public.teams(id) on delete cascade;
alter table if exists public.sprints add column if not exists team_id uuid references public.teams(id) on delete cascade;
alter table if exists public.issues add column if not exists team_id uuid references public.teams(id) on delete cascade;

alter table public.teams enable row level security;
alter table public.memberships enable row level security;

-- Times: usuário vê os times onde é membro
drop policy if exists teams_read on public.teams;
create policy teams_read on public.teams for select using (
  auth.uid() is not null and exists (
    select 1 from public.memberships m where m.team_id = teams.id and m.user_id = auth.uid()
  )
);
drop policy if exists teams_write on public.teams;
create policy teams_write on public.teams for all using (
  exists (select 1 from public.memberships m where m.team_id = teams.id and m.user_id = auth.uid() and m.role = 'owner')
) with check (
  exists (select 1 from public.memberships m where m.team_id = teams.id and m.user_id = auth.uid() and m.role = 'owner')
);

drop policy if exists memberships_read on public.memberships;
create policy memberships_read on public.memberships for select using (
  auth.uid() is not null and user_id = auth.uid()
);
-- Funções helpers para checagem sem recursão
create or replace function public.is_team_member(p_team_id uuid)
returns boolean language sql security definer set search_path = public as $$
  select exists(
    select 1 from public.memberships m
    where m.team_id = p_team_id and m.user_id = auth.uid()
  );
$$;

create or replace function public.is_team_owner(p_team_id uuid)
returns boolean language sql security definer set search_path = public as $$
  select exists(
    select 1 from public.memberships m
    where m.team_id = p_team_id and m.user_id = auth.uid() and m.role = 'owner'
  );
$$;

grant execute on function public.is_team_member(uuid) to anon, authenticated;
grant execute on function public.is_team_owner(uuid) to anon, authenticated;

-- Policies adicionais sem auto-referência
drop policy if exists memberships_read_owner on public.memberships;
create policy memberships_read_owner on public.memberships for select using (
  public.is_team_owner(team_id)
);

drop policy if exists memberships_write on public.memberships;
create policy memberships_write on public.memberships for all using (
  public.is_team_owner(team_id)
) with check (
  public.is_team_owner(team_id)
);

-- Entidades: acesso condicionado a ser membro do time
drop policy if exists projects_team_read on public.projects;
create policy projects_team_read on public.projects for select using (
  auth.uid() is not null and exists (
    select 1 from public.memberships m where m.team_id = projects.team_id and m.user_id = auth.uid()
  )
);
drop policy if exists projects_team_write on public.projects;
create policy projects_team_write on public.projects for all using (
  exists (select 1 from public.memberships m where m.team_id = projects.team_id and m.user_id = auth.uid())
) with check (
  exists (select 1 from public.memberships m where m.team_id = projects.team_id and m.user_id = auth.uid())
);

drop policy if exists epics_team_read on public.epics;
create policy epics_team_read on public.epics for select using (
  auth.uid() is not null and exists (
    select 1 from public.memberships m where m.team_id = epics.team_id and m.user_id = auth.uid()
  )
);
drop policy if exists epics_team_write on public.epics;
create policy epics_team_write on public.epics for all using (
  exists (select 1 from public.memberships m where m.team_id = epics.team_id and m.user_id = auth.uid())
) with check (
  exists (select 1 from public.memberships m where m.team_id = epics.team_id and m.user_id = auth.uid())
);

drop policy if exists sprints_team_read on public.sprints;
create policy sprints_team_read on public.sprints for select using (
  auth.uid() is not null and exists (
    select 1 from public.memberships m where m.team_id = sprints.team_id and m.user_id = auth.uid()
  )
);
drop policy if exists sprints_team_write on public.sprints;
create policy sprints_team_write on public.sprints for all using (
  exists (select 1 from public.memberships m where m.team_id = sprints.team_id and m.user_id = auth.uid())
) with check (
  exists (select 1 from public.memberships m where m.team_id = sprints.team_id and m.user_id = auth.uid())
);

drop policy if exists issues_team_read on public.issues;
create policy issues_team_read on public.issues for select using (
  auth.uid() is not null and exists (
    select 1 from public.memberships m where m.team_id = issues.team_id and m.user_id = auth.uid()
  )
);
drop policy if exists issues_team_write on public.issues;
create policy issues_team_write on public.issues for all using (
  exists (select 1 from public.memberships m where m.team_id = issues.team_id and m.user_id = auth.uid())
) with check (
  exists (select 1 from public.memberships m where m.team_id = issues.team_id and m.user_id = auth.uid())
);

-- Fim
-- Observações:
-- 1) auth.uid() na SQL Editor pode ser NULL; use a aplicação para inserir dados com ownership correto.
-- 2) Para seeds, crie um time e membership via Admin (service role) ou desabilite RLS temporariamente (apenas se souber o que está fazendo!).
