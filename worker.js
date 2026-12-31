// 貝拉的集章手冊：網頁本體是靜態檔，這裡只負責 /api/sync 的紀錄同步
const ID = /^\d{4}-\d\d-\d\d[0-3]$/
const json = (body, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } })
const digest = t => crypto.subtle.digest('SHA-256', new TextEncoder().encode(t))

async function allowed(request, secret) {
  let sent = ''
  try { sent = decodeURIComponent((request.headers.get('Authorization') || '').replace(/^Bearer /, '')) } catch {}
  const [a, b] = await Promise.all([digest(sent), digest(secret)])
  return crypto.subtle.timingSafeEqual(a, b)
}

export default {
  async fetch(request, env) {
    if (new URL(request.url).pathname !== '/api/sync') return env.ASSETS.fetch(request)
    if (!env.PASSCODE || env.PASSCODE.length < 12) return json({ error: 'setup' }, 503)
    if (!(await allowed(request, env.PASSCODE))) return json({ error: 'passcode' }, 401)
    if (request.method !== 'POST') return json({ error: 'method' }, 405)

    let ops
    try { ops = Object.entries((await request.json()).ops) } catch { return json({ error: 'format' }, 400) }
    if (ops.length > 5000 || !ops.every(([id, on]) => ID.test(id) && (on === 0 || on === 1))) return json({ error: 'format' }, 400)

    await env.DB.prepare('CREATE TABLE IF NOT EXISTS stamps (n INTEGER PRIMARY KEY AUTOINCREMENT, id TEXT NOT NULL UNIQUE)').run()
    // 每批合成一句，補傳大量舊紀錄時也不會超過查詢次數上限
    const list = on => JSON.stringify(ops.filter(o => o[1] === on).map(o => o[0]))
    const [, , all] = await env.DB.batch([
      env.DB.prepare('INSERT OR IGNORE INTO stamps (id) SELECT value FROM json_each(?)').bind(list(1)),
      env.DB.prepare('DELETE FROM stamps WHERE id IN (SELECT value FROM json_each(?))').bind(list(0)),
      env.DB.prepare('SELECT id FROM stamps ORDER BY n'),
    ])
    return json({ data: all.results.map(r => r.id) })
  },
}
