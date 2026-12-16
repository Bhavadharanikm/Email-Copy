/**
 * POST /.netlify/functions/board-pickup   (header x-board-secret: BOARD_PICKUP_SECRET)
 *
 * Writes the weekly emails the Admin board asks for, with no one in the studio.
 * The board inserts rows into email_board_requests (status queued); a timer
 * (pg_cron on foiykssauiqmzawwmdrm, once a minute) calls this. Each run:
 *
 *   1. Finishes. For each row in `writing` whose n8n copy has arrived in
 *      copy_jobs, it builds the draft exactly as Step 1 + Generate Copy would
 *      leave it (client, folder, website, prompt, the three variations, n8n's
 *      pick or V1, step 2), saves it to weekly_emails with a fresh code, logs
 *      the variations to the copy sheet as the button does, and marks the row
 *      saved with email_code, email_url and email_id. A row still writing after
 *      4 minutes is marked failed.
 *   2. Starts. It claims queued rows, at most MAX_WRITING writing at once so
 *      n8n is never flooded, and fires the same n8n copy workflow as the Generate
 *      button (_copyStart.js), storing the job id on the row.
 *
 * Any error on a row marks it failed with the reason in `error`; the board can
 * set it back to queued to retry. Database access goes through _boardDb.js.
 *
 * Env: BOARD_PICKUP_SECRET; the _boardDb.js mode's keys; SUPABASE_URL /
 * SUPABASE_SERVICE_KEY (client list, copy_jobs); N8N_COPY_WEBHOOK_URL and the
 * Google service account (both already used by Generate Copy).
 * Optional: STUDIO_URL (default the live studio).
 */
import { timingSafeEqual } from 'crypto'
import { boardDb, boardDbMode } from './_boardDb.js'
import { startCopyJob, fetchBrandData } from './_copyStart.js'
import { logVariations } from './log-to-sheets.js'

/* n8n runs jobs in parallel; the cap only stops one click from firing all
   ~40 clients at once. 4 minutes is the longest a job may take (Pooja, Dec 11). */
const MAX_WRITING  = 10
const TIMEOUT_MS   = 4 * 60 * 1000
const NO_JOB_MS    = 2 * 60 * 1000          // claimed but n8n never started
const STUDIO_URL   = (process.env.STUDIO_URL || 'https://hiddengemmedia-email-copystudio-alpha.vercel.app').replace(/\/+$/, '')

const json = (statusCode, body) => ({ statusCode, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })

function hasSecret(event) {
  const want = process.env.BOARD_PICKUP_SECRET || ''
  const got  = (event?.headers || {})['x-board-secret'] || ''
  return !!want && got.length === want.length && timingSafeEqual(Buffer.from(got), Buffer.from(want))
}

/* ── The studio's own data (project SUPABASE_URL) ─────────────────────────── */
async function studio(path) {
  const key = process.env.SUPABASE_SERVICE_KEY
  const res = await fetch(`${process.env.SUPABASE_URL}/rest/v1/${path}`, { headers: { apikey: key, Authorization: `Bearer ${key}` } })
  if (!res.ok) throw new Error(`Studio database ${res.status}: ${(await res.text()).slice(0, 200)}`)
  return res.json()
}

/* The client exactly as the studio's client list (clients.js) shapes it: the
   id is its position in that list, which is what a saved draft refers to. A
   location listed under two names (Arca Roatan, Arca Boutique Hotel) gives the
   one the request was made for, since the brand sheet goes by that name. */
export async function clientFor(locationId, name = '') {
  const rows = await studio('Email_Client_API?select=id,client_name,location_id,logo_url,is_active&order=id.asc')
  const same = (a, b) => String(a || '').trim().toLowerCase() === String(b || '').trim().toLowerCase()
  const named = rows.findIndex(r => r.location_id === locationId && same(r.client_name, name))
  const i = named >= 0 ? named : rows.findIndex(r => r.location_id === locationId)
  if (i < 0) throw new Error(`No studio client has GHL location ${locationId}`)
  const r = rows[i]
  return {
    id: `client-${i}`, name: r.client_name || '', ghl: { locationId: r.location_id || '' },
    logoUrl: r.logo_url || '', isActive: r.is_active === true, brandColors: null, brand: {},
  }
}

/* The brief's own "Client Name:" line, when it has one. A test client with no
   brand row of its own (HiddenGem Test) can borrow another client's brand data
   and brief this way; the email still saves under the request's own client. */
export function promptClientName(prompt) {
  const m = String(prompt || '').match(/^\s*client\s*name\s*:\s*(.+?)\s*$/im)
  return m ? m[1].trim() : ''
}

async function copyJob(jobId) {
  const rows = await studio(`copy_jobs?job_id=eq.${encodeURIComponent(jobId)}&select=result`)
  return rows?.[0]?.result || null
}

/* What the store holds after Step 1 and Generate Copy (useCopyGeneration):
   the website is the one typed on the brief or else the sheet's; a variation
   with no CTA URL links to it; n8n's pick wins if it sent one, else V1. */
export function draftState({ client, row, brandData, copy }) {
  const folderUrl = row.folder_url || ''
  const folderId  = (folderUrl.match(/[?&]folderId=([A-Za-z0-9_-]+)/) || folderUrl.match(/\/folders?\/([A-Za-z0-9_-]+)/))?.[1] || ''
  const websiteUrl = (row.website_url || '').trim() || (brandData?.found ? brandData.websiteUrl || '' : '')
  const site = websiteUrl.trim()

  let variations = [], selectedVariation = 0, generatedCopy
  if (Array.isArray(copy?.variations) && copy.variations.length) {
    variations = site ? copy.variations.map(v => (v && !String(v.ctaUrl || '').trim() ? { ...v, ctaUrl: site } : v)) : copy.variations
    const pick = copy.selectedVariation
    if (typeof pick === 'number' && pick >= 0 && pick < variations.length) selectedVariation = pick
    generatedCopy = { ...variations[selectedVariation] }
  } else {
    generatedCopy = copy || {}
  }

  return {
    selectedClient: client,                       // no GHL key, as pickDraft leaves it
    templateUrl: '', templateId: '',
    locationId: client.ghl.locationId,
    folderUrl, folderId, websiteUrl,
    prompt: row.prompt || '',
    variations, selectedVariation, generatedCopy,
    selectedImages: [], headerStyle: 1, imageStyle: 2, aiReasoning: '', aiRecommendDone: false,
    templateLabel: '', generatedUrls: {}, imageGenHtml: '',
    approvalStatus: 'pending', approvalNotes: '', ghlPushResult: null,
    previewTemplateId: null, editorSettings: null,
    currentStep: 2,
  }
}

async function finish(row) {
  const jobId = row.job_id || ''
  const age = Date.now() - new Date(row.started_at || row.updated_at || row.created_at).getTime()

  if (!jobId) {
    if (age > NO_JOB_MS) await boardDb.markFailed(row.id, 'The copy job never started; set it back to queued to retry')
    return 'waiting'
  }
  if (jobId.startsWith('saving:')) {
    /* Another run is saving it; if that run died, give up after the timeout. */
    if (age > TIMEOUT_MS) await boardDb.markFailed(row.id, 'Saving the email did not finish; set it back to queued to retry')
    return 'saving elsewhere'
  }

  const job = await copyJob(jobId)
  if (job?.status === 'error') { await boardDb.markFailed(row.id, `n8n: ${job.error || 'the copy workflow failed'}`); return 'failed' }
  if (job?.status !== 'done') {
    if (age > TIMEOUT_MS) { await boardDb.markFailed(row.id, 'n8n did not return copy within 4 minutes'); return 'failed' }
    return 'waiting'
  }

  if (!(await boardDb.claimFinish(row.id, jobId))) return 'saving elsewhere'
  try {
    const client    = await clientFor(row.location_id, row.client_name)
    const brandData = await fetchBrandData(promptClientName(row.prompt) || client.name)
    const state     = draftState({ client, row, brandData, copy: job.copy })
    const who       = row.requested_by || 'admin-board'
    const saved = await boardDb.saveWeeklyEmail({
      client_name: client.name, location_id: client.ghl.locationId,
      template_label: '', subject_line: state.generatedCopy?.subjectLine || '',
      status: 'draft', state, rendered_html: '',
      created_by: who, updated_by: who,
    })
    const url = `${STUDIO_URL}/campaign/saved/${saved.code}`
    await boardDb.markSaved(row.id, { code: saved.code, url, emailId: saved.id })
    /* As the Generate button does; never fails the email. */
    logVariations({ clientName: client.name, locationId: client.ghl.locationId, variations: state.variations })
      .catch(e => console.warn('[board-pickup] sheet log failed (non-fatal):', e.message))
    return 'saved'
  } catch (e) {
    await boardDb.markFailed(row.id, e.message)
    return 'failed'
  }
}

async function start(row) {
  try {
    const client = await clientFor(row.location_id, row.client_name)
    const prompt = String(row.prompt || '').trim()
    if (!prompt) throw new Error('The request has no prompt')
    const named = promptClientName(prompt)
    const { jobId, stub } = await startCopyJob({ client: named ? { ...client, name: named } : client, prompt })
    if (stub) throw new Error('The n8n copy workflow is not configured (N8N_COPY_WEBHOOK_URL)')
    await boardDb.setJob(row.id, jobId)
    return 'started'
  } catch (e) {
    await boardDb.markFailed(row.id, e.message)
    return 'failed'
  }
}

export const handler = async (event) => {
  if (event.httpMethod !== 'POST') return json(405, { error: 'Method Not Allowed' })
  if (!hasSecret(event)) return json(401, { error: 'Missing or wrong x-board-secret' })

  const summary = { mode: boardDbMode, finished: {}, started: {} }
  const tally = (bucket, outcome) => { bucket[outcome] = (bucket[outcome] || 0) + 1 }
  try {
    for (const row of (await boardDb.listWriting()) || []) tally(summary.finished, await finish(row))

    const writing = ((await boardDb.listWriting()) || []).length
    for (const row of (await boardDb.claimQueued(MAX_WRITING - writing)) || []) tally(summary.started, await start(row))

    console.log('[board-pickup]', JSON.stringify(summary))
    return json(200, summary)
  } catch (e) {
    console.error('[board-pickup]', e.message)
    return json(500, { error: e.message, ...summary })
  }
}
