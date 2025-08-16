-- Times e Memberships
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

-- Adiciona team_id nas entidades
alter table if exists public.projects add column if not exists team_id uuid references public.teams(id) on delete cascade;
alter table if exists public.epics add column if not exists team_id uuid references public.teams(id) on delete cascade;
alter table if exists public.sprints add column if not exists team_id uuid references public.teams(id) on delete cascade;
alter table if exists public.issues add column if not exists team_id uuid references public.teams(id) on delete cascade;

-- RLS
alter table public.teams enable row level security;
alter table public.memberships enable row level security;

-- Policies: usuário vê times em que é membro
create policy if not exists teams_read on public.teams for select using (
  auth.uid() is not null and exists (
    select 1 from public.memberships m where m.team_id = teams.id and m.user_id = auth.uid()
  )
);
create policy if not exists teams_write on public.teams for all using (
  exists (select 1 from public.memberships m where m.team_id = teams.id and m.user_id = auth.uid() and m.role = 'owner')
) with check (
  exists (select 1 from public.memberships m where m.team_id = teams.id and m.user_id = auth.uid() and m.role = 'owner')
);

create policy if not exists memberships_read on public.memberships for select using (
  auth.uid() is not null and (user_id = auth.uid() or exists (
    select 1 from public.memberships m2 where m2.team_id = memberships.team_id and m2.user_id = auth.uid() and m2.role = 'owner'
  ))
);
create policy if not exists memberships_write on public.memberships for all using (
  exists (select 1 from public.memberships m2 where m2.team_id = memberships.team_id and m2.user_id = auth.uid() and m2.role = 'owner')
) with check (
  exists (select 1 from public.memberships m2 where m2.team_id = memberships.team_id and m2.user_id = auth.uid() and m2.role = 'owner')
);

-- Policies nas entidades: acesso por membership do time
create policy if not exists projects_team_read on public.projects for select using (
  auth.uid() is not null and exists (
    select 1 from public.memberships m where m.team_id = projects.team_id and m.user_id = auth.uid()
  )
);
create policy if not exists projects_team_write on public.projects for all using (
  exists (select 1 from public.memberships m where m.team_id = projects.team_id and m.user_id = auth.uid())
) with check (
  exists (select 1 from public.memberships m where m.team_id = projects.team_id and m.user_id = auth.uid())
);

create policy if not exists epics_team_read on public.epics for select using (
  auth.uid() is not null and exists (
    select 1 from public.memberships m where m.team_id = epics.team_id and m.user_id = auth.uid()
  )
);
create policy if not exists epics_team_write on public.epics for all using (
  exists (select 1 from public.memberships m where m.team_id = epics.team_id and m.user_id = auth.uid())
) with check (
  exists (select 1 from public.memberships m where m.team_id = epics.team_id and m.user_id = auth.uid())
);

create policy if not exists sprints_team_read on public.sprints for select using (
  auth.uid() is not null and exists (
    select 1 from public.memberships m where m.team_id = sprints.team_id and m.user_id = auth.uid()
  )
);
create policy if not exists sprints_team_write on public.sprints for all using (
  exists (select 1 from public.memberships m where m.team_id = sprints.team_id and m.user_id = auth.uid())
) with check (
  exists (select 1 from public.memberships m where m.team_id = sprints.team_id and m.user_id = auth.uid())
);

create policy if not exists issues_team_read on public.issues for select using (
  auth.uid() is not null and exists (
    select 1 from public.memberships m where m.team_id = issues.team_id and m.user_id = auth.uid()
  )
);
create policy if not exists issues_team_write on public.issues for all using (
  exists (select 1 from public.memberships m where m.team_id = issues.team_id and m.user_id = auth.uid())
) with check (
  exists (select 1 from public.memberships m where m.team_id = issues.team_id and m.user_id = auth.uid())
);
