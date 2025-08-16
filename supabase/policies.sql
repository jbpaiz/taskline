-- RLS (Row Level Security) para desenvolvimento
-- ATENÇÃO: Em produção, ajuste as regras conforme sua estratégia de auth.

alter table projects enable row level security;
alter table epics enable row level security;
alter table sprints enable row level security;
alter table issues enable row level security;

-- Permite leitura pública (ajuste se necessário)
create policy if not exists anon_select_projects on projects
for select using (true);
create policy if not exists anon_select_epics on epics
for select using (true);
create policy if not exists anon_select_sprints on sprints
for select using (true);
create policy if not exists anon_select_issues on issues
for select using (true);

-- Permite inserção/atualização/exclusão pública em DEV
-- Em produção, troque 'true' por auth.uid() IS NOT NULL ou por ownership
create policy if not exists anon_modify_projects on projects
for all using (true) with check (true);
create policy if not exists anon_modify_epics on epics
for all using (true) with check (true);
create policy if not exists anon_modify_sprints on sprints
for all using (true) with check (true);
create policy if not exists anon_modify_issues on issues
for all using (true) with check (true);
