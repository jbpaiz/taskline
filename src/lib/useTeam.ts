"use client"

import { useEffect, useState } from 'react'
import { supabase } from './supabase-client'

export type Team = { id: string; name: string }

const STORAGE_KEY = 'taskline.selectedTeam'

export function useTeam() {
  const [teamId, setTeamId] = useState<string | null>(null)
  const [teams, setTeams] = useState<Team[]>([])

  useEffect(() => {
    const saved = typeof window !== 'undefined' ? localStorage.getItem(STORAGE_KEY) : null
    if (saved) setTeamId(saved)
  }, [])

  useEffect(() => {
    if (!supabase) return
    ;(async () => {
      const { data: userRes } = await supabase.auth.getUser()
      if (!userRes.user) return
      const { data } = await supabase
        .from('teams')
        .select('id, name, memberships!inner(user_id)')
        .eq('memberships.user_id', userRes.user.id)
      const list = (data as any[])?.map((t) => ({ id: t.id, name: t.name })) || []
      setTeams(list)
      if (!teamId && list.length) setTeamId(list[0].id)
    })()
  }, [teamId])

  const changeTeam = (id: string | null) => {
    setTeamId(id)
    if (typeof window !== 'undefined') {
      if (id) localStorage.setItem(STORAGE_KEY, id)
      else localStorage.removeItem(STORAGE_KEY)
    }
  }

  return { teamId, teams, setTeamId: changeTeam }
}
