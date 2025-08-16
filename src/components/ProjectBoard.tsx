"use client"

import { useEffect, useMemo, useState } from 'react'
import { Gantt, Task, ViewMode } from 'gantt-task-react'
import 'gantt-task-react/dist/index.css'
import { Plus, Calendar, KanbanSquare } from 'lucide-react'
import { supabase } from '@/lib/supabase-client'
import type { User } from '@supabase/supabase-js'
import { format, addDays } from 'date-fns'
import ImportCsv from './ImportCsv'
import { NewEpic, NewSprint } from './NewEpicSprint'
import TeamSelector from './TeamSelector'
import { useTeam } from '@/lib/useTeam'

export type Epic = { id: string; name: string; project_id: string }
export type Sprint = {
  id: string
  name: string
  start_date: string | null
  end_date: string | null
  project_id: string
}
export type Issue = {
  id: string
  epic_id?: string | null
  sprint_id?: string | null
  title: string
  status: 'todo' | 'doing' | 'done'
  start_date?: string | null
  end_date?: string | null
}

export function ProjectBoard() {
  const [view, setView] = useState<'gantt' | 'kanban'>('gantt')
  const [issues, setIssues] = useState<Issue[]>([])
  const [sprints, setSprints] = useState<Sprint[]>([])
  const [user, setUser] = useState<User | null>(null)
  const { teamId } = useTeam()

  // Função para recarregar dados
  const loadData = async () => {
    if (!supabase || !user) return
    // escopo por time (se definido)
    const sQuery = teamId
      ? supabase.from('sprints').select('*').eq('team_id', teamId)
      : supabase.from('sprints').select('*')
    const iQuery = teamId
      ? supabase.from('issues').select('*').eq('team_id', teamId)
      : supabase.from('issues').select('*')
    const { data: s } = await sQuery
    const { data: i } = await iQuery
    setSprints((s as Sprint[]) || [])
    setIssues((i as Issue[]) || [])
  }

  // auth and load data
  useEffect(() => {
    if (!supabase) return
    ;(async () => {
      const { data } = await supabase.auth.getUser()
      setUser(data.user ?? null)
      if (!data.user) return
      loadData()
    })()
  }, [teamId])

  const tasks: Task[] = useMemo(() => {
    return issues.map((i) => {
      const start = i.start_date ? new Date(i.start_date) : new Date()
      const end = i.end_date ? new Date(i.end_date) : addDays(start, 1)
      return {
        id: i.id,
        name: i.title,
        start,
        end,
        type: 'task' as const,
        progress: i.status === 'done' ? 100 : i.status === 'doing' ? 40 : 0,
        isDisabled: false,
      }
    })
  }, [issues])

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-slate-700">
          <KanbanSquare className="h-5 w-5" />
          <span className="font-medium">Taskline</span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <TeamSelector />
          <ImportCsv />
          <NewEpic />
          <NewSprint onSprintCreated={loadData} />
          <button
            onClick={() => setView('gantt')}
            className={`inline-flex items-center gap-2 rounded-md border px-3 py-1.5 text-sm ${
              view === 'gantt' ? 'bg-slate-900 text-white' : 'bg-white'
            }`}
          >
            <Calendar className="h-4 w-4" /> Gantt
          </button>
          <button
            onClick={() => setView('kanban')}
            className={`inline-flex items-center gap-2 rounded-md border px-3 py-1.5 text-sm ${
              view === 'kanban' ? 'bg-slate-900 text-white' : 'bg-white'
            }`}
          >
            <KanbanSquare className="h-4 w-4" /> Kanban
          </button>
          <button
            onClick={async () => {
              const title = prompt('Título da tarefa:')
              if (!title) return
              if (!supabase) {
                alert('Configure o Supabase em .env.local para salvar os dados.')
                return
              }
              const { data: authData } = await supabase.auth.getUser()
              if (!authData.user) {
                alert('Faça login (link mágico) para salvar suas tarefas.')
                return
              }
              // garante um projeto padrão
              const { data: existing } = await supabase
                .from('projects')
                .select('id')
                .eq('name', 'Default')
                .maybeSingle()

              let projectId = (existing as any)?.id as string | undefined
              if (!projectId) {
                const { data: created } = await supabase
                  .from('projects')
                  .insert({ name: 'Default' })
                  .select('id')
                  .single()
                projectId = (created as any)?.id
              }

              const { data, error } = await supabase
                .from('issues')
                .insert({
                  title,
                  status: 'todo',
                  project_id: projectId,
                  team_id: teamId || null,
                })
                .select('*')
                .single()
              if (!error && data)
                setIssues((prev) => [data as Issue, ...prev])
            }}
            className="inline-flex items-center gap-2 rounded-md bg-brand-500 px-3 py-1.5 text-sm text-white hover:bg-brand-600"
          >
            <Plus className="h-4 w-4" /> Nova tarefa
          </button>
        </div>
      </div>

      {view === 'gantt' ? (
        <div className="rounded-lg border bg-white p-3">
          {tasks.length > 0 ? (
            <Gantt
              tasks={tasks}
              viewMode={ViewMode.Week}
              columnWidth={55}
              listCellWidth={''}
              todayColor="#e2e8f0"
            />
          ) : (
            <div className="p-6 text-sm text-slate-600">
              Sem tarefas para exibir no Gantt. Crie uma tarefa ou importe um CSV.
            </div>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-3 gap-4">
          {(['todo', 'doing', 'done'] as const).map((col) => (
            <div key={col} className="rounded-lg border bg-white">
              <div className="border-b p-2 text-sm font-medium capitalize">
                {col}
              </div>
              <div className="space-y-2 p-2">
                {issues
                  .filter((i) => i.status === col)
                  .map((i) => (
                    <article
                      key={i.id}
                      className="rounded-md border p-2 text-sm shadow-sm"
                    >
                      <div className="font-medium">{i.title}</div>
                      <div className="text-xs text-slate-500">
                        {i.start_date
                          ? `${format(new Date(i.start_date), 'dd/MM')} - ${format(
                              new Date(i.end_date || i.start_date),
                              'dd/MM'
                            )}`
                          : 'Sem prazo'}
                      </div>
                    </article>
                  ))}
              </div>
            </div>
          ))}
        </div>
      )}
      {supabase && !user && (
        <p className="text-xs text-slate-500">
          Faça login pelo topo (link mágico por e-mail) para carregar e salvar seus dados.
        </p>
      )}
      {!supabase && (
        <p className="text-xs text-slate-500">
          Configure o Supabase em .env.local para persistir dados.
        </p>
      )}
    </div>
  )
}
