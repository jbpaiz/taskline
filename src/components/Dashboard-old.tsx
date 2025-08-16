"use client"

import { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { supabase } from '@/lib/supabaseClient'
import {
  Search,
  Plus,
  Filter,
  MoreVertical,
  User,
  Calendar,
  Flag,
  Settings,
  LogOut,
  ChevronDown,
  LayoutGrid,
  List,
  Zap
} from 'lucide-react'

// Tipos atualizados baseados no Jira
export type TaskStatus = 'todo' | 'doing' | 'waiting' | 'done'
export type TaskPriority = 'lowest' | 'low' | 'medium' | 'high' | 'highest'

export type Task = {
  id: string
  title: string
  description?: string
  status: TaskStatus
  priority: TaskPriority
  assignee?: string
  reporter?: string
  created_at: string
  updated_at: string
  sprint_id?: string
  epic_id?: string
  project_id: string
}

export type Project = {
  id: string
  name: string
  key: string
  description?: string
  created_at: string
}

const priorityConfig = {
  highest: { color: 'text-red-600', bg: 'bg-red-50', label: 'Mais Alta', icon: '↑↑' },
  high: { color: 'text-red-500', bg: 'bg-red-50', label: 'Alta', icon: '↑' },
  medium: { color: 'text-yellow-600', bg: 'bg-yellow-50', label: 'Média', icon: '→' },
  low: { color: 'text-blue-500', bg: 'bg-blue-50', label: 'Baixa', icon: '↓' },
  lowest: { color: 'text-gray-500', bg: 'bg-gray-50', label: 'Mais Baixa', icon: '↓↓' },
}

const statusConfig = {
  todo: { color: 'bg-gray-100 text-gray-800', label: 'A Fazer' },
  doing: { color: 'bg-blue-100 text-blue-800', label: 'Fazendo' },
  waiting: { color: 'bg-yellow-100 text-yellow-800', label: 'Aguardando' },
  done: { color: 'bg-green-100 text-green-800', label: 'Concluído' },
}

export default function Dashboard() {
  const { user, signOut } = useAuth()
  const [tasks, setTasks] = useState<Task[]>([])
  const [projects, setProjects] = useState<Project[]>([])
  const [selectedProject, setSelectedProject] = useState<string | null>(null)
  const [viewMode, setViewMode] = useState<'list' | 'kanban'>('list')
  const [searchQuery, setSearchQuery] = useState('')
  const [loading, setLoading] = useState(true)
  const [showUserMenu, setShowUserMenu] = useState(false)

  useEffect(() => {
    loadData()
  }, [selectedProject])

  const loadData = async () => {
    if (!supabase || !user) return

    setLoading(true)
    try {
      // Carregar projetos
      const { data: projectsData } = await supabase
        .from('projects')
        .select('*')
        .order('name')

      if (projectsData) {
        setProjects(projectsData)
        if (!selectedProject && projectsData.length > 0) {
          setSelectedProject(projectsData[0].id)
        }
      }

      // Carregar tarefas
      let query = supabase
        .from('issues')
        .select('*')
        .order('created_at', { ascending: false })

      if (selectedProject) {
        query = query.eq('project_id', selectedProject)
      }

      const { data: tasksData } = await query
      if (tasksData) {
        setTasks(tasksData)
      }
    } catch (error) {
      console.error('Erro ao carregar dados:', error)
    } finally {
      setLoading(false)
    }
  }

  const filteredTasks = tasks.filter(task =>
    task.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (task.description && task.description.toLowerCase().includes(searchQuery.toLowerCase()))
  )

  const getTasksByStatus = (status: TaskStatus) =>
    filteredTasks.filter(task => task.status === status)

  const TaskCard = ({ task }: { task: Task }) => {
    const priority = priorityConfig[task.priority]
    const status = statusConfig[task.status]

    return (
      <div className="bg-white rounded-lg border border-gray-200 p-4 hover:shadow-sm transition-shadow cursor-pointer group">
        <div className="flex items-start justify-between mb-3">
          <div className="flex items-center gap-2">
            <span className={`w-6 h-6 rounded text-xs flex items-center justify-center font-medium ${priority.bg} ${priority.color}`}>
              {priority.icon}
            </span>
            <span className="text-xs text-gray-500 font-mono">
              {projects.find(p => p.id === task.project_id)?.key || 'TSK'}-{task.id.slice(0, 4)}
            </span>
          </div>
          <button className="opacity-0 group-hover:opacity-100 transition-opacity p-1 hover:bg-gray-100 rounded">
            <MoreVertical className="w-4 h-4 text-gray-400" />
          </button>
        </div>

        <h3 className="font-medium text-gray-900 mb-2 line-clamp-2">
          {task.title}
        </h3>

        {task.description && (
          <p className="text-sm text-gray-600 mb-3 line-clamp-2">
            {task.description}
          </p>
        )}

        <div className="flex items-center justify-between">
          <span className={`px-2 py-1 rounded-full text-xs font-medium ${status.color}`}>
            {status.label}
          </span>

          <div className="flex items-center gap-2">
            {task.assignee && (
              <div className="w-6 h-6 bg-blue-500 rounded-full flex items-center justify-center text-white text-xs font-medium">
                {task.assignee.charAt(0).toUpperCase()}
              </div>
            )}
            <span className="text-xs text-gray-500">
              {new Date(task.created_at).toLocaleDateString('pt-BR')}
            </span>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200">
        <div className="px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-6">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 bg-blue-600 rounded flex items-center justify-center">
                  <Zap className="w-5 h-5 text-white" />
                </div>
                <h1 className="text-xl font-bold text-gray-900">Taskline</h1>
              </div>

              <nav className="hidden md:flex items-center gap-6 text-sm">
                <a href="#" className="text-blue-600 font-medium">Projetos</a>
                <a href="#" className="text-gray-600 hover:text-gray-900">Filtros</a>
                <a href="#" className="text-gray-600 hover:text-gray-900">Dashboards</a>
                <a href="#" className="text-gray-600 hover:text-gray-900">Times</a>
              </nav>
            </div>

            <div className="flex items-center gap-4">
              {/* Search */}
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                <input
                  type="text"
                  placeholder="Pesquisar tarefas..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 w-64"
                />
              </div>

              {/* User Menu */}
              <div className="relative">
                <button
                  onClick={() => setShowUserMenu(!showUserMenu)}
                  className="flex items-center gap-2 p-2 hover:bg-gray-100 rounded-md"
                >
                  <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center text-white text-sm font-medium">
                    {user?.email?.charAt(0).toUpperCase()}
                  </div>
                  <ChevronDown className="w-4 h-4 text-gray-500" />
                </button>

                {showUserMenu && (
                  <div className="absolute right-0 mt-2 w-48 bg-white border border-gray-200 rounded-lg shadow-lg z-50">
                    <div className="p-3 border-b border-gray-100">
                      <p className="text-sm font-medium text-gray-900">{user?.email}</p>
                    </div>
                    <button
                      onClick={signOut}
                      className="w-full flex items-center gap-2 px-3 py-2 text-left text-sm text-gray-700 hover:bg-gray-50"
                    >
                      <LogOut className="w-4 h-4" />
                      Sair
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex">
        {/* Sidebar */}
        <aside className="w-64 bg-white border-r border-gray-200 min-h-screen">
          <div className="p-4">
            <div className="mb-6">
              <label className="block text-xs font-medium text-gray-500 mb-2 uppercase tracking-wide">
                Projeto
              </label>
              <select
                value={selectedProject || ''}
                onChange={(e) => setSelectedProject(e.target.value)}
                className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                <option value="">Todos os projetos</option>
                {projects.map(project => (
                  <option key={project.id} value={project.id}>
                    {project.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <button className="w-full flex items-center gap-3 px-3 py-2 text-left text-sm text-gray-700 hover:bg-gray-50 rounded-md">
                <LayoutGrid className="w-4 h-4" />
                Todas as tarefas
              </button>
              <button className="w-full flex items-center gap-3 px-3 py-2 text-left text-sm text-gray-700 hover:bg-gray-50 rounded-md">
                <User className="w-4 h-4" />
                Minhas tarefas
              </button>
              <button className="w-full flex items-center gap-3 px-3 py-2 text-left text-sm text-gray-700 hover:bg-gray-50 rounded-md">
                <Calendar className="w-4 h-4" />
                Recentes
              </button>
            </div>
          </div>
        </aside>

        {/* Main Content Area */}
        <main className="flex-1 p-6">
          <div className="mb-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-2xl font-bold text-gray-900">
                {selectedProject 
                  ? projects.find(p => p.id === selectedProject)?.name || 'Projeto'
                  : 'Todas as tarefas'
                }
              </h2>

              <div className="flex items-center gap-3">
                <div className="flex items-center border border-gray-300 rounded-md">
                  <button
                    onClick={() => setViewMode('list')}
                    className={`p-2 ${viewMode === 'list' ? 'bg-blue-500 text-white' : 'text-gray-600 hover:bg-gray-50'}`}
                  >
                    <List className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setViewMode('kanban')}
                    className={`p-2 ${viewMode === 'kanban' ? 'bg-blue-500 text-white' : 'text-gray-600 hover:bg-gray-50'}`}
                  >
                    <LayoutGrid className="w-4 h-4" />
                  </button>
                </div>

                <button className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700">
                  <Plus className="w-4 h-4" />
                  Nova Tarefa
                </button>
              </div>
            </div>
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : viewMode === 'list' ? (
            <div className="space-y-3">
              {filteredTasks.length === 0 ? (
                <div className="text-center py-12 text-gray-500">
                  <LayoutGrid className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                  <p>Nenhuma tarefa encontrada</p>
                </div>
              ) : (
                filteredTasks.map(task => (
                  <TaskCard key={task.id} task={task} />
                ))
              )}
            </div>
          ) : (
            <div className="grid grid-cols-4 gap-6">
              {(['todo', 'doing', 'waiting', 'done'] as TaskStatus[]).map(status => (
                <div key={status} className="bg-gray-100 rounded-lg p-4">
                  <h3 className="font-semibold text-gray-900 mb-4 flex items-center justify-between">
                    {statusConfig[status].label}
                    <span className="bg-gray-200 text-gray-600 text-xs px-2 py-1 rounded-full">
                      {getTasksByStatus(status).length}
                    </span>
                  </h3>
                  <div className="space-y-3">
                    {getTasksByStatus(status).map(task => (
                      <TaskCard key={task.id} task={task} />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </main>
      </div>
    </div>
  )
}
