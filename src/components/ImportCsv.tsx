"use client"

import Papa from 'papaparse'
import { useRef, useState } from 'react'
import { supabase } from '@/lib/supabase-client'

// Aceita CSV com colunas: Projeto, Épico, Sprint, Título, Status, Início, Fim
export default function ImportCsv() {
  const inputRef = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState<string>()

  const handleImport = async (file: File) => {
    setBusy(true)
    setResult(undefined)
    try {
      const text = await file.text()
      const parsed = Papa.parse(text, { header: true })
      const rows = (parsed.data as any[]).filter(Boolean)

      // caches para evitar inserts duplicados
      const projects = new Map<string, string>()
      const epics = new Map<string, string>()
      const sprints = new Map<string, string>()

      let createdIssues = 0

      for (const r of rows) {
        const projectName = (r.Projeto || r.Project || 'Default').trim()
        const epicName = (r['Épico'] || r.Epico || r.Epic || '').trim()
        const sprintName = (r.Sprint || '').trim()
        const title = (r.Título || r.Titulo || r.Title || '').trim()
        const status = (r.Status || 'todo').toLowerCase()
        const start = r.Início || r.Inicio || r.Start || null
        const end = r.Fim || r.End || null

        if (!title) continue

        // upsert de projeto
        let projectId = projects.get(projectName)
        if (!projectId) {
          const { data } = await supabase
            .from('projects')
            .insert({ name: projectName })
            .select('id')
            .single()
          projectId = data?.id
          if (projectId) projects.set(projectName, projectId)
        }

        // upsert épico
        let epicId: string | null = null
        if (epicName) {
          const key = `${projectId}:${epicName}`
          epicId = epics.get(key) || null
          if (!epicId) {
            const { data } = await supabase
              .from('epics')
              .insert({ project_id: projectId, name: epicName })
              .select('id')
              .single()
            epicId = data?.id || null
            if (epicId) epics.set(key, epicId)
          }
        }

        // upsert sprint
        let sprintId: string | null = null
        if (sprintName) {
          const key = `${projectId}:${sprintName}`
          sprintId = sprints.get(key) || null
          if (!sprintId) {
            const { data } = await supabase
              .from('sprints')
              .insert({ project_id: projectId, name: sprintName })
              .select('id')
              .single()
            sprintId = data?.id || null
            if (sprintId) sprints.set(key, sprintId)
          }
        }

        await supabase.from('issues').insert({
          project_id: projectId,
          epic_id: epicId,
          sprint_id: sprintId,
          title,
          status: ['todo', 'doing', 'done'].includes(status) ? status : 'todo',
          start_date: start ? new Date(start) : null,
          end_date: end ? new Date(end) : null,
        })
        createdIssues++
      }

      setResult(`Importadas ${createdIssues} tarefas.`)
    } catch (e: any) {
      setResult(`Erro: ${e.message}`)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex items-center gap-2">
      <input
        ref={inputRef}
        type="file"
        accept=".csv"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0]
          if (f) void handleImport(f)
        }}
      />
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        className="inline-flex items-center rounded-md border px-3 py-1.5 text-sm hover:bg-slate-50"
        disabled={busy}
      >
        {busy ? 'Importando…' : 'Importar CSV'}
      </button>
      {result && <span className="text-xs text-slate-600">{result}</span>}
    </div>
  )
}
