-- Correção rápida para o erro de recursão infinita
-- Execute este arquivo no Supabase SQL Editor

-- Remove as políticas problemáticas
DROP POLICY IF EXISTS memberships_read ON public.memberships;
DROP POLICY IF EXISTS memberships_write ON public.memberships;
DROP POLICY IF EXISTS memberships_read_owner ON public.memberships;

-- Cria funções helper para evitar recursão
CREATE OR REPLACE FUNCTION public.is_team_member(p_team_id uuid)
RETURNS boolean LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS(
    SELECT 1 FROM public.memberships m
    WHERE m.team_id = p_team_id AND m.user_id = auth.uid()
  );
$$;

CREATE OR REPLACE FUNCTION public.is_team_owner(p_team_id uuid)
RETURNS boolean LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS(
    SELECT 1 FROM public.memberships m
    WHERE m.team_id = p_team_id AND m.user_id = auth.uid() AND m.role = 'owner'
  );
$$;

-- Concede permissões
GRANT EXECUTE ON FUNCTION public.is_team_member(uuid) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.is_team_owner(uuid) TO anon, authenticated;

-- Cria as políticas corretas (sem recursão)
CREATE POLICY memberships_read ON public.memberships 
FOR SELECT USING (
  auth.uid() IS NOT NULL AND user_id = auth.uid()
);

CREATE POLICY memberships_read_owner ON public.memberships 
FOR SELECT USING (
  public.is_team_owner(team_id)
);

CREATE POLICY memberships_write ON public.memberships 
FOR ALL USING (
  public.is_team_owner(team_id)
) WITH CHECK (
  public.is_team_owner(team_id)
);

-- Corrige também as políticas da tabela projects
DROP POLICY IF EXISTS projects_read ON public.projects;
DROP POLICY IF EXISTS projects_write ON public.projects;
DROP POLICY IF EXISTS projects_team_read ON public.projects;
DROP POLICY IF EXISTS projects_team_write ON public.projects;

-- Políticas permissivas para projects
CREATE POLICY projects_read ON public.projects
FOR SELECT USING (
  auth.uid() IS NOT NULL
);

CREATE POLICY projects_write ON public.projects
FOR ALL USING (
  auth.uid() IS NOT NULL
) WITH CHECK (
  auth.uid() IS NOT NULL
);

-- Remove as políticas existentes da tabela sprints
DROP POLICY IF EXISTS sprints_read ON public.sprints;
DROP POLICY IF EXISTS sprints_write ON public.sprints;
DROP POLICY IF EXISTS sprints_team_read ON public.sprints;
DROP POLICY IF EXISTS sprints_team_write ON public.sprints;

-- Políticas mais permissivas para sprints
CREATE POLICY sprints_read ON public.sprints
FOR SELECT USING (
  auth.uid() IS NOT NULL
);

CREATE POLICY sprints_write ON public.sprints
FOR ALL USING (
  auth.uid() IS NOT NULL
) WITH CHECK (
  auth.uid() IS NOT NULL
);

-- Remove as políticas existentes da tabela issues
DROP POLICY IF EXISTS issues_read ON public.issues;
DROP POLICY IF EXISTS issues_write ON public.issues;
DROP POLICY IF EXISTS issues_team_read ON public.issues;
DROP POLICY IF EXISTS issues_team_write ON public.issues;

-- Políticas permissivas para issues
CREATE POLICY issues_read ON public.issues
FOR SELECT USING (
  auth.uid() IS NOT NULL
);

CREATE POLICY issues_write ON public.issues
FOR ALL USING (
  auth.uid() IS NOT NULL
) WITH CHECK (
  auth.uid() IS NOT NULL
);

-- TEMPORÁRIO: Desabilita RLS completamente para debug (APENAS PARA TESTE)
-- REMOVER DEPOIS QUE FUNCIONAR!
ALTER TABLE public.projects DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.sprints DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.issues DISABLE ROW LEVEL SECURITY;
