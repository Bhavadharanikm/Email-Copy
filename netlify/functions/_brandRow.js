/**
 * _brandRow: the client's row on the brand sheet ("Email Branding & Components").
 *
 * Matched on the exact client name first. Some clients are in Email_Client_API
 * under two names for one GHL location (Arca Roatan and Arca Boutique Hotel)
 * while the sheet has only one of them, so when the name has no row, the other
 * names of that same location are tried. Never a near match: only names the
 * client list itself ties to the same location.
 */
const norm = (s) => String(s || '').trim().toLowerCase()

/** Every name this client goes by, the given one first. */
async function namesFor(clientName) {
  const url = process.env.SUPABASE_URL, key = process.env.SUPABASE_SERVICE_KEY
  if (!url || !key) return [clientName]
  const res = await fetch(`${url}/rest/v1/Email_Client_API?select=client_name,location_id&order=id.asc`, {
    headers: { apikey: key, Authorization: `Bearer ${key}` },
  })
  if (!res.ok) return [clientName]
  const rows = await res.json()
  const locations = new Set(rows.filter(r => norm(r.client_name) === norm(clientName)).map(r => r.location_id).filter(Boolean))
  return [clientName, ...rows.filter(r => locations.has(r.location_id)).map(r => r.client_name)]
}

/** The sheet row for a client, or null. `rows` are the sheet's rows without the header. */
export async function findBrandRow(rows, clientName) {
  const byName = (name) => (norm(name) ? rows.find(r => norm(r[0]) === norm(name)) : null) || null
  const exact = byName(clientName)
  if (exact) return exact
  try {
    for (const name of await namesFor(clientName)) { const row = byName(name); if (row) return row }
  } catch (e) { console.warn('[brandRow] other names not checked:', e.message) }
  return null
}
