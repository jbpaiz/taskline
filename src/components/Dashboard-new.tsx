"use client"

import React, { useState, useEffect } from 'react'
import { 
  Search, 
  Plus, 
  Settings, 
  User, 
  LogOut, 
  List, 
  LayoutBoard,
  ChevronDown,
  Calendar,
  MoreVertical
} from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import { taskService, Team, Sprint, Task } from '@/lib/supabase-client'

type ViewMode = 'list' | 'kanban'

// Componente de tarefa reutilizável
const TaskCard: React.FC<{ 
  task: Task
  onTaskUpdate: (task: Task) => void
}> = ({ task, onTaskUpdate }) => {
  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'highest': return 'bg-red-500'
      case 'high': return 'bg-orange-500'
      case 'medium': return 'bg-yellow-500'
      case 'low': return 'bg-green-500'
      case 'lowest': return 'bg-gray-400'
      default: return 'bg-gray-400'
    }
  }

  const getStatusBadge = (status: string) => {
    const colors = {
      todo: 'bg-gray-100 text-gray-800',
      doing: 'bg-blue-100 text-blue-800',
      waiting: 'bg-yellow-100 text-yellow-800',
      done: 'bg-green-100 text-green-800'
    }
    
    const labels = {
      todo: 'A Fazer',
      doing: 'Fazendo',
      waiting: 'Aguardando',
      done: 'Concluído'
    }
    
    return (
      <span className={`px-2 py-1 text-xs rounded-full ${colors[status as keyof typeof colors]}`}>
        {labels[status as keyof typeof labels]}
      </span>
    )
  }

  const handleStatusChange = async (newStatus: Task['status']) => {
    try {
      const updatedTask = await taskService.updateTask(task.id, { status: newStatus })
      onTaskUpdate(updatedTask)
    } catch (error) {
      console.error('Erro ao atualizar tarefa:', error)
    }
  }

  return (
    <div className="bg-white rounded-lg border border-gray-200 p-4 hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between mb-3">
        <h3 className="font-medium text-gray-900 text-sm">{task.title}</h3>
        <div className="flex items-center gap-2">
          <div className={`w-2 h-2 rounded-full ${getPriorityColor(task.priority)}`} />
          <button className="text-gray-400 hover:text-gray-600">
            <MoreVertical className="w-4 h-4" />
          </button>
        </div>
      </div>
      
      {task.description && (
        <p className="text-gray-600 text-sm mb-3 line-clamp-2">{task.description}</p>
      )}
      
      <div className="flex items-center justify-between">
        <select 
          value={task.status} 
          onChange={(e) => handleStatusChange(e.target.value as Task['status'])}
          className="text-xs border-none bg-transparent p-0 focus:ring-0"
        >
          <option value="todo">A Fazer</option>
          <option value="doing">Fazendo</option>
          <option value="waiting">Aguardando</option>
          <option value="done">Concluído</option>
        </select>
        
        {task.assignee && (
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 bg-blue-500 rounded-full flex items-center justify-center text-white text-xs">
              {task.assignee.name ? task.assignee.name.charAt(0).toUpperCase() : 'U'}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

const Dashboard: React.FC = () => {
  const { user, signOut } = useAuth()
  const [viewMode, setViewMode] = useState<ViewMode>('list')
  const [teams, setTeams] = useState<Team[]>([])
  const [selectedTeam, setSelectedTeam] = useState<Team | null>(null)
  const [sprints, setSprints] = useState<Sprint[]>([])
  const [selectedSprint, setSelectedSprint] = useState<Sprint | null>(null)
  const [tasks, setTasks] = useState<Task[]>([])
  const [searchQuery, setSearchQuery] = useState('')
  const [loading, setLoading] = useState(true)

  // Carregar dados iniciais
  useEffect(() => {
    if (user) {
      loadUserTeams()
    }
  }, [user])

  // Carregar sprints quando team é selecionado
  useEffect(() => {
    if (selectedTeam) {
      loadTeamSprints(selectedTeam.id)
      loadTeamTasks(selectedTeam.id)
    }
  }, [selectedTeam])

  // Carregar tasks quando sprint é selecionado
  useEffect(() => {
    if (selectedSprint) {
      loadSprintTasks(selectedSprint.id)
    }
  }, [selectedSprint])

  const loadUserTeams = async () => {
    if (!user) return
    try {
      setLoading(true)
      const userTeams = await taskService.getUserTeams(user.id)
      setTeams(userTeams)
      if (userTeams.length > 0) {
        setSelectedTeam(userTeams[0])
      }
    } catch (error) {
      console.error('Erro ao carregar teams:', error)
    } finally {
      setLoading(false)
    }
  }

  const loadTeamSprints = async (teamId: string) => {
    try {
      const teamSprints = await taskService.getTeamSprints(teamId)
      setSprints(teamSprints)
      if (teamSprints.length > 0) {
        setSelectedSprint(teamSprints[0])
      }
    } catch (error) {
      console.error('Erro ao carregar sprints:', error)
    }
  }

  const loadTeamTasks = async (teamId: string) => {
    try {
      const teamTasks = await taskService.getTeamTasks(teamId)
      setTasks(teamTasks)
    } catch (error) {
      console.error('Erro ao carregar tarefas:', error)
    }
  }

  const loadSprintTasks = async (sprintId: string) => {
    try {
      const sprintTasks = await taskService.getSprintTasks(sprintId)
      setTasks(sprintTasks)
    } catch (error) {
      console.error('Erro ao carregar tarefas do sprint:', error)
    }
  }

  const handleTaskUpdate = (updatedTask: Task) => {
    setTasks(prev => prev.map(task => 
      task.id === updatedTask.id ? updatedTask : task
    ))
  }

  const filteredTasks = tasks.filter(task =>
    task.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    task.description?.toLowerCase().includes(searchQuery.toLowerCase())
  )

  const tasksByStatus = {
    todo: filteredTasks.filter(task => task.status === 'todo'),
    doing: filteredTasks.filter(task => task.status === 'doing'),
    waiting: filteredTasks.filter(task => task.status === 'waiting'),
    done: filteredTasks.filter(task => task.status === 'done')
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Carregando projetos...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200">
        <div className="flex items-center justify-between px-6 py-4">
          <div className="flex items-center gap-4">
            <h1 className="text-xl font-semibold text-gray-900">TaskLine</h1>
            
            {/* Seletor de Team */}
            {teams.length > 0 && (
              <div className="relative">
                <select
                  value={selectedTeam?.id || ''}
                  onChange={(e) => {
                    const team = teams.find(t => t.id === e.target.value)
                    setSelectedTeam(team || null)
                  }}
                  className="bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  {teams.map(team => (
                    <option key={team.id} value={team.id}>{team.name}</option>
                  ))}
                </select>
              </div>
            )}
            
            {/* Seletor de Sprint */}
            {sprints.length > 0 && (
              <div className="relative">
                <select
                  value={selectedSprint?.id || ''}
                  onChange={(e) => {
                    const sprint = sprints.find(s => s.id === e.target.value)
                    setSelectedSprint(sprint || null)
                  }}
                  className="bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="">Todas as tarefas</option>
                  {sprints.map(sprint => (
                    <option key={sprint.id} value={sprint.id}>{sprint.name}</option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div className="flex items-center gap-4">
            {/* Barra de pesquisa */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <input
                type="text"
                placeholder="Pesquisar tarefas..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent w-64"
              />
            </div>

            {/* Controles de visualização */}
            <div className="flex bg-gray-100 rounded-lg p-1">
              <button
                onClick={() => setViewMode('list')}
                className={`p-2 rounded ${viewMode === 'list' ? 'bg-white shadow-sm text-blue-600' : 'text-gray-600 hover:text-gray-800'}`}
              >
                <List className="w-4 h-4" />
              </button>
              <button
                onClick={() => setViewMode('kanban')}
                className={`p-2 rounded ${viewMode === 'kanban' ? 'bg-white shadow-sm text-blue-600' : 'text-gray-600 hover:text-gray-800'}`}
              >
                <LayoutBoard className="w-4 h-4" />
              </button>
            </div>

            {/* Menu do usuário */}
            <div className="relative">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center text-white text-sm">
                  {user?.email?.charAt(0).toUpperCase()}
                </div>
                <button 
                  onClick={signOut}
                  className="text-gray-600 hover:text-gray-800 p-2 hover:bg-gray-100 rounded-lg"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Conteúdo principal */}
      <main className="p-6">
        {teams.length === 0 ? (
          <div className="text-center py-12">
            <h2 className="text-xl font-semibold text-gray-900 mb-2">Nenhum projeto encontrado</h2>
            <p className="text-gray-600 mb-4">Você ainda não faz parte de nenhum projeto.</p>
            <button className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700">
              Criar Projeto
            </button>
          </div>
        ) : (
          <>
            {/* Header da seção */}
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-2xl font-semibold text-gray-900">
                  {selectedSprint ? selectedSprint.name : selectedTeam?.name}
                </h2>
                <p className="text-gray-600">
                  {filteredTasks.length} tarefa{filteredTasks.length !== 1 ? 's' : ''}
                </p>
              </div>
              <button className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 flex items-center gap-2">
                <Plus className="w-4 h-4" />
                Nova Tarefa
              </button>
            </div>

            {/* Visualização em Lista */}
            {viewMode === 'list' && (
              <div className="space-y-4">
                {filteredTasks.map(task => (
                  <TaskCard 
                    key={task.id} 
                    task={task} 
                    onTaskUpdate={handleTaskUpdate}
                  />
                ))}
                {filteredTasks.length === 0 && (
                  <div className="text-center py-12">
                    <p className="text-gray-600">Nenhuma tarefa encontrada.</p>
                  </div>
                )}
              </div>
            )}

            {/* Visualização Kanban */}
            {viewMode === 'kanban' && (
              <div className="grid grid-cols-4 gap-6">
                {Object.entries(tasksByStatus).map(([status, statusTasks]) => (
                  <div key={status} className="bg-gray-100 rounded-lg p-4">
                    <h3 className="font-semibold text-gray-900 mb-4 flex items-center justify-between">
                      <span>
                        {status === 'todo' && 'A Fazer'}
                        {status === 'doing' && 'Fazendo'}
                        {status === 'waiting' && 'Aguardando'}
                        {status === 'done' && 'Concluído'}
                      </span>
                      <span className="bg-gray-200 text-gray-600 text-xs px-2 py-1 rounded-full">
                        {statusTasks.length}
                      </span>
                    </h3>
                    <div className="space-y-3">
                      {statusTasks.map(task => (
                        <TaskCard 
                          key={task.id} 
                          task={task} 
                          onTaskUpdate={handleTaskUpdate}
                        />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </main>
    </div>
  )
}

export default Dashboard
