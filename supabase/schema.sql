-- Taskline schema
-- Run this in Supabase SQL Editor

create table if not exists projects (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_at timestamptz default now()
);

create table if not exists epics (
  id uuid primary key default gen_random_uuid(),
  project_id uuid references projects(id) on delete cascade,
  name text not null,
  created_at timestamptz default now()
);

create table if not exists sprints (
  id uuid primary key default gen_random_uuid(),
  project_id uuid references projects(id) on delete cascade,
  name text not null,
  start_date date,
  end_date date,
  created_at timestamptz default now()
);

create table if not exists issues (
  id uuid primary key default gen_random_uuid(),
  project_id uuid references projects(id) on delete cascade,
  epic_id uuid references epics(id) on delete set null,
  sprint_id uuid references sprints(id) on delete set null,
  title text not null,
  status text check (status in ('todo','doing','done')) default 'todo',
  start_date date,
  end_date date,
  created_at timestamptz default now()
);

create view if not exists issues_with_sprint as
select i.*, s.name as sprint_name
from issues i
left join sprints s on s.id = i.sprint_id;
