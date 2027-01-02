import { DurableObject } from 'cloudflare:workers'

// 貝拉的集章手冊：網頁本體是靜態檔，這裡只負責 /api/sync 的紀錄同步
// 章：日期＋0–6；等級：日期＋科目（M 運動、R 閱讀、E 英文、J 日文、S 早晨冥想、N 夜間冥想）＋等級 1–3
const ID = /^\d{4}-\d\d-\d\d([0-6]|[EJMRNS][1-3])$/
const json = (body, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } })
const digest = t => crypto.subtle.digest('SHA-256', new TextEncoder().encode(t))

async function allowed(request, secret) {
  let sent = ''
  try { sent = decodeURIComponent((request.headers.get('Authorization') || '').replace(/^Bearer /, '')) } catch {}
  const [a, b] = await Promise.all([digest(sent), digest(secret)])
  return crypto.subtle.timingSafeEqual(a, b)
}

// 所有裝置共用同一本。Durable Object 內建 SQLite，讀寫會依序進行，不會互相蓋掉
export class StampBook extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env)
    ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS stamps (n INTEGER PRIMARY KEY AUTOINCREMENT, id TEXT NOT NULL UNIQUE)')
  }
  sync(ops) {
    const sql = this.ctx.storage.sql
    this.ctx.storage.transactionSync(() => {
      for (const [id, on] of ops) on ? sql.exec('INSERT OR IGNORE INTO stamps (id) VALUES (?)', id) : sql.exec('DELETE FROM stamps WHERE id = ?', id)
    })
    return sql.exec('SELECT id FROM stamps ORDER BY n').toArray().map(r => r.id)
  }
}

export default {
  async fetch(request, env) {
    if (new URL(request.url).pathname !== '/api/sync') return env.ASSETS.fetch(request)
    if (!env.PASSCODE) return json({ error: 'setup' }, 503)
    if (env.PASSCODE.length < 12) return json({ error: 'short' }, 503)
    if (!(await allowed(request, env.PASSCODE))) return json({ error: 'passcode' }, 401)
    if (request.method !== 'POST') return json({ error: 'method' }, 405)

    let ops
    try { ops = Object.entries((await request.json()).ops) } catch { return json({ error: 'format' }, 400) }
    if (ops.length > 5000 || !ops.every(([id, on]) => ID.test(id) && (on === 0 || on === 1))) return json({ error: 'format' }, 400)

    const all = await env.BOOK.getByName('bella').sync(ops)
    return json({ data: all.filter(id => id.length === 11), learn: all.filter(id => id.length === 12) })
  },
}
