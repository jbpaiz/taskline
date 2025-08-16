import { createClient } from '@supabase/supabase-js'

export async function GET() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if (!url || !anon) {
    return Response.json(
      { ok: false, configured: false, message: 'Env NEXT_PUBLIC_SUPABASE_URL/ANON_KEY ausentes' },
      { status: 200 }
    )
  }

  const supabase = createClient(url, anon)
  try {
    const { error, count } = await supabase
      .from('projects')
      .select('*', { count: 'exact', head: true })

    if (error) {
      const rlsBlocked =
        typeof error.message === 'string' && /permission denied|401|RLS/i.test(error.message)
      return Response.json(
        {
          ok: true,
          configured: true,
          reachable: true,
          rlsBlocked,
          message: rlsBlocked
            ? 'Conectado ao Supabase, mas acesso bloqueado por RLS (anon). Faça login na aplicação.'
            : `Erro ao consultar: ${error.message}`,
        },
        { status: 200 }
      )
    }

    return Response.json(
      {
        ok: true,
        configured: true,
        reachable: true,
        rlsBlocked: false,
        count,
        message: 'Conexão OK e consulta permitida (provável políticas abertas)'
      },
      { status: 200 }
    )
  } catch (e: any) {
    return Response.json(
      { ok: false, configured: true, reachable: false, message: e?.message || 'Falha de rede' },
      { status: 200 }
    )
  }
}
