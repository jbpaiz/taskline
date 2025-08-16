import fs from 'node:fs'
import path from 'node:path'

function loadEnvFromFile() {
  const envPath = path.resolve(process.cwd(), '.env.local')
  if (!fs.existsSync(envPath)) return
  const content = fs.readFileSync(envPath, 'utf8')
  for (const line of content.split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)=(.*)$/)
    if (!m) continue
    const [, key, raw] = m
    if (!process.env[key]) {
      // remove optional surrounding quotes
      const val = raw.replace(/^"|"$/g, '').replace(/^'|'$/g, '')
      process.env[key] = val
    }
  }
}

async function ping() {
  let url = process.env.NEXT_PUBLIC_SUPABASE_URL
  let anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if (!url || !anon) {
    loadEnvFromFile()
    url = process.env.NEXT_PUBLIC_SUPABASE_URL
    anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  }
  if (!url || !anon) {
    console.error('Faltam variáveis: NEXT_PUBLIC_SUPABASE_URL/ANON_KEY')
    process.exit(2)
  }
  const base = url.replace(/\/$/, '')
  const rest = `${base}/rest/v1/projects?select=id&limit=1`
  try {
    const res = await fetch(rest, {
      headers: {
        apikey: anon,
        Authorization: `Bearer ${anon}`,
        Accept: 'application/json',
        Prefer: 'count=exact',
      },
    })
    const text = await res.text()
    let json = null
    try { json = text ? JSON.parse(text) : null } catch {}
    const ok = res.ok
    const status = res.status
    const rlsBlocked = status === 401 || /permission denied|RLS/i.test(text)
    console.log(JSON.stringify({ ok, reachable: true, status, rlsBlocked, body: json ?? text }, null, 2))
  } catch (e) {
    console.log(JSON.stringify({ ok: false, reachable: false, error: e?.message || String(e) }, null, 2))
    process.exit(1)
  }
}

ping()
