"use client"

import { useTeam } from '@/lib/useTeam'

export default function TeamSelector() {
  const { teamId, teams, setTeamId } = useTeam()
  if (!teams.length) return null
  return (
    <select
      value={teamId || ''}
      onChange={(e) => setTeamId(e.target.value || null)}
      className="h-9 rounded-md border px-2 text-sm"
      title="Equipe"
    >
      {teams.map((t) => (
        <option key={t.id} value={t.id}>
          {t.name}
        </option>
      ))}
    </select>
  )
}
