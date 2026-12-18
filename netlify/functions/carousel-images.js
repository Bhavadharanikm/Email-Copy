/**
 * GET /.netlify/functions/carousel-images?locationId=XXX
 * Returns: { client, images: [{ id, name, url, thumbnailUrl, fallbackUrl, fallbackThumb,
 *                               description, property, similar, search }] }
 *
 * The client's photos from the carousel library, for the second tab of the
 * image pickers (the first is the client's own GHL media, fetch-ghl-images).
 *
 * Source: Client_Image_Analysis in foiykssauiqmzawwmdrm ("Reels Automation"),
 * which the video analyser fills. READ ONLY here, with that project's anon key.
 * `client` is the library's name for the client, '' when it has no photos of them.
 *
 * Originals run to 46 MB, so both links go through Supabase's image resizer. A
 * few files are in the table but not in storage (most of Glasscombe's); the
 * picker swaps to the Google Drive copy, the fallback links, when one won't load.
 */
import { withAuth } from './_auth.js'

const AUTH_URL = (process.env.AUTH_SUPABASE_URL || '').replace(/\/+$/, '')
const ANON_KEY = process.env.AUTH_SUPABASE_ANON_KEY || ''

const json = (statusCode, body) => ({ statusCode, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })

/* Clients whose carousel name is not one of their studio names. Starlight Haven
   is one carousel client but two GHL locations, so each leaves out the photos
   tagged as the other's. */
const LIBRARY_NAME = {
  mqXJEaqFcRi1Nje16LlD: { name: 'Stay Saluda' },
  k4ALzsCqqRdduNsYUqDn: { name: 'Nature Nooks' },
  N4UQr5u9Y9wa624THqAj: { name: 'Starlight Haven', notTagged: /weiss\s*lake/i },
  oLC4G8SzeClTw6fqtkZL: { name: 'Starlight Haven', notTagged: /hot\s*springs/i },
}

/** "Red White & Blue Views" and "Red, White and Blue Views" are the same client. */
export const sameName = (s) => String(s || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
  .replace(/&/g, 'and').replace(/[^a-z0-9]/g, '')
/* A loose database match that sameName then confirms: anything but plain letters and digits is a wildcard. */
const loose = (s) => `*${String(s).replace(/\band\b/gi, ' ').split(/[^A-Za-z0-9]+/).filter(Boolean).join('*')}*`

async function studioNames(locationId) {
  const url = (process.env.SUPABASE_URL || '').replace(/\/+$/, ''), key = process.env.SUPABASE_SERVICE_KEY
  if (!url || !key) throw new Error('The client list is not configured (SUPABASE_URL / SUPABASE_SERVICE_KEY)')
  const res = await fetch(`${url}/rest/v1/Email_Client_API?select=client_name&location_id=eq.${encodeURIComponent(locationId)}&order=id.asc`,
    { headers: { apikey: key, Authorization: `Bearer ${key}` } })
  if (!res.ok) throw new Error(`Could not read the client list (${res.status})`)
  return (await res.json()).map(r => r.client_name).filter(Boolean)
}

const COLS = 'id,Client_Slug,Property_Tag,Name,Notes,Image_Supabase,Image_Url,Image_Score,Season_Look,Scene,Room,Amenity,Main_Tag,Dup_Group,Dont_Use'
async function libraryRows(name) {
  const res = await fetch(`${AUTH_URL}/rest/v1/Client_Image_Analysis?select=${COLS}&Client_Slug=ilike.${encodeURIComponent(loose(name))}&order=Image_Score.desc.nullslast,id.asc&limit=1000`,
    { headers: { apikey: ANON_KEY, Authorization: `Bearer ${ANON_KEY}` } })
  if (!res.ok) throw new Error(`Could not read the carousel photos (${res.status})`)
  return (await res.json()).filter(r => sameName(r.Client_Slug) === sameName(name))
}

/* Brackets and quotes are legal in a link but end a CSS url() early, and these links go into email HTML. */
const safe    = (url) => url.replace(/[()'!*]/g, c => '%' + c.charCodeAt(0).toString(16).toUpperCase())
const resized = (url, q) => `${safe(url).replace('/storage/v1/object/public/', '/storage/v1/render/image/public/')}?${q}&resize=contain`
/* Image_Url is one of two kinds of Drive link; both carry the file's id. */
const drive   = (url, w) => { const id = /^https:\/\/drive\.google\.com\/.*[?&]id=([\w-]+)/.exec(url || '')?.[1]; return id ? `https://drive.google.com/thumbnail?id=${id}&sz=w${w}` : '' }

export function toImages(rows, notTagged) {
  const seen = new Set()
  return rows
    .filter(r => r.Image_Supabase && !r.Dont_Use && !(notTagged && notTagged.test(r.Property_Tag || '')))
    .map(r => {
      /* Best score comes first, so the first of a near-identical set is the one to show. */
      const similar = !!r.Dup_Group && seen.has(r.Dup_Group)
      if (r.Dup_Group) seen.add(r.Dup_Group)
      return {
        id:            `carousel-${r.id}`,
        source:        'carousel',
        name:          r.Name || `Photo ${r.id}`,
        url:           resized(r.Image_Supabase, 'width=1200&quality=80'),    // 2x an email's 600px
        thumbnailUrl:  resized(r.Image_Supabase, 'width=400&quality=70'),
        fallbackUrl:   drive(r.Image_Url, 1600),
        fallbackThumb: drive(r.Image_Url, 400),
        description:   (r.Notes || '').trim(),
        property:      (r.Property_Tag || '').trim(),
        similar,
        search: [r.Notes, r.Property_Tag, r.Name, r.Season_Look, r.Scene, r.Room, r.Amenity, r.Main_Tag]
          .filter(Boolean).join(' ').replace(/_/g, ' ').toLowerCase(),
      }
    })
}

const rawHandler = async (event) => {
  if (event.httpMethod !== 'GET') return json(405, { error: 'Method Not Allowed' })
  const { locationId } = event.queryStringParameters || {}
  if (!locationId) return json(400, { error: 'locationId required' })
  if (!AUTH_URL || !ANON_KEY) return json(500, { error: 'The carousel library is not configured (AUTH_SUPABASE_URL / AUTH_SUPABASE_ANON_KEY)' })

  try {
    const known = LIBRARY_NAME[locationId]
    for (const name of known ? [known.name] : await studioNames(locationId)) {
      const rows = await libraryRows(name)
      if (rows.length) return json(200, { client: rows[0].Client_Slug, images: toImages(rows, known?.notTagged) })
    }
    return json(200, { client: '', images: [] })
  } catch (err) {
    console.error('[carousel-images]', err.message)
    return json(500, { error: err.message })
  }
}

export const handler = withAuth(rawHandler)

/**
 * A client's whole carousel library, every column, for the weekly email's photo
 * steps (_photoLibrary.shortlist, _weeklyCheck). Same name matching as the tab:
 * LIBRARY_NAME first, then each studio name of the location.
 * Returns { client, rows } with rows [] when the client has no library.
 */
export async function libraryFor(locationId) {
  const known = LIBRARY_NAME[locationId]
  for (const name of known ? [known.name] : await studioNames(locationId)) {
    const res = await fetch(`${AUTH_URL}/rest/v1/Client_Image_Analysis?select=*&Client_Slug=ilike.${encodeURIComponent(loose(name))}&order=id.asc&limit=1000`,
      { headers: { apikey: ANON_KEY, Authorization: `Bearer ${ANON_KEY}` } })
    if (!res.ok) throw new Error(`Could not read the carousel photos (${res.status})`)
    const rows = (await res.json()).filter(r => sameName(r.Client_Slug) === sameName(name) && !(known?.notTagged && known.notTagged.test(r.Property_Tag || '')))
    if (rows.length) return { client: rows[0].Client_Slug, rows }
  }
  return { client: '', rows: [] }
}
