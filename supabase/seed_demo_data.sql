-- Criar um usuário de teste
INSERT INTO auth.users (
    id,
    email,
    email_confirmed_at,
    created_at,
    updated_at,
    aud,
    role
) VALUES (
    gen_random_uuid(),
    'test@taskline.com',
    NOW(),
    NOW(),
    NOW(),
    'authenticated',
    'authenticated'
) ON CONFLICT (email) DO NOTHING;

-- Criar um perfil para o usuário de teste
INSERT INTO public.profiles (
    id,
    name,
    email,
    created_at,
    updated_at
) VALUES (
    (SELECT id FROM auth.users WHERE email = 'test@taskline.com' LIMIT 1),
    'Usuário Teste',
    'test@taskline.com',
    NOW(),
    NOW()
) ON CONFLICT (id) DO UPDATE SET
    name = EXCLUDED.name,
    updated_at = NOW();

-- Criar um team de teste
INSERT INTO teams (
    id,
    name,
    description,
    created_at,
    updated_at
) VALUES (
    gen_random_uuid(),
    'Projeto Demo',
    'Projeto de demonstração do TaskLine',
    NOW(),
    NOW()
) ON CONFLICT DO NOTHING;

-- Adicionar o usuário como membro do team
INSERT INTO memberships (
    id,
    user_id,
    team_id,
    role,
    created_at
) VALUES (
    gen_random_uuid(),
    (SELECT id FROM auth.users WHERE email = 'test@taskline.com' LIMIT 1),
    (SELECT id FROM teams WHERE name = 'Projeto Demo' LIMIT 1),
    'owner',
    NOW()
) ON CONFLICT DO NOTHING;

-- Criar um sprint de teste
INSERT INTO sprints (
    id,
    name,
    start_date,
    end_date,
    status,
    team_id,
    created_at,
    updated_at
) VALUES (
    gen_random_uuid(),
    'Sprint 1 - MVP',
    CURRENT_DATE,
    CURRENT_DATE + INTERVAL '14 days',
    'active',
    (SELECT id FROM teams WHERE name = 'Projeto Demo' LIMIT 1),
    NOW(),
    NOW()
) ON CONFLICT DO NOTHING;

-- Criar algumas tarefas de exemplo
INSERT INTO tasks (
    id,
    title,
    description,
    status,
    priority,
    team_id,
    sprint_id,
    assignee_id,
    created_at,
    updated_at
) VALUES 
    (
        gen_random_uuid(),
        'Implementar sistema de autenticação',
        'Criar login com magic link usando Supabase',
        'done',
        'high',
        (SELECT id FROM teams WHERE name = 'Projeto Demo' LIMIT 1),
        (SELECT id FROM sprints WHERE name = 'Sprint 1 - MVP' LIMIT 1),
        (SELECT id FROM auth.users WHERE email = 'test@taskline.com' LIMIT 1),
        NOW(),
        NOW()
    ),
    (
        gen_random_uuid(),
        'Criar dashboard principal',
        'Desenvolver interface principal com visualização Kanban e Lista',
        'doing',
        'high',
        (SELECT id FROM teams WHERE name = 'Projeto Demo' LIMIT 1),
        (SELECT id FROM sprints WHERE name = 'Sprint 1 - MVP' LIMIT 1),
        (SELECT id FROM auth.users WHERE email = 'test@taskline.com' LIMIT 1),
        NOW(),
        NOW()
    ),
    (
        gen_random_uuid(),
        'Configurar banco de dados',
        'Definir schema e políticas RLS no Supabase',
        'done',
        'medium',
        (SELECT id FROM teams WHERE name = 'Projeto Demo' LIMIT 1),
        (SELECT id FROM sprints WHERE name = 'Sprint 1 - MVP' LIMIT 1),
        (SELECT id FROM auth.users WHERE email = 'test@taskline.com' LIMIT 1),
        NOW(),
        NOW()
    ),
    (
        gen_random_uuid(),
        'Implementar gerenciamento de tarefas',
        'Permitir criar, editar e excluir tarefas com diferentes status',
        'todo',
        'high',
        (SELECT id FROM teams WHERE name = 'Projeto Demo' LIMIT 1),
        (SELECT id FROM sprints WHERE name = 'Sprint 1 - MVP' LIMIT 1),
        NULL,
        NOW(),
        NOW()
    ),
    (
        gen_random_uuid(),
        'Adicionar sistema de notificações',
        'Notificar usuários sobre mudanças nas tarefas',
        'waiting',
        'low',
        (SELECT id FROM teams WHERE name = 'Projeto Demo' LIMIT 1),
        (SELECT id FROM sprints WHERE name = 'Sprint 1 - MVP' LIMIT 1),
        NULL,
        NOW(),
        NOW()
    );
