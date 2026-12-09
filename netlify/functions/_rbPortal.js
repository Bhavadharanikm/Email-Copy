/**
 * Repeat Booking → HGM Portal (Supabase iymhjrmmgwrxdggcvmjn, "HGM Portal").
 *
 *   email_rb_clients  one row per client (unique location_id), the client's
 *                     repeat-booking GHL folder. Mirrors email_wf_clients.
 *   email_rb_emails   one row per client per email 1-3 (unique location_id +
 *                     email_number), client_id -> email_rb_clients.id.
 *                     Mirrors email_wf_emails.
 *
 * The studio's own working copy stays in rb_clients / rb_emails on the shared
 * project; these two tables are what the portal reads. Written with the HGM
 * Portal service key, as wf-push-email does for the welcome flow.
 */
const PORTAL_URL = (process.env.WF_SUPABASE_URL || '').replace(/\/+$/, '')
const PORTAL_KEY = process.env.WF_SUPABASE_SERVICE_KEY || ''
const H = { apikey: PORTAL_KEY, Authorization: `Bearer ${PORTAL_KEY}`, 'Content-Type': 'application/json' }

function configured() {
  if (!PORTAL_URL || !PORTAL_KEY) throw new Error('The HGM Portal database is not configured (WF_SUPABASE_URL / WF_SUPABASE_SERVICE_KEY)')
}

async function upsert(table, onConflict, row) {
  const res = await fetch(`${PORTAL_URL}/rest/v1/${table}?on_conflict=${onConflict}`, {
    method: 'POST',
    headers: { ...H, Prefer: 'return=representation,resolution=merge-duplicates' },
    body: JSON.stringify(row),
  })
  const text = await res.text()
  if (!res.ok) throw new Error(`HGM Portal save failed (${table}, ${res.status}): ${text.slice(0, 200)}`)
  const saved = JSON.parse(text)?.[0]
  if (!saved?.id) throw new Error(`HGM Portal did not confirm the save (${table})`)
  return saved
}

/* Adds or updates the client; returns its email_rb_clients id. A blank folder
   never overwrites one already stored. */
export async function savePortalClient({ name, locationId, folderUrl, folderId }) {
  configured()
  if (!locationId) throw new Error('The client has no GHL location id, so it cannot be saved to the HGM Portal')
  const row = { client_name: name, location_id: locationId, updated_at: new Date().toISOString() }
  if (folderUrl) row.folder_url = folderUrl
  if (folderId)  row.folder_id  = folderId
  return (await upsert('email_rb_clients', 'location_id', row)).id
}

/* Saves one email, after making sure its client row exists. Same row shape as
   wf-push-email writes to email_wf_emails. */
export async function savePortalEmail({ clientName, locationId, folderUrl, folderId, emailNumber, renderedHtml, email, status }) {
  const clientId = await savePortalClient({ name: clientName, locationId, folderUrl, folderId })
  const e          = email || {}
  const variations = Array.isArray(e.variations) ? e.variations : []
  const selected   = Number.isInteger(e.selectedVariation) ? e.selectedVariation : 0
  const chosen     = variations[selected] || e.copy || {}
  return (await upsert('email_rb_emails', 'location_id,email_number', {
    client_id:       clientId,
    client_name:     clientName,
    location_id:     locationId,
    email_number:    emailNumber,
    subject_line:    chosen.subjectLine || '',
    preview_text:    chosen.previewText || '',
    status:          status || e.status || 'ready',
    template_id:     e.templateId ?? null,
    brief:           e.brief || '',
    copy:            { selectedVariation: selected, variations: variations.length ? variations : (e.copy ? [e.copy] : []) },
    images:          e.selectedImages || [],
    generated_urls:  { ...(e.generatedUrls || {}), ...(e.editorSettings ? { _editor: e.editorSettings } : {}) },
    preview_html:    renderedHtml,
    rendered_html:   renderedHtml,
    ghl_template_id: e.ghlTemplateId || null,
    pushed_at:       e.pushedAt || null,
    updated_at:      new Date().toISOString(),
  })).id
}
