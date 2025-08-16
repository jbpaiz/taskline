# Taskline

App moderno para organizar trabalho no estilo Jira (Épicos, Sprints e Tarefas) com Next.js 14, React 18, Tailwind e Supabase. Inclui visão Gantt e Kanban simples.

## Requisitos
- Node 18+
- Conta no Supabase

## Setup rápido
1. Instale dependências
2. Crie o projeto no Supabase e cole as variáveis em `.env.local`
3. Crie as tabelas rodando o SQL abaixo
4. Rode em desenvolvimento
5. (Opcional) Importe sua planilha CSV

### 1) Instalar
```bash
npm install
```

### 2) Configurar variáveis
Crie `.env.local` a partir de `.env.local.example`.

### 3) SQL do banco (Supabase)
Execute no SQL Editor do Supabase:

```sql
-- Projetos
create table if not exists projects (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_at timestamp with time zone default now()
);

-- Épicos
create table if not exists epics (
  id uuid primary key default gen_random_uuid(),
  project_id uuid references projects(id) on delete cascade,
  name text not null,
  created_at timestamp with time zone default now()
);

-- Sprints
create table if not exists sprints (
  id uuid primary key default gen_random_uuid(),
  project_id uuid references projects(id) on delete cascade,
  name text not null,
  start_date date,
  end_date date,
  created_at timestamp with time zone default now()
);

-- Tarefas (Issues)
create table if not exists issues (
  id uuid primary key default gen_random_uuid(),
  project_id uuid references projects(id) on delete cascade,
  epic_id uuid references epics(id) on delete set null,
  sprint_id uuid references sprints(id) on delete set null,
  title text not null,
  status text check (status in ('todo','doing','done')) default 'todo',
  start_date date,
  end_date date,
  created_at timestamp with time zone default now()
);

-- View de exemplo: tarefas com sprint
create view issues_with_sprint as
select i.*, s.name as sprint_name
from issues i
left join sprints s on s.id = i.sprint_id;
```

#### Times (opcional, colaboração)
Execute também `supabase/teams.sql` para habilitar times, memberships e políticas por equipe. O seletor de time aparecerá no topo quando houver equipes.

### 4) Rodar
```bash
npm run dev
```

Abra http://localhost:3000.

### 5) Importar CSV
- Na home, clique em "Importar CSV" e selecione um arquivo com cabeçalhos:
  - Projeto | Épico | Sprint | Título | Status | Início | Fim
- Valores aceitos para Status: `todo`, `doing`, `done`.
- Datas podem estar como `YYYY-MM-DD` ou formatos entendidos pelo `Date` do navegador.

Arquivo de exemplo: `public/sample.csv`.

## Notas
- A visão Gantt usa `gantt-task-react`. Para algo mais avançado, podemos integrar `vis-timeline`, `mermaid` ou libs enterprise.
- O layout é simples para começar; podemos evoluir com autenticação do Supabase, times e múltiplos projetos.
 - Em produção, troque as políticas de `supabase/policies.sql` para exigir usuário autenticado e ownership.

### Políticas de produção (exemplo)
```sql
-- Exige usuário autenticado
create policy "auth read" on issues for select using (auth.uid() is not null);
-- Ownership por coluna created_by (requer adicionar coluna created_by uuid default auth.uid())
create policy "auth write own" on issues for all using (created_by = auth.uid()) with check (created_by = auth.uid());
```
