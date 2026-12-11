/**
 * GET /.netlify/functions/fetch-ghl-images
 *
 * ?locationId=XXX              → returns { folders, images } (root level)
 * ?locationId=XXX&folderId=YYY → returns { images } inside that folder
 */

import { withAuth } from './_auth.js'
const GHL_BASE    = 'https://services.leadconnectorhq.com'
const GHL_VERSION = '2021-07-28'
const IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp', 'image/gif']

async function ghlGet(path, apiKey) {
  const res = await fetch(`${GHL_BASE}${path}`, {
    headers: {
      Authorization:  `Bearer ${apiKey}`,
      Version:        GHL_VERSION,
      'Content-Type': 'application/json',
    },
  })
  return res.json()
}

/**
 * Look up a location's own GHL key. Used when the caller sends none — the
 * Welcome Flow Campaign never holds the key in the browser, so it passes only
 * the location and lets the server resolve it.
 */
async function resolveApiKey(locationId) {
  const url = process.env.SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_KEY
  if (!url || !key) return ''
  try {
    const res = await fetch(
      `${url}/rest/v1/Email_Client_API?select=ghl_api_key&location_id=eq.${encodeURIComponent(locationId)}&limit=1`,
      { headers: { apikey: key, Authorization: `Bearer ${key}` } }
    )
    if (!res.ok) return ''
    const [row] = await res.json()
    return row?.ghl_api_key || ''
  } catch { return '' }
}


/* The studio uploads every baked section to the client's media library as
   "email-section-<time>.png". At the top level these crowd out the client's
   own photos: the newest 200 files were mostly sections. So files are read a
   page at a time and split: photos (up to MAX_PHOTOS) and generated sections
   (the newest MAX_GENERATED), which the picker hides unless asked. */
const GENERATED_RE  = /^email-section-/i
const PAGE          = 100
const MAX_PAGES     = 8
const MAX_PHOTOS    = 300
const MAX_GENERATED = 60

async function listImages({ locationId, apiKey, parentId }) {
  const photos = [], generated = []
  for (let page = 0; page < MAX_PAGES && photos.length < MAX_PHOTOS; page++) {
    const q = `/medias/files?locationId=${locationId}&type=file${parentId ? `&parentId=${parentId}` : ''}` +
              `&limit=${PAGE}&offset=${page * PAGE}&sortBy=updatedAt&sortOrder=desc`
    const files = (await ghlGet(q, apiKey)).files || []
    for (const f of files) {
      if (!IMAGE_TYPES.includes(f.contentType)) continue
      const img = { id: f._id, name: f.name, url: f.url, thumbnailUrl: f.url, contentType: f.contentType }
      if (GENERATED_RE.test(f.name || '')) { if (generated.length < MAX_GENERATED) generated.push(img) }
      else if (photos.length < MAX_PHOTOS) photos.push(img)
    }
    if (files.length < PAGE) break
  }
  return { images: photos, generated }
}

const rawHandler = async (event) => {
  if (event.httpMethod !== 'GET') return { statusCode: 405, body: 'Method Not Allowed' }

  const { locationId, folderId, apiKey: qApiKey } = event.queryStringParameters || {}

  if (!locationId) return { statusCode: 400, body: JSON.stringify({ error: 'locationId required' }) }

  // guard against a caller serialising an absent key as the string "undefined"
  const passedKey = qApiKey && qApiKey !== 'undefined' && qApiKey !== 'null' ? qApiKey : ''
  const apiKey = passedKey || await resolveApiKey(locationId) || process.env.GHL_API_KEY
  if (!apiKey) return { statusCode: 500, body: JSON.stringify({ error: `No GHL API key for location ${locationId}` }) }

  try {
    if (folderId) {
      // ── Subfolders + images inside a specific folder ──
      const [subFolderData, { images, generated }] = await Promise.all([
        ghlGet(`/medias/files?locationId=${locationId}&type=folder&parentId=${folderId}&limit=100&sortBy=name&sortOrder=asc`, apiKey),
        listImages({ locationId, apiKey, parentId: folderId }),
      ])
      const folders = (subFolderData.files || []).map(f => ({ id: f._id, name: f.name }))
      return {
        statusCode: 200,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ folders, images, generated }),
      }
    }

    // ── Root: folders + root-level images ──
    const [folderData, { images, generated }] = await Promise.all([
      ghlGet(`/medias/files?locationId=${locationId}&type=folder&limit=100&sortBy=name&sortOrder=asc`, apiKey),
      listImages({ locationId, apiKey }),
    ])
    const folders = (folderData.files || []).map(f => ({ id: f._id, name: f.name }))
    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ folders, images, generated }),
    }

  } catch (err) {
    console.error('[fetch-ghl-images] Error:', err.message)
    return { statusCode: 500, body: JSON.stringify({ error: err.message }) }
  }
}

export const handler = withAuth(rawHandler)
