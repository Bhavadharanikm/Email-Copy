/**
 * _boardDb — every database call the Admin board pickup makes, in one place,
 * so the way it gets write access can be swapped without touching the pickup.
 *
 * Tables (Supabase foiykssauiqmzawwmdrm, "Reels Automation"):
 *   email_board_requests  the board's queue: queued -> writing -> saved | failed
 *   weekly_emails         the studio's saved emails (one row per email, a code)
 *
 * BOARD_DB_MODE picks the access path:
 *   'service' (default)  Option B: the project's service key, FOI_SUPABASE_SERVICE_KEY.
 *   'rpc'                Option A: two secret-guarded database functions called
 *                        with the anon key (AUTH_SUPABASE_ANON_KEY) and
 *                        BOARD_DB_SECRET. Contract below; the functions do not
 *                        exist yet.
 *
 * There is no updated_at trigger on email_board_requests, so every update here
 * sets updated_at itself.
 *
 * Operations (both modes):
 *   listWriting()                    rows in status writing
 *   claimQueued(limit)               queued -> writing, oldest first; returns the rows won
 *   setJob(id, jobId)                stores the n8n job id on a writing row
 *   claimFinish(id, jobId)           marks a writing row's job as being saved; false if
 *                                    another run already took it (no double saves)
 *   markSaved(id, { code, url, emailId })
 *   markFailed(id, error)
 *   saveWeeklyEmail(row)             inserts into weekly_emails with a fresh code -> { id, code }
 *
 * Option A contract (for whoever writes the functions):
 *   board_requests_op(secret text, op text, args jsonb) returns jsonb
 *     op 'list_writing'  -> array of rows
 *     op 'claim'         args { limit }            -> array of claimed rows
 *     op 'set_job'       args { id, job_id }       -> the row
 *     op 'claim_finish'  args { id, job_id }       -> the row, or null if not won
 *     op 'saved'         args { id, code, url, email_id } -> the row
 *     op 'failed'        args { id, error }        -> the row
 *   board_save_weekly_email(secret text, row jsonb) returns jsonb { id, code }
 *     inserts row into weekly_emails with a fresh unique code (W + 5 of
 *     ABCDEFGHJKMNPQRSTUVWXYZ23456789) and returns it.
 */
import { randomInt } from 'crypto'

const URL_     = 'https://foiykssauiqmzawwmdrm.supabase.co'
const BASE     = (process.env.AUTH_SUPABASE_URL || URL_).replace(/\/+$/, '')
const MODE     = process.env.BOARD_DB_MODE === 'rpc' ? 'rpc' : 'service'
const T        = 'email_board_requests'
const now      = () => new Date().toISOString()

/* Same codes as weekly-data: no 0/O, 1/I/L, because the code gets read out. */
const CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
const newCode = () => 'W' + Array.from({ length: 5 }, () => CODE_CHARS[randomInt(CODE_CHARS.length)]).join('')

/* ─────────────────────────── Option B: service key ─────────────────────────── */
function serviceHeaders(extra = {}) {
  const key = process.env.FOI_SUPABASE_SERVICE_KEY || ''
  if (!key) throw new Error('FOI_SUPABASE_SERVICE_KEY is not set')
  /* sb_secret_ keys go in apikey only; a legacy JWT service key also works as Bearer. */
  return { apikey: key, ...(key.startsWith('ey') ? { Authorization: `Bearer ${key}` } : {}), 'Content-Type': 'application/json', ...extra }
}

async function rest(path, init = {}) {
  const res  = await fetch(`${BASE}/rest/v1/${path}`, { ...init, headers: serviceHeaders(init.headers) })
  const text = await res.text()
  if (!res.ok) { const e = new Error(`Database ${res.status}: ${text.slice(0, 200)}`); e.status = res.status; throw e }
  return text ? JSON.parse(text) : null
}
const patchRow = (filter, row) => rest(`${T}?${filter}`, {
  method: 'PATCH', headers: { Prefer: 'return=representation' }, body: JSON.stringify({ ...row, updated_at: now() }),
})

const service = {
  listWriting: () => rest(`${T}?status=eq.writing&select=*&order=created_at`),

  async claimQueued(limit) {
    if (limit <= 0) return []
    const queued = await rest(`${T}?status=eq.queued&select=id&order=created_at&limit=${limit}`)
    const won = []
    /* The status=queued filter makes each claim atomic: a row another run took first returns nothing. */
    for (const { id } of queued || []) {
      const rows = await patchRow(`id=eq.${id}&status=eq.queued`,
        { status: 'writing', started_at: now(), job_id: null, error: null, email_code: null, email_url: null, email_id: null })
      if (rows?.[0]) won.push(rows[0])
    }
    return won
  },

  setJob: (id, jobId) => patchRow(`id=eq.${id}&status=eq.writing`, { job_id: jobId }),

  async claimFinish(id, jobId) {
    const rows = await patchRow(`id=eq.${id}&status=eq.writing&job_id=eq.${encodeURIComponent(jobId)}`, { job_id: `saving:${jobId}` })
    return !!rows?.[0]
  },

  markSaved: (id, { code, url, emailId }) => patchRow(`id=eq.${id}`, { status: 'saved', email_code: code, email_url: url, email_id: emailId, error: null }),
  markFailed: (id, error) => patchRow(`id=eq.${id}`, { status: 'failed', error: String(error || 'Unknown error').slice(0, 500) }),

  async saveWeeklyEmail(row) {
    const at = now()
    /* A new email gets a fresh code; on the rare clash, draw again (as weekly-data does). */
    for (let attempt = 0; attempt < 5; attempt++) {
      try {
        const saved = await rest('weekly_emails', {
          method: 'POST', headers: { Prefer: 'return=representation' },
          body: JSON.stringify({ ...row, code: newCode(), created_at: at, updated_at: at }),
        })
        if (saved?.[0]) return { id: saved[0].id, code: saved[0].code }
        throw new Error('The database did not confirm the save')
      } catch (e) { if (e.status !== 409) throw e }
    }
    throw new Error('Could not find a free code for this email')
  },
}

/* ─────────────────────── Option A: secret-guarded functions ─────────────────────── */
async function rpc(fn, args) {
  const anon = process.env.AUTH_SUPABASE_ANON_KEY || ''
  const secret = process.env.BOARD_DB_SECRET || ''
  if (!anon || !secret) throw new Error('AUTH_SUPABASE_ANON_KEY / BOARD_DB_SECRET are not set')
  const res  = await fetch(`${BASE}/rest/v1/rpc/${fn}`, {
    method: 'POST',
    headers: { apikey: anon, Authorization: `Bearer ${anon}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ secret, ...args }),
  })
  const text = await res.text()
  if (!res.ok) throw new Error(`Database ${res.status}: ${text.slice(0, 200)}`)
  return text ? JSON.parse(text) : null
}
const op = (name, args = {}) => rpc('board_requests_op', { op: name, args })

const viaRpc = {
  listWriting:    ()           => op('list_writing'),
  claimQueued:    (limit)      => limit > 0 ? op('claim', { limit }) : [],
  setJob:         (id, jobId)  => op('set_job', { id, job_id: jobId }),
  claimFinish:    async (id, jobId) => !!(await op('claim_finish', { id, job_id: jobId })),
  markSaved:      (id, { code, url, emailId }) => op('saved', { id, code, url, email_id: emailId }),
  markFailed:     (id, error)  => op('failed', { id, error: String(error || 'Unknown error').slice(0, 500) }),
  saveWeeklyEmail: (row)       => rpc('board_save_weekly_email', { row }),
}

export const boardDb = MODE === 'rpc' ? viaRpc : service
export const boardDbMode = MODE
