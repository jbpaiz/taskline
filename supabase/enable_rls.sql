-- Reativa RLS com políticas corretas
-- Execute este arquivo no Supabase SQL Editor após confirmar que tudo funciona

-- Reativa RLS
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sprints ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.issues ENABLE ROW LEVEL SECURITY;

-- Políticas funcionais e permissivas para usuários logados
CREATE POLICY projects_authenticated_access ON public.projects
FOR ALL TO authenticated USING (true) WITH CHECK (true);

CREATE POLICY sprints_authenticated_access ON public.sprints
FOR ALL TO authenticated USING (true) WITH CHECK (true);

CREATE POLICY issues_authenticated_access ON public.issues
FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- Mantém as políticas de memberships corrigidas (sem recursão)
-- (essas já estão corretas do arquivo anterior)
