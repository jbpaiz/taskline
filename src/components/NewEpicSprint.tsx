"use client"

import { useState } from 'react'
import { supabase } from '@/lib/supabase-client'
import { useTeam } from '@/lib/useTeam'

export function NewEpic() {
  const [name, setName] = useState('')
  const [project, setProject] = useState('Default')
  const [busy, setBusy] = useState(false)

  return (
    <form
      className="flex items-center gap-2"
      onSubmit={async (e) => {
        e.preventDefault()
        if (!name) return
        setBusy(true)
        try {
          const { data: proj } = await supabase
            .from('projects')
            .insert({ name: project })
            .select('id')
            .single()
          await supabase.from('epics').insert({ name, project_id: proj?.id })
          setName('')
        } finally {
          setBusy(false)
        }
      }}
    >
      <input
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="Novo épico"
        className="h-9 rounded-md border px-2 text-sm"
      />
      <button
        className="h-9 rounded-md bg-slate-900 px-3 text-sm text-white"
        disabled={busy}
      >
        Adicionar épico
      </button>
    </form>
  )
}

export function NewSprint({ onSprintCreated }: { onSprintCreated?: () => void }) {
  const [name, setName] = useState('Sprint 1')
  const [start, setStart] = useState('')
  const [end, setEnd] = useState('')
  const [busy, setBusy] = useState(false)
  const { teamId } = useTeam()

  return (
    <form
      className="flex items-center gap-2"
      onSubmit={async (e) => {
        e.preventDefault()
        if (!name) return
        setBusy(true)
        try {
          // Garante um projeto padrão
          const { data: existing } = await supabase
            .from('projects')
            .select('id')
            .eq('name', 'Default')
            .maybeSingle()

          let projectId = existing?.id
          if (!projectId) {
            const { data: proj } = await supabase
              .from('projects')
              .insert({ name: 'Default', team_id: teamId || null })
              .select('id')
              .single()
            projectId = proj?.id
          }

          const { data, error } = await supabase.from('sprints').insert({
            name,
            project_id: projectId,
            start_date: start || null,
            end_date: end || null,
            team_id: teamId || null,
          })

          if (!error) {
            setName('Sprint 1')
            setStart('')
            setEnd('')
            // Notifica o componente pai para recarregar os dados
            onSprintCreated?.()
          } else {
            console.error('Erro ao criar sprint:', error)
            alert('Erro ao criar sprint: ' + error.message)
          }
        } finally {
          setBusy(false)
        }
      }}
    >
      <input
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="Sprint"
        className="h-9 rounded-md border px-2 text-sm"
      />
      <input
        type="date"
        value={start}
        onChange={(e) => setStart(e.target.value)}
        className="h-9 rounded-md border px-2 text-sm"
      />
      <input
        type="date"
        value={end}
        onChange={(e) => setEnd(e.target.value)}
        className="h-9 rounded-md border px-2 text-sm"
      />
      <button
        className="h-9 rounded-md bg-slate-900 px-3 text-sm text-white"
        disabled={busy}
      >
        Adicionar sprint
      </button>
    </form>
  )
}
