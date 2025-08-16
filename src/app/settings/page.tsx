"use client"

import { supabase } from '@/lib/supabase-client'

export default function Settings() {
  return (
    <div className="space-y-4">
      <h2 className="text-lg font-semibold">Configurações</h2>
      <div className="rounded-lg border bg-white p-4 text-sm">
        <div>
          Supabase: {supabase ? (
            <span className="text-emerald-600">configurado</span>
          ) : (
            <span className="text-amber-600">não configurado</span>
          )}
        </div>
        <p className="mt-2 text-slate-600">
          Edite o arquivo <code>.env.local</code> na raiz do projeto e preencha
          <code> NEXT_PUBLIC_SUPABASE_URL</code> e
          <code> NEXT_PUBLIC_SUPABASE_ANON_KEY</code>. Reinicie o servidor após salvar.
        </p>
      </div>
    </div>
  )
}
