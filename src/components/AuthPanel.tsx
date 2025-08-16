"use client"

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase-client'

export default function AuthPanel() {
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [userEmail, setUserEmail] = useState<string | null>(null)

  useEffect(() => {
    if (!supabase) return
    ;(async () => {
      const { data } = await supabase.auth.getUser()
      setUserEmail(data.user?.email ?? null)
    })()
    const { data: sub } = supabase.auth.onAuthStateChange((
      _ev: any,
      session: any
    ) => {
      setUserEmail(session?.user?.email ?? null)
    })
    return () => sub.subscription.unsubscribe()
  }, [])

  if (!supabase) return null

  return (
    <div className="flex items-center gap-2 text-sm">
      {userEmail ? (
        <>
          <span className="text-slate-600">{userEmail}</span>
          <button
            onClick={() => supabase.auth.signOut()}
            className="rounded-md border px-3 py-1.5 hover:bg-slate-50"
          >
            Sair
          </button>
        </>
      ) : (
        <form
          className="flex items-center gap-2"
          onSubmit={async (e) => {
            e.preventDefault()
            setLoading(true)
            try {
              await supabase.auth.signInWithOtp({ email })
              alert('Enviamos um link mágico para seu e-mail.')
              setEmail('')
            } finally {
              setLoading(false)
            }
          }}
        >
          <input
            type="email"
            required
            placeholder="seu@email.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="h-9 rounded-md border px-2"
          />
          <button
            disabled={loading}
            className="h-9 rounded-md bg-slate-900 px-3 text-white"
          >
            Entrar
          </button>
        </form>
      )}
    </div>
  )
}
