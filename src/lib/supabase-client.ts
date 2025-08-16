import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || ''
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ''

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

export type Task = {
  id: string
  title: string
  description?: string
  status: 'todo' | 'doing' | 'waiting' | 'done'
  priority: 'lowest' | 'low' | 'medium' | 'high' | 'highest'
  assignee_id?: string
  assignee?: {
    id: string
    name: string
    email: string
  }
  created_at: string
  updated_at: string
  sprint_id?: string
  team_id: string
}

export type Sprint = {
  id: string
  name: string
  start_date?: string
  end_date?: string
  status: 'planned' | 'active' | 'completed'
  team_id: string
  created_at: string
  updated_at: string
  tasks?: Task[]
}

export type Team = {
  id: string
  name: string
  description?: string
  created_at: string
  updated_at: string
  sprints?: Sprint[]
}

export type Membership = {
  id: string
  user_id: string
  team_id: string
  role: 'owner' | 'member'
  created_at: string
  user?: {
    id: string
    name: string
    email: string
  }
}

// Funções para interagir com a base de dados
export const taskService = {
  // Obter todos os teams do usuário
  async getUserTeams(userId: string): Promise<Team[]> {
    const { data, error } = await supabase
      .from('memberships')
      .select(`
        team:teams (
          id,
          name,
          description,
          created_at,
          updated_at
        )
      `)
      .eq('user_id', userId)

    if (error) {
      console.error('Erro ao carregar teams:', error)
      throw error
    }

    return data?.map((m: any) => m.team).filter(Boolean) || []
  },

  // Obter sprints de um team
  async getTeamSprints(teamId: string): Promise<Sprint[]> {
    const { data, error } = await supabase
      .from('sprints')
      .select('*')
      .eq('team_id', teamId)
      .order('created_at', { ascending: false })

    if (error) {
      console.error('Erro ao carregar sprints:', error)
      throw error
    }

    return data || []
  },

  // Obter tarefas de um sprint
  async getSprintTasks(sprintId: string): Promise<Task[]> {
    const { data, error } = await supabase
      .from('tasks')
      .select(`
        *,
        assignee:profiles(id, name, email)
      `)
      .eq('sprint_id', sprintId)
      .order('created_at', { ascending: false })

    if (error) {
      console.error('Erro ao carregar tarefas:', error)
      throw error
    }

    return data || []
  },

  // Obter todas as tarefas de um team
  async getTeamTasks(teamId: string): Promise<Task[]> {
    const { data, error } = await supabase
      .from('tasks')
      .select(`
        *,
        assignee:profiles(id, name, email)
      `)
      .eq('team_id', teamId)
      .order('created_at', { ascending: false })

    if (error) {
      console.error('Erro ao carregar tarefas do team:', error)
      throw error
    }

    return data || []
  },

  // Criar uma nova tarefa
  async createTask(task: Omit<Task, 'id' | 'created_at' | 'updated_at'>): Promise<Task> {
    const { data, error } = await supabase
      .from('tasks')
      .insert(task)
      .select(`
        *,
        assignee:profiles(id, name, email)
      `)
      .single()

    if (error) {
      console.error('Erro ao criar tarefa:', error)
      throw error
    }

    return data
  },

  // Atualizar uma tarefa
  async updateTask(taskId: string, updates: Partial<Task>): Promise<Task> {
    const { data, error } = await supabase
      .from('tasks')
      .update(updates)
      .eq('id', taskId)
      .select(`
        *,
        assignee:profiles(id, name, email)
      `)
      .single()

    if (error) {
      console.error('Erro ao atualizar tarefa:', error)
      throw error
    }

    return data
  },

  // Criar um novo sprint
  async createSprint(sprint: Omit<Sprint, 'id' | 'created_at' | 'updated_at'>): Promise<Sprint> {
    const { data, error } = await supabase
      .from('sprints')
      .insert(sprint)
      .select('*')
      .single()

    if (error) {
      console.error('Erro ao criar sprint:', error)
      throw error
    }

    return data
  },

  // Obter membros de um team
  async getTeamMembers(teamId: string): Promise<Membership[]> {
    const { data, error } = await supabase
      .from('memberships')
      .select(`
        *,
        user:profiles(id, name, email)
      `)
      .eq('team_id', teamId)

    if (error) {
      console.error('Erro ao carregar membros do team:', error)
      throw error
    }

    return data || []
  }
}
