-- PRODUÇÃO: RLS com ownership por usuário (created_by)
-- Execute após criar as tabelas com schema.sql

-- 1) Coluna created_by e trigger para preencher com auth.uid()
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'projects' AND column_name = 'created_by'
  ) THEN ALTER TABLE public.projects ADD COLUMN created_by uuid; END IF;
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'epics' AND column_name = 'created_by'
  ) THEN ALTER TABLE public.epics ADD COLUMN created_by uuid; END IF;
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'sprints' AND column_name = 'created_by'
  ) THEN ALTER TABLE public.sprints ADD COLUMN created_by uuid; END IF;
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'issues' AND column_name = 'created_by'
  ) THEN ALTER TABLE public.issues ADD COLUMN created_by uuid; END IF;
END $$;

CREATE OR REPLACE FUNCTION public.set_created_by()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.created_by IS NULL THEN
    NEW.created_by := auth.uid();
  END IF;
  RETURN NEW;
END; $$;

DROP TRIGGER IF EXISTS set_created_by_projects ON public.projects;
CREATE TRIGGER set_created_by_projects BEFORE INSERT ON public.projects
FOR EACH ROW EXECUTE FUNCTION public.set_created_by();

DROP TRIGGER IF EXISTS set_created_by_epics ON public.epics;
CREATE TRIGGER set_created_by_epics BEFORE INSERT ON public.epics
FOR EACH ROW EXECUTE FUNCTION public.set_created_by();

DROP TRIGGER IF EXISTS set_created_by_sprints ON public.sprints;
CREATE TRIGGER set_created_by_sprints BEFORE INSERT ON public.sprints
FOR EACH ROW EXECUTE FUNCTION public.set_created_by();

DROP TRIGGER IF EXISTS set_created_by_issues ON public.issues;
CREATE TRIGGER set_created_by_issues BEFORE INSERT ON public.issues
FOR EACH ROW EXECUTE FUNCTION public.set_created_by();

-- 2) Habilita RLS
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.epics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sprints ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.issues ENABLE ROW LEVEL SECURITY;

-- 3) Remove políticas de DEV, se existirem
DROP POLICY IF EXISTS anon_select_projects ON public.projects;
DROP POLICY IF EXISTS anon_select_epics ON public.epics;
DROP POLICY IF EXISTS anon_select_sprints ON public.sprints;
DROP POLICY IF EXISTS anon_select_issues ON public.issues;
DROP POLICY IF EXISTS anon_modify_projects ON public.projects;
DROP POLICY IF EXISTS anon_modify_epics ON public.epics;
DROP POLICY IF EXISTS anon_modify_sprints ON public.sprints;
DROP POLICY IF EXISTS anon_modify_issues ON public.issues;

-- 4) Políticas de produção (exigem usuário e ownership)
CREATE POLICY IF NOT EXISTS projects_read ON public.projects
FOR SELECT USING (auth.uid() IS NOT NULL AND created_by = auth.uid());
CREATE POLICY IF NOT EXISTS projects_write ON public.projects
FOR ALL USING (created_by = auth.uid()) WITH CHECK (created_by = auth.uid());

CREATE POLICY IF NOT EXISTS epics_read ON public.epics
FOR SELECT USING (auth.uid() IS NOT NULL AND created_by = auth.uid());
CREATE POLICY IF NOT EXISTS epics_write ON public.epics
FOR ALL USING (created_by = auth.uid()) WITH CHECK (created_by = auth.uid());

CREATE POLICY IF NOT EXISTS sprints_read ON public.sprints
FOR SELECT USING (auth.uid() IS NOT NULL AND created_by = auth.uid());
CREATE POLICY IF NOT EXISTS sprints_write ON public.sprints
FOR ALL USING (created_by = auth.uid()) WITH CHECK (created_by = auth.uid());

CREATE POLICY IF NOT EXISTS issues_read ON public.issues
FOR SELECT USING (auth.uid() IS NOT NULL AND created_by = auth.uid());
CREATE POLICY IF NOT EXISTS issues_write ON public.issues
FOR ALL USING (created_by = auth.uid()) WITH CHECK (created_by = auth.uid());

-- Opcional: backfill manual dos registros antigos (sem owner)
-- update public.projects set created_by = auth.uid() where created_by is null; -- Rodar autenticado por cada dono desejado
