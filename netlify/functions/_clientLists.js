/**
 * _clientLists: adding a client, once, for every page that lists clients.
 *
 * The same client is kept in three lists, in three Supabase projects:
 *
 *   studio  Email_Client_API   (SUPABASE_URL, vdonazmwxzucdxduzfhh)
 *           the GHL API key and logo; the weekly page and repeat booking pick from it
 *   wf      email_wf_clients   (WF_SUPABASE_URL, iymhjrmmgwrxdggcvmjn)
 *           the Welcome Flow page
 *   admin   weekly_clients     (AUTH_SUPABASE_URL, foiykssauiqmzawwmdrm)
 *           the Admin board's Email tab, plus the weekly folder and website
 *
 * Each page used to write only its own, so a client added on one was missing
 * from the others (Nine Pines and Black Prong, Dec 2026). Both Add client forms
 * now come through addClient(), which fills in whichever lists lack the client.
 *
 * A row already there is never changed and never doubled: the GHL location is
 * the client's identity in all three. So adding a client again is safe, and is
 * also how to repair one that is missing from a list.
 */

const env = (name) => (process.env[name] || '').replace(/\/+$/, '')

/** Someone pasting the GHL address instead of the ID still gets the ID. '' when it is neither. */
export function cleanLocationId(value) {
  const v = String(value || '').trim()
  const id = v.match(/\/location\/([A-Za-z0-9]+)/)?.[1] || v
  return /^[A-Za-z0-9]{20}$/.test(id) ? id : ''
}

async function rest(base, headers, path, init = {}) {
  const res = await fetch(`${base}/rest/v1/${path}`, {
    ...init, headers: { 'Content-Type': 'application/json', ...headers, ...(init.headers || {}) },
  })
  const text = await res.text()
  if (!res.ok) throw new Error(`${res.status} ${text.slice(0, 200)}`)
  return text ? JSON.parse(text) : []
}

const service = (url, key) => {
  if (!url || !key) throw new Error('database not configured')
  return (path, init) => rest(url, { apikey: key, Authorization: `Bearer ${key}` }, path, init)
}
const studioDb = () => service(env('SUPABASE_URL'), process.env.SUPABASE_SERVICE_KEY)
const wfDb     = () => service(env('WF_SUPABASE_URL'), process.env.WF_SUPABASE_SERVICE_KEY)
/* Written as the signed-in person, as weekly-data does: the table's own rule
   (a @hiddengem.media Google sign-in) decides. */
const adminDb = (token) => {
  const url = env('AUTH_SUPABASE_URL'), key = process.env.AUTH_SUPABASE_ANON_KEY
  if (!url || !key) throw new Error('database not configured')
  return (path, init) => rest(url, { apikey: key, Authorization: `Bearer ${token}` }, path, init)
}

/* Insert unless the location is already there. Returns the new row, or null. */
const insertNew = async (db, table, row) => (await db(`${table}?on_conflict=location_id`, {
  method: 'POST', headers: { Prefer: 'resolution=ignore-duplicates,return=representation' }, body: JSON.stringify(row),
}))[0] || null

/** What the person did wrong, as opposed to something breaking. */
export class ClientInputError extends Error {}

/**
 * Adds a client to every list that lacks it.
 *
 *   client  { name, locationId, apiKey, logoUrl, email, wfFolderUrl, wfFolderId }
 *   auth    { token, email } of the signed-in person
 *
 * Returns { name, locationId, logoUrl, wfRow, added: [...], existed: bool, failed: [...] }
 *   added    the lists it was put on now: 'studio' | 'wf' | 'admin'
 *   existed  the studio already had it
 *   failed   lists that could not be written; adding the client again retries them
 *
 * The studio list comes first and must succeed: nothing can be sent without the key.
 */
export async function addClient(client, auth = {}) {
  const name       = String(client.name || '').trim()
  const locationId = cleanLocationId(client.locationId)
  const apiKey     = String(client.apiKey || '').trim()
  if (!name)       throw new ClientInputError('Client name is required')
  if (!String(client.locationId || '').trim()) throw new ClientInputError('GHL location ID is required')
  if (!locationId) throw new ClientInputError('That is not a GHL location ID. It is the 20 letters and numbers after /location/ in the GHL address.')

  const studio = studioDb()
  const byLocation = `location_id=eq.${encodeURIComponent(locationId)}`
  const added = [], failed = []

  let [row] = await studio(`Email_Client_API?select=id,client_name,logo_url&${byLocation}&order=id.asc&limit=1`)
  const existed = !!row
  if (!row) {
    if (!apiKey) throw new ClientInputError('This client is new, so it needs its GHL API key')
    ;[row] = await studio('Email_Client_API', {
      method: 'POST', headers: { Prefer: 'return=representation' },
      body: JSON.stringify({ client_name: name, ghl_api_key: apiKey, location_id: locationId, logo_url: String(client.logoUrl || '').trim() || null }),
    })
    if (!row) throw new Error('The client database did not confirm the save')
    added.push('studio')
  }

  /* The other two are attempted separately, so one being down never blocks the other. */
  let wfRow = null
  try {
    const wf = wfDb()
    wfRow = await insertNew(wf, 'email_wf_clients', {
      client_name: name, contact_email: String(client.email || '').trim() || null, location_id: locationId,
      folder_url: String(client.wfFolderUrl || '').trim() || null, folder_id: String(client.wfFolderId || '').trim() || null,
    })
    if (wfRow) added.push('wf')
    else [wfRow] = await wf(`email_wf_clients?select=*&${byLocation}&limit=1`)
  } catch (e) { console.error('[clientLists] welcome flow list:', e.message); failed.push('wf') }

  try {
    /* Named as the studio has it: the Admin board matches that name to the CRM sheet. */
    if (await insertNew(adminDb(auth.token), 'weekly_clients', {
      location_id: locationId, client_name: row.client_name || name, updated_by: auth.email || null, updated_at: new Date().toISOString(),
    })) added.push('admin')
  } catch (e) { console.error('[clientLists] Admin list:', e.message); failed.push('admin') }

  return { name: row.client_name || name, locationId, logoUrl: row.logo_url || '', wfRow: wfRow || null, added, existed, failed }
}

/** Who is asking, for addClient. */
export const authOf = (event) => ({
  token: String((event.headers || {}).authorization || (event.headers || {}).Authorization || '').replace(/^Bearer\s+/i, ''),
  email: event.session?.email || null,
})
